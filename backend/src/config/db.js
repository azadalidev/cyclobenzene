import mongoose from 'mongoose';
import env from './env.js';

let memoryServer = null;

export async function connectDB() {
  mongoose.set('strictQuery', true);

  let uri = env.mongodbUri;

  if (env.useInMemoryDb || (!uri && env.nodeEnv !== 'production')) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('[DB] Using local in-memory MongoDB instance (dev/test mode)');
  }

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not configured. Provide a MongoDB Atlas connection string in .env.'
    );
  }

  await mongoose.connect(uri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
