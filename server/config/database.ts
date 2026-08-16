import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer: MongoMemoryServer | null = null;
let isConnected = false;
let connectionError: string | null = null;
let connectionType: 'MongoDB Atlas / External' | 'Embedded Mongo Server' = 'Embedded Mongo Server';

export async function connectDB(): Promise<typeof mongoose> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose;
  }

  const customUri = process.env.MONGODB_URI;

  try {
    if (customUri && customUri.trim() !== '') {
      console.log('Connecting to provided MONGODB_URI...');
      await mongoose.connect(customUri, {
        serverSelectionTimeoutMS: 5000,
      });
      connectionType = 'MongoDB Atlas / External';
    } else {
      console.log('No external MONGODB_URI configured. Starting Embedded MongoDB Server...');
      mongoMemoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'smart_care_hospital_erp',
        },
      });
      const memoryUri = mongoMemoryServer.getUri();
      await mongoose.connect(memoryUri);
      connectionType = 'Embedded Mongo Server';
    }

    isConnected = true;
    connectionError = null;
    console.log('====================================');
    console.log('MongoDB Connected Successfully');
    console.log(`Database Engine: ${connectionType}`);
    console.log(`Host: ${mongoose.connection.host}`);
    console.log(`Database Name: ${mongoose.connection.name}`);
    console.log('====================================');

    return mongoose;
  } catch (error: any) {
    isConnected = false;
    connectionError = error?.message || 'Unknown database connection error';
    console.error('====================================');
    console.error('MongoDB Connection Failed');
    console.error('Error Details:', connectionError);
    console.error('====================================');
    throw error;
  }
}

export function getDatabaseStatus() {
  return {
    success: isConnected && mongoose.connection.readyState === 1,
    database: 'MongoDB',
    databaseStatus: isConnected && mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    connectionType,
    error: connectionError,
    host: mongoose.connection.host || 'N/A',
    databaseName: mongoose.connection.name || 'smart_care_hospital_erp',
    readyState: mongoose.connection.readyState,
  };
}
