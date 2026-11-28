import mongoose from 'mongoose';
import { isTransactionSupported } from '../config/db.js';

/**
 * Executes an async database operation inside a MongoDB transaction when supported
 * by the connected topology (e.g. Replica Set or MongoMemoryReplSet), and falls back
 * gracefully to session-less execution (paired with conditional atomic updates) on standalone servers.
 */
export async function withOptionalTransaction(work) {
  if (!isTransactionSupported()) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    // If topology suddenly reports no transaction support (code 20 / IllegalOperation),
    // caller should rely on standalone atomic checks
    throw err;
  } finally {
    await session.endSession();
  }
}
