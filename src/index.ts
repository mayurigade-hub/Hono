import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { poweredBy } from 'hono/powered-by'
import connectToDB from './dbs/connect';
import FavYTModel from './dbs/fav-yt-model';
import { isValidObjectId } from 'mongoose';
import {streamText} from 'hono/streaming'

const app = new Hono()

//middlewares
app.use(poweredBy())
app.use(logger())

connectToDB()
    .then(() => {
      //GET 
      app.get('/', async (c) => {
        const documents = await FavYTModel.find();
        return c.json(
          documents.map((doc) => doc.toObject()), 200
        )
      });
    
    //POST
    app.post ('/', async (c) => {
        const formData = await c.req.json();
        if(!formData.thumbnail_url){
          delete formData.thumbnail_url;
        }
        const newDocument = new FavYTModel(formData);
        try{
          const savedDocument = await newDocument.save();
          return c.json(savedDocument.toObject(), 201);
        }catch (error) {
          return c.json(
            (error as any)?.message || "Failed to save document", 500
          )
        }
    })

    //View Document by ID
    app.get('documentID/', async (c) => {
        const documentID = c.req.param('documentID');
        if(!isValidObjectId(documentID)) return c.json("Invalid document ID", 400);

        const document = await FavYTModel.findById(documentID);
        if(!document) return c.json("Document not found", 404);

        return c.json(document.toObject(), 200);
    })
    
    //streaming response
    app.get('/d/:documentId', async (c) => {
        const documentID = c.req.param('documentID');
        if(!isValidObjectId(documentID)) return c.json("Invalid document ID", 400);

        const document = await FavYTModel.findById(documentID);
        if(!document) return c.json("Document not found", 404);

        return streamText(c, async (stream) => {
          stream.onAbort(() => {
            console.log('Client disconnected');
          });
          for (let i = 0; i < document.description.length; i++) {
            stream.write(document.description[i]);
            //wait 1 second before sending the next character
            stream.sleep(1000);
          }

        })
    })

    //Update Document by ID
    app.patch('/documentID/', async (c) => {
        const documentID = c.req.param('documentID');
        if(!isValidObjectId(documentID)) return c.json("Invalid document ID", 400);

        const document = await FavYTModel.findById(documentID);
        if(!document) return c.json("Document not found", 404);

        const formData = await c.req.json();
        if(!formData.thumbnail_url){
          delete formData.thumbnail_url;
        }

        try{
          const updatedDocument = await FavYTModel.findByIdAndUpdate(documentID, formData, {new: true});
          return c.json(updatedDocument?.toObject(), 200);
        }catch (error) {
          return c.json(
            (error as any)?.message || "Failed to update document", 500
          )
        }
    })

    //delete Document by ID
    app.delete('/documentID/', async (c) => {
        const documentID = c.req.param('documentID');
        if(!isValidObjectId(documentID)) return c.json("Invalid document ID", 400);

        const document = await FavYTModel.findById(documentID);
        if(!document) return c.json("Document not found", 404);

        try{
          const deletedDocument = await FavYTModel.findByIdAndDelete(documentID);
          return c.json(deletedDocument?.toObject(), 200);
        }catch (error) {
          return c.json(
            (error as any)?.message || "Failed to delete document", 500
          )
        }
      })
    })

    .catch((err: unknown) => {
        const message = err instanceof Error
            ? err.message
            : "Unknown database error";

        app.get("/*", (c) => {
            return c.text(`Failed to connect to the database: ${message}`, 500);
        });
    });

app.onError((err, c) => {
  return c.text(`Internal Server Error: ${err.message}`, 500)
});

// app.get('/', (c) => {
//   return c.html('<h1>Hello Hono!</h1>')
// })

export default app

//c is a context object that represents the incoming request and provides methods to create a response. It contains information about the request, such as headers, query parameters, and body, and allows you to send responses back to the client.
//Like in Express.js we used ('/', (req,res)) here we use ('/', (c)) where c is the context object that combines both request and response functionalities.