import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { connectDB, disconnectDB, getDatabaseMode } from './server/src/config/db.js';
import { createApiApp } from './server/src/app.js';
import { ensureInitialAdminFromEnv } from './server/src/services/authService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  await connectDB();
  const dbMode = getDatabaseMode();
  console.log(`Database connected (${dbMode} mode)`);
  if (dbMode === 'memory' && process.env.NODE_ENV !== 'test') {
    console.warn(
      'WARNING: MONGODB_URI is not set. Using temporary in-memory MongoMemoryReplSet; data will not persist across restarts.'
    );
  }
  if (!process.env.JWT_SECRET && process.env.NODE_ENV !== 'test') {
    console.warn(
      'WARNING: JWT_SECRET is not set. Using an ephemeral session signing key for this process.'
    );
  }

  const adminInit = await ensureInitialAdminFromEnv();
  if (adminInit.created) {
    console.log(`Initial Admin account provisioned for ${adminInit.user.email}`);
  }

  const app = createApiApp();
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Smart Inventory & Order Management System running on http://localhost:${port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
