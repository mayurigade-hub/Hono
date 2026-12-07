# Hono video and favorites API

This project is a small API built with [Hono](https://hono.dev/), a lightweight
web framework for request handlers and middleware. It contains two Hono
applications:

- `src/Learn.js` is the in-memory video example and is the app Wrangler is
  configured to run.
- `src/index.ts` is a separate MongoDB-backed API for favorite YouTube videos.
  It is not currently selected as the Wrangler entry point.

## Framework overview

Each app creates a Hono instance, registers handlers for HTTP methods and URL
paths, then exports the app. A handler receives `c`, the Hono context. It
provides request helpers such as `c.req.json()` and response helpers such as
`c.json()` and `c.text()`.

Routes are matched by both HTTP method and path. A path parameter is written
with a colon, for example `/videos/:id`, and read with
`c.req.param('id')`. A handler can return JSON, HTML, text, or a streamed
response.

## Running locally

Install dependencies and start Wrangler's local Cloudflare Workers emulator:

```sh
pnpm install
pnpm dev
```

The scripts available in `package.json` are:

| Command | Description |
| --- | --- |
| `pnpm dev` | Run the configured Worker locally using Wrangler. |
| `pnpm deploy` | Deploy the configured Worker to Cloudflare. |
| `pnpm cf-typegen` | Generate Cloudflare Worker binding types. |

`wrangler.jsonc` currently sets `src/learn.js` as the Worker entry point. The
file in the source tree is named `src/Learn.js` with an uppercase `L`; make
these names match before deploying to an environment with case-sensitive
paths.

## Active app: in-memory videos

The routes below are declared in `src/Learn.js` and are the routes served by
the configured Worker entry point.

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/` | Returns a small HTML greeting. |
| `POST` | `/videos` | Reads `title` and `description` from a JSON body, creates a video with a generated UUID, stores it in memory, and returns it as JSON. |
| `GET` | `/videos` | Streams the stored video objects as JSON text, pausing one second between objects. |
| `GET` | `/videos/:id` | Returns the matching video, or a `404` JSON error if it does not exist. |
| `PUT` | `/videos/:id` | Replaces the matching video's `title` and `description`; returns `404` if the ID does not exist. |
| `DELETE` | `/videos/:id` | Removes the video with that ID and returns a success message. |
| `DELETE` | `/videos` | Removes all videos and returns a success message. |

Example request to create a video:

```sh
curl -X POST http://localhost:8787/videos \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Hono introduction\",\"description\":\"A short demo\"}"
```

Video data is held in the `videos` array in process memory. It is not stored in
a database and can be lost when the Worker restarts. The streaming route sends
each object as a JSON string; it is a demonstration stream, not a single JSON
array response.

## Separate app: MongoDB-backed favorites

`src/index.ts` defines a second Hono app backed by MongoDB. Its
`FavYTModel` in `src/dbs/fav-yt-model.ts` represents a favorite video with:

- `title` and `description` (required strings)
- `thumbnail_url` (optional string)
- `watched` (boolean, defaults to `false`)
- `youtuberName` (required string)

`src/dbs/connect.ts` connects Mongoose using `process.env.MONGO_URI`. That
connection must be configured before this app can use the database. The source
currently does not add a Cloudflare Worker binding for this value; the MongoDB
app is not the active Wrangler entry point.

### Routes declared by `src/index.ts`

| Method | Path in source | Intended behavior |
| --- | --- | --- |
| `GET` | `/` | Returns all favorite-video documents. |
| `POST` | `/` | Creates a favorite-video document from a JSON body and returns it with status `201`. |
| `GET` | `documentID/` | Looks up a document by ID. |
| `GET` | `/d/:documentId` | Streams the document description one character at a time. |
| `PATCH` | `/documentID/` | Updates a document from a JSON body. |
| `DELETE` | `/documentID/` | Deletes a document. |

The ID routes in this app need attention before they can work as their handlers
expect: the lookup, update, and delete handlers read `c.req.param('documentID')`,
but their declared paths do not define a `:documentID` parameter. The streaming
route declares `:documentId` but reads `documentID`. The lookup route also has
no leading slash in its source declaration. These routes therefore do not
currently provide the IDs their handlers require.

## Middleware and errors

The MongoDB app in `src/index.ts` registers two Hono middleware functions:

- `poweredBy()` adds a framework-identifying response header.
- `logger()` logs request information.

Its `onError` handler returns status `500` with an error message for unhandled
request errors. Database connection failure also registers a catch-all handler
that returns a `500` response. These middleware and error handlers belong to
that app; they are not registered in the in-memory video app.
