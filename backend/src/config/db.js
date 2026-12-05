import mongoose from 'mongoose';
import dns from 'node:dns';

export async function connectDB() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not set. Copy .env.example to .env and fill it in.');
  }

  dns.setServers(['8.8.8.8', '1.1.1.1']);

  mongoose.set('strictQuery', true);

  await mongoose.connect(process.env.MONGO_URI);

  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}