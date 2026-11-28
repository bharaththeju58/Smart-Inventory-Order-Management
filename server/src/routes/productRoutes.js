import express from 'express';
import {
  createProductHandler,
  getProduct,
  getProducts,
  updateProductHandler,
  updateProductStatusHandler,
} from '../controllers/productController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { USER_ROLES } from '../models/User.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getProducts)
  .post(authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER), createProductHandler);

router
  .route('/:id')
  .get(getProduct)
  .put(authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER), updateProductHandler);

router.patch(
  '/:id/status',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER),
  updateProductStatusHandler
);

export default router;
