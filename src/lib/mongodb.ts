import mongoose from "mongoose";
// Do NOT throw at import time: Next.js collects page data for API routes
// during `next build`, which imports this module. With no MONGODB_URI set
// in the build environment (e.g. a fresh Vercel project) that throw made
// every production deployment fail with "npm run build exited with 1".
// The check now lives in connectDB(), so the build passes and the app
// only errors at runtime, when a request actually needs the database.
let cached = (global as any).mongoose || { conn: null, promise: null };
(global as any).mongoose = cached;
export async function connectDB() {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) throw new Error("Please define MONGODB_URI in .env.local");
  if (cached.conn) return cached.conn;
  if (!cached.promise) cached.promise = mongoose.connect(MONGODB_URI, { bufferCommands: false });
  cached.conn = await cached.promise;
  return cached.conn;
}
