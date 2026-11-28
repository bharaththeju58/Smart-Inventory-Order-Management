import express from 'express';
import {
  createSupplierHandler,
  getSupplier,
  getSuppliers,
  updateSupplierHandler,
  updateSupplierStatusHandler,
} from '../controllers/supplierController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { USER_ROLES } from '../models/User.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getSuppliers)
  .post(authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER), createSupplierHandler);

router
  .route('/:id')
  .get(getSupplier)
  .put(authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER), updateSupplierHandler);

router.patch(
  '/:id/status',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER),
  updateSupplierStatusHandler
);

export default router;
