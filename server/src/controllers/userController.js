import { asyncHandler } from '../middleware/errorMiddleware.js';
import {
  createUser,
  getUserById,
  listUsers,
  toggleUserStatus,
  updateUser,
} from '../services/userService.js';
import { sendSuccess } from '../utils/response.js';

export const getUsers = asyncHandler(async (req, res) => {
  const { users, pagination } = await listUsers(req.query);
  return sendSuccess(res, {
    message: 'Users retrieved successfully',
    data: users,
    pagination,
  });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await getUserById(req.params.id);
  return sendSuccess(res, {
    message: 'User retrieved successfully',
    data: user,
  });
});

export const createUserHandler = asyncHandler(async (req, res) => {
  const user = await createUser(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'User created successfully',
    data: user,
  });
});

export const updateUserHandler = asyncHandler(async (req, res) => {
  const user = await updateUser(req.params.id, req.body);
  return sendSuccess(res, {
    message: 'User updated successfully',
    data: user,
  });
});

export const updateUserStatusHandler = asyncHandler(async (req, res) => {
  const user = await toggleUserStatus(req.params.id, req.body.isActive);
  return sendSuccess(res, {
    message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
    data: user,
  });
});
