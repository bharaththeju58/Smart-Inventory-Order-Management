
import { connectDB } from '../server/src/config/db.js';
import { createApiApp } from '../server/src/app.js';
import { ensureInitialAdminFromEnv } from '../server/src/services/authService.js';

let app;
let initializationPromise;

async function initializeApp() {
  if (!initializationPromise) {
    initializationPromise = (async () => {
      await connectDB();
      await ensureInitialAdminFromEnv();
      app = createApiApp();
      return app;
    })().catch((error) => {
      initializationPromise = null;
      throw error;
    });
  }

  return initializationPromise;
}

export default async function handler(req, res) {
  try {
    const expressApp = await initializeApp();
    return expressApp(req, res);
  } catch (error) {
    console.error('API initialization failed:', error);

    return res.status(500).json({
      success: false,
      message: 'Server initialization failed',
    });
  }
}
