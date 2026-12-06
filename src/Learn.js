import { Hono } from 'hono'
import { v4 as uuidv4 } from 'uuid'
import {streamText} from 'hono/streaming'

let videos = []

const app = new Hono()

app.get('/', (c) => {
    return c.html('<h1>Lets learn Hono</h1>');
})

app.post('/videos', async (c) => {
    const { title, description } = await c.req.json()
    const newVideo = {
        id: uuidv4(),
        title,
        description,
    }
    videos.push(newVideo)
    return c.json(newVideo)
})

//read all videos using stream 
//here we are using streamtext to send the video data in chunks to the client. The streamtext function takes a callback that receives a stream object, which we can use to write data to the response. In this example, we are simulating a delay of 1 second between each video to demonstrate streaming.
app.get('/videos', (c) => {
    return streamText(c, async (stream) => {
        for (const video of videos) {
            await stream.write(JSON.stringify(video))
            await stream.sleep(1000) // Simulate a delay for demonstration purposes
        }
    });
})

//advanced CRUD operations for videos
app.get('/videos/:id', (c) => {
    const { id } = c.req.param()
    const video = videos.find((v) => v.id === id)
    if (!video) {
        return c.json({ error: 'Video not found' }, 404)
    }
    return c.json(video)
});

app.put('/videos/:id', async (c) => {
    const { id } = c.req.param()
    const videoIndex = videos.findIndex((v) => v.id === id)
    if (videoIndex === -1) {
        return c.json({ error: 'Video not found' }, 404)
    }
    const { title, description } = await c.req.json()
    videos[videoIndex] = { ...videos[videoIndex], title, description }
    return c.json(videos[videoIndex])
});

app.delete('/videos/:id', (c) => {
    const { id } = c.req.param()
    videos = videos.filter((v) => v.id !== id)
    return c.json({ message: 'Video deleted successfully' })
});

//delete all videos
app.delete('/videos', (c) => {
    videos = []
    return c.json({ message: 'All videos deleted successfully' })
});


export default app;