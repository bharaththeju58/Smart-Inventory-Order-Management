import mongoose from 'mongoose';
import { MongoMemoryReplSet, MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer = null;
let transactionsSupported = false;
let databaseMode = 'disconnected';

export function isTransactionSupported() {
  return transactionsSupported;
}

export function getDatabaseMode() {
  if (mongoose.connection.readyState !== 1) {
    return 'disconnected';
  }
  return databaseMode;
}

export function getConfiguredMongoUri(customUri) {
  return (
    customUri ||
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    ''
  ).trim();
}

function sanitizeConnectionErrorMessage(err) {
  const raw = err?.message ? String(err.message) : 'Unknown MongoDB connection error';
  return raw.replace(/(mongodb(?:\+srv)?:\/\/)([^:@\s]+):([^@\s]+)@/gi, '$1***:***@');
}

let listenersRegistered = false;
function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', sanitizeConnectionErrorMessage(err));
  });

  mongoose.connection.on('disconnected', () => {
    if (databaseMode === 'mongodb') {
      databaseMode = 'disconnected';
      transactionsSupported = false;
      console.warn('MongoDB connection lost.');
    }
  });
}

export async function connectDB(customUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = getConfiguredMongoUri(customUri);
  const isProduction = process.env.NODE_ENV === 'production';

  if (!uri) {
    if (isProduction) {
      throw new Error(
        'MONGODB_URI environment variable is required in production. Refusing to start with an in-memory database.'
      );
    }

    try {
      memoryServer = await MongoMemoryReplSet.create({
        replSet: {
          count: 1,
          storageEngine: 'wiredTiger',
        },
      });
      uri = memoryServer.getUri();
      transactionsSupported = true;
      databaseMode = 'memory';
    } catch (replErr) {
      console.warn('MongoMemoryReplSet unavailable, falling back to MongoMemoryServer:', replErr.message);
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri();
      transactionsSupported = false;
      databaseMode = 'memory';
    }
  } else {
    transactionsSupported = false;
    databaseMode = 'mongodb';
  }

  registerConnectionListeners();

  try {
    await mongoose.connect(uri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 10000,
    });
  } catch (err) {
    databaseMode = 'disconnected';
    transactionsSupported = false;
    const safeMsg = sanitizeConnectionErrorMessage(err);
    throw new Error(
      `Failed to connect to MongoDB (${safeMsg}). Verify MONGODB_URI credentials, database name, and MongoDB Atlas Network Access (IP allowlist).`
    );
  }

  if (databaseMode === 'mongodb') {
    try {
      const admin = mongoose.connection.db.admin();
      const hello = await admin.command({ hello: 1 });
      transactionsSupported = Boolean(hello?.setName || hello?.msg === 'isdbgrid');
    } catch {
      transactionsSupported = false;
    }
  }

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  databaseMode = 'disconnected';
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
