import express from 'express';
import {
  createUserHandler,
  getUser,
  getUsers,
  updateUserHandler,
  updateUserStatusHandler,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { USER_ROLES } from '../models/User.js';

const router = express.Router();

router.use(protect, authorizeRoles(USER_ROLES.ADMIN));

router.route('/').get(getUsers).post(createUserHandler);
router.route('/:id').get(getUser).put(updateUserHandler);
router.patch('/:id/status', updateUserStatusHandler);

export default router;
