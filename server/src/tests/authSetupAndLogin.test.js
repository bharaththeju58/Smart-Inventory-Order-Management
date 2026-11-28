import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB, getConfiguredMongoUri } from '../config/db.js';
import { createApiApp } from '../app.js';
import { ensureInitialAdminFromEnv } from '../services/authService.js';
import User from '../models/User.js';

process.env.NODE_ENV = 'test';

let server;
let baseUrl;

test.before(async () => {
  process.env.CLIENT_URL = 'https://smartstock-oms.vercel.app';
  await connectDB();
  const app = createApiApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  await User.deleteMany({});
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
});

test('GET /api/auth/setup-status reports DB connectivity and adminExists safely before setup', async () => {
  const res = await fetch(`${baseUrl}/api/auth/setup-status`);
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.equal(json.data.databaseConnected, true);
  assert.equal(json.data.databaseType, 'memory');
  assert.equal(json.data.adminExists, false);
  assert.equal(json.data.needsAdminSetup, true);
  assert.equal(json.data.passwordHash, undefined);
});

test('ensureInitialAdminFromEnv creates Admin idempotently without overwriting existing password', async () => {
  const firstPassword = 'InitialAdminPass2026!';
  const created = await ensureInitialAdminFromEnv({
    name: 'Primary Admin',
    email: '  Admin.Env@Company.com  ',
    password: firstPassword,
  });

  assert.equal(created.created, true);
  assert.equal(created.user.email, 'admin.env@company.com');
  assert.equal(created.user.role, 'admin');
  assert.equal(created.user.passwordHash, undefined);

  const stored = await User.findOne({ email: 'admin.env@company.com' }).select('+passwordHash');
  assert.ok(stored.passwordHash.startsWith('$2b$') || stored.passwordHash.startsWith('$2a$'));
  assert.equal(await bcrypt.compare(firstPassword, stored.passwordHash), true);

  // Subsequent server restart with a changed ADMIN_PASSWORD must NOT overwrite existing password
  const secondRun = await ensureInitialAdminFromEnv({
    name: 'Primary Admin',
    email: 'admin.env@company.com',
    password: 'DifferentPassword999!',
  });
  assert.equal(secondRun.created, false);
  assert.equal(secondRun.reason, 'admin_already_exists');

  const storedAfter = await User.findOne({ email: 'admin.env@company.com' }).select('+passwordHash');
  assert.equal(await bcrypt.compare(firstPassword, storedAfter.passwordHash), true);
  assert.equal(await bcrypt.compare('DifferentPassword999!', storedAfter.passwordHash), false);
});

test('GET /api/auth/setup-status reports adminExists=true after initialization', async () => {
  const res = await fetch(`${baseUrl}/api/auth/setup-status`);
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.data.databaseConnected, true);
  assert.equal(json.data.adminExists, true);
  assert.equal(json.data.needsAdminSetup, false);
});

test('POST /api/auth/login authenticates Admin with normalized email, returns JWT & HttpOnly cookie, and rejects bad passwords', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://smartstock-oms.vercel.app',
    },
    body: JSON.stringify({
      email: '  ADMIN.ENV@Company.com ',
      password: 'InitialAdminPass2026!',
      rememberMe: true,
    }),
  });

  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.headers.get('access-control-allow-origin'), 'https://smartstock-oms.vercel.app');
  assert.equal(loginRes.headers.get('access-control-allow-credentials'), 'true');

  const setCookie = loginRes.headers.get('set-cookie') || '';
  assert.match(setCookie, /sioms_token=/);
  assert.match(setCookie, /HttpOnly/i);

  const json = await loginRes.json();
  assert.equal(json.success, true);
  assert.equal(json.data.user.email, 'admin.env@company.com');
  assert.equal(json.data.user.role, 'admin');
  assert.equal(json.data.user.passwordHash, undefined);
  assert.ok(typeof json.data.token === 'string' && json.data.token.length > 20);

  // Verify returned JWT authenticates /api/auth/me
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${json.data.token}` },
  });
  assert.equal(meRes.status, 200);
  const meJson = await meRes.json();
  assert.equal(meJson.data.user.email, 'admin.env@company.com');

  // Verify wrong password returns 401
  const badRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin.env@company.com',
      password: 'WrongPassword!',
    }),
  });
  assert.equal(badRes.status, 401);
  const badJson = await badRes.json();
  assert.equal(badJson.message, 'Invalid email or password.');
});

test('Database config supports MONGODB_URI and refuses in-memory fallback in production', async () => {
  const prevMongoDbUri = process.env.MONGODB_URI;
  const prevMongoUri = process.env.MONGO_URI;
  const prevNodeEnv = process.env.NODE_ENV;

  try {
    process.env.MONGODB_URI = 'mongodb+srv://user:pass@cluster.mongodb.net/smartstock';
    process.env.MONGO_URI = '';
    assert.equal(
      getConfiguredMongoUri(),
      'mongodb+srv://user:pass@cluster.mongodb.net/smartstock'
    );

    // Disconnect existing test DB before testing invalid external connection and missing production URI
    await disconnectDB();
    await assert.rejects(
      () => connectDB('mongodb://baduser:SuperSecretPass123@127.0.0.1:1/smartstock?serverSelectionTimeoutMS=500'),
      (err) => {
        assert.match(err.message, /Failed to connect to MongoDB/i);
        assert.equal(err.message.includes('SuperSecretPass123'), false);
        return true;
      }
    );

    // Simulate production startup with missing URI on a disconnected mongoose state
    process.env.MONGODB_URI = '';
    process.env.MONGO_URI = '';
    process.env.NODE_ENV = 'production';
    await assert.rejects(() => connectDB(), /MONGODB_URI environment variable is required in production/i);
  } finally {
    if (prevMongoDbUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = prevMongoDbUri;

    if (prevMongoUri === undefined) delete process.env.MONGO_URI;
    else process.env.MONGO_URI = prevMongoUri;

    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;

    await connectDB();
  }
});
