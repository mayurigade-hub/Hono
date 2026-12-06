import mongoose from 'mongoose'

export default async function connectToDB() {
    await mongoose.connect(String(process.env.MONGO_URI));
}