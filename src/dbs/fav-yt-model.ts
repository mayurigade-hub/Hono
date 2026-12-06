import { Schema, model } from 'mongoose';

export interface FavYT  {
    title: string;
    description: string;
    thumbnail_url?: string;
    watched: boolean;
    youtuberName: string;
}

const favYTSchema = new Schema<FavYT>({
    title: { type: String, required: true },
    description: { type: String, required: true },
    thumbnail_url: { type: String },
    watched: { type: Boolean, default: false },
    youtuberName: { type: String, required: true }
})

const FavYTModel = model('FavYT', favYTSchema);

export default FavYTModel;