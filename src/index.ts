import { Hono } from 'hono'

const app = new Hono()

app.get('/', (c) => {
  return c.html('<h1>Hello Hono!</h1>')
})

export default app

//c is a context object that represents the incoming request and provides methods to create a response. It contains information about the request, such as headers, query parameters, and body, and allows you to send responses back to the client.
//Like in Express.js we used ('/', (req,res)) here we use ('/', (c)) where c is the context object that combines both request and response functionalities.