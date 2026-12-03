import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

// Some networks can't resolve Atlas's SRV records, so ask public DNS servers directly
dns.setServers(['8.8.8.8', '1.1.1.1']);

export async function connectDB() {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  console.log('MongoDB connected');
}