import express from 'express';
import {
  createCategoryHandler,
  getCategories,
  getCategory,
  updateCategoryHandler,
  updateCategoryStatusHandler,
} from '../controllers/categoryController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { USER_ROLES } from '../models/User.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getCategories)
  .post(authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER), createCategoryHandler);

router
  .route('/:id')
  .get(getCategory)
  .put(authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER), updateCategoryHandler);

router.patch(
  '/:id/status',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER),
  updateCategoryStatusHandler
);

export default router;
