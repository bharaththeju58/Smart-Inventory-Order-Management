import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User, { USER_ROLES } from '../models/User.js';
import { getDatabaseMode } from '../config/db.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { signAuthToken } from '../utils/jwt.js';
import { seedSampleCatalogAndOrders } from '../utils/seedData.js';
import { isValidEmail } from '../utils/validation.js';

export async function getAuthSetupStatus() {
  const databaseConnected = mongoose.connection.readyState === 1;
  const databaseType = getDatabaseMode();

  if (!databaseConnected) {
    return {
      databaseConnected: false,
      databaseType,
      adminExists: false,
      needsAdminSetup: false,
    };
  }

  const adminCount = await User.countDocuments({ role: USER_ROLES.ADMIN });
  return {
    databaseConnected: true,
    databaseType,
    adminExists: adminCount > 0,
    needsAdminSetup: adminCount === 0,
  };
}

export async function ensureInitialAdminFromEnv({
  email = process.env.ADMIN_EMAIL,
  password = process.env.ADMIN_PASSWORD,
  name = process.env.ADMIN_NAME || 'System Administrator',
} = {}) {
  if (!email || !password) {
    return { created: false, reason: 'env_not_configured' };
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!isValidEmail(normalizedEmail)) {
    throw new Error('ADMIN_EMAIL environment variable must be a valid email address.');
  }
  if (String(password).length < 8) {
    throw new Error('ADMIN_PASSWORD environment variable must be at least 8 characters.');
  }

  // Idempotent guard: never overwrite an existing Admin or matching user on restart
  const existingAdmin = await User.findOne({ role: USER_ROLES.ADMIN }).select('_id email role');
  if (existingAdmin) {
    return { created: false, reason: 'admin_already_exists' };
  }

  const existingByEmail = await User.findOne({ email: normalizedEmail }).select('_id email role');
  if (existingByEmail) {
    return { created: false, reason: 'email_already_exists' };
  }

  const passwordHash = await bcrypt.hash(String(password), 12);
  try {
    const adminUser = await User.create({
      name: String(name).trim() || 'System Administrator',
      email: normalizedEmail,
      passwordHash,
      role: USER_ROLES.ADMIN,
      isActive: true,
    });
    return { created: true, user: adminUser.toJSON() };
  } catch (err) {
    if (err?.code === 11000) {
      return { created: false, reason: 'duplicate_key' };
    }
    throw err;
  }
}

export async function setupInitialAdmin({ name, email, password, seedSampleData = true }) {
  if (!name || String(name).trim().length < 2) {
    throw new AppError('Administrator name must be at least 2 characters.', 400);
  }
  if (!isValidEmail(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  if (!password || String(password).length < 8) {
    throw new AppError('Password must be at least 8 characters.', 400);
  }

  const existingAdminCount = await User.countDocuments({ role: USER_ROLES.ADMIN });
  if (existingAdminCount > 0) {
    throw new AppError('Initial administrator setup has already been completed.', 403);
  }

  const passwordHash = await bcrypt.hash(String(password), 12);
  const adminUser = await User.create({
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    passwordHash,
    role: USER_ROLES.ADMIN,
    isActive: true,
  });

  if (seedSampleData) {
    await seedSampleCatalogAndOrders({
      adminUser,
      teamPassword: String(password),
    });
  }

  const token = signAuthToken({ id: adminUser._id, role: adminUser.role });
  return {
    user: adminUser.toJSON(),
    token,
  };
}

export async function loginUser({ email, password }) {
  if (!isValidEmail(email) || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('This account has been deactivated. Contact an administrator.', 403);
  }

  const isMatch = await bcrypt.compare(String(password), user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signAuthToken({ id: user._id, role: user.role });
  return {
    user: user.toJSON(),
    token,
  };
}
