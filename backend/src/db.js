import mongoose from 'mongoose';

// Credentials are passed as options, not embedded in the URI, so passwords may contain any characters.
export async function connectDb() {
  const { MONGO_URI = 'mongodb://mongo:27017/infotute', MONGO_USER, MONGO_PASSWORD } = process.env;
  const opts = MONGO_USER ? { user: MONGO_USER, pass: MONGO_PASSWORD, authSource: 'admin' } : {};
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10_000, ...opts });
}
