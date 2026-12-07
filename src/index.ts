import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { poweredBy } from 'hono/powered-by'
import connectToDB from './dbs/connect'
import FavYTModel from './dbs/fav-yt-model'
import { isValidObjectId } from 'mongoose'
import { streamText } from 'hono/streaming'

const app = new Hono()

// middlewares
app.use(poweredBy())
app.use(logger())

// connect to DB once, before any route runs
let dbReady: Promise<unknown> | null = null
app.use('*', async (c, next) => {
  dbReady ??= connectToDB()
  try {
    await dbReady
  } catch (err) {
    dbReady = null // allow retry on the next request
    const message = err instanceof Error ? err.message : 'Unknown database error'
    return c.text(`Failed to connect to the database: ${message}`, 500)
  }
  await next()
})

// GET all
app.get('/', async (c) => {
  const documents = await FavYTModel.find()
  return c.json(documents.map((doc) => doc.toObject()), 200)
})

// POST create
app.post('/', async (c) => {
  const formData = await c.req.json()
  if (!formData.thumbnail_url) delete formData.thumbnail_url
  try {
    const saved = await new FavYTModel(formData).save()
    return c.json(saved.toObject(), 201)
  } catch (error) {
    return c.json((error as any)?.message || 'Failed to save document', 500)
  }
})

// GET by ID
app.get('/:documentID', async (c) => {
  const documentID = c.req.param('documentID')
  if (!isValidObjectId(documentID)) return c.json('Invalid document ID', 400)
  const document = await FavYTModel.findById(documentID)
  if (!document) return c.json('Document not found', 404)
  return c.json(document.toObject(), 200)
})

// streaming description
app.get('/d/:documentID', async (c) => {
  const documentID = c.req.param('documentID')
  if (!isValidObjectId(documentID)) return c.json('Invalid document ID', 400)
  const document = await FavYTModel.findById(documentID)
  if (!document) return c.json('Document not found', 404)

  return streamText(c, async (stream) => {
    stream.onAbort(() => console.log('Client disconnected'))
    for (let i = 0; i < document.description.length; i++) {
      await stream.write(document.description[i])
      await stream.sleep(500)
    }
  })
})

// PATCH by ID
app.patch('/:documentID', async (c) => {
  const documentID = c.req.param('documentID')
  if (!isValidObjectId(documentID)) return c.json('Invalid document ID', 400)
  const document = await FavYTModel.findById(documentID)
  if (!document) return c.json('Document not found', 404)

  const formData = await c.req.json()
  if (!formData.thumbnail_url) delete formData.thumbnail_url
  try {
    const updated = await FavYTModel.findByIdAndUpdate(documentID, formData, { new: true })
    return c.json(updated?.toObject(), 200)
  } catch (error) {
    return c.json((error as any)?.message || 'Failed to update document', 500)
  }
})

// DELETE by ID
app.delete('/:documentID', async (c) => {
  const documentID = c.req.param('documentID')
  if (!isValidObjectId(documentID)) return c.json('Invalid document ID', 400)
  const document = await FavYTModel.findById(documentID)
  if (!document) return c.json('Document not found', 404)
  try {
    const deleted = await FavYTModel.findByIdAndDelete(documentID)
    return c.json(deleted?.toObject(), 200)
  } catch (error) {
    return c.json((error as any)?.message || 'Failed to delete document', 500)
  }
})

app.onError((err, c) => c.text(`Server error: ${err.message}`, 500))

export default app