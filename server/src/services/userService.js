import bcrypt from 'bcryptjs';
import User, { USER_ROLES } from '../models/User.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { buildPagination } from '../utils/response.js';
import { escapeRegex, isValidEmail, isValidObjectId, parsePaginationParams } from '../utils/validation.js';

export async function listUsers(query) {
  const { page, limit, skip } = parsePaginationParams(query);
  const filter = {};

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (query.role && Object.values(USER_ROLES).includes(query.role)) {
    filter.role = query.role;
  }
  if (query.isActive === 'true' || query.isActive === 'false') {
    filter.isActive = query.isActive === 'true';
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: buildPagination({ page, limit, total }),
  };
}

export async function getUserById(id) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid user ID.', 400);
  }
  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }
  return user;
}

export async function createUser({ name, email, password, role, isActive = true }) {
  if (!name || String(name).trim().length < 2) {
    throw new AppError('User name must be at least 2 characters.', 400);
  }
  if (!isValidEmail(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  if (!password || String(password).length < 8) {
    throw new AppError('Password must be at least 8 characters.', 400);
  }
  if (!Object.values(USER_ROLES).includes(role)) {
    throw new AppError('Invalid user role specified.', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('A user with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(String(password), 12);
  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    isActive: Boolean(isActive),
  });
  return user;
}

export async function updateUser(id, payload) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid user ID.', 400);
  }
  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (payload.role && !Object.values(USER_ROLES).includes(payload.role)) {
    throw new AppError('Invalid user role specified.', 400);
  }

  // Prevent demoting the last active administrator
  if (
    user.role === USER_ROLES.ADMIN &&
    user.isActive &&
    payload.role &&
    payload.role !== USER_ROLES.ADMIN
  ) {
    const activeAdminCount = await User.countDocuments({
      role: USER_ROLES.ADMIN,
      isActive: true,
    });
    if (activeAdminCount <= 1) {
      throw new AppError('Cannot change role of the last active administrator.', 409);
    }
  }

  if (payload.name !== undefined) {
    user.name = String(payload.name).trim();
  }
  if (payload.email !== undefined) {
    if (!isValidEmail(payload.email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    user.email = String(payload.email).trim().toLowerCase();
  }
  if (payload.role !== undefined) {
    user.role = payload.role;
  }
  if (payload.password) {
    if (String(payload.password).length < 8) {
      throw new AppError('Password must be at least 8 characters.', 400);
    }
    user.passwordHash = await bcrypt.hash(String(payload.password), 12);
  }

  await user.save();
  return user;
}

export async function toggleUserStatus(id, isActive) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid user ID.', 400);
  }
  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  const nextActive = typeof isActive === 'boolean' ? isActive : !user.isActive;

  if (!nextActive && user.role === USER_ROLES.ADMIN && user.isActive) {
    const activeAdminCount = await User.countDocuments({
      role: USER_ROLES.ADMIN,
      isActive: true,
    });
    if (activeAdminCount <= 1) {
      throw new AppError('Cannot deactivate the last active administrator.', 409);
    }
  }

  user.isActive = nextActive;
  await user.save();
  return user;
}
