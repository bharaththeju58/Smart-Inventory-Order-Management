import express from 'express';
import {
  cancelOrderHandler,
  confirmOrderHandler,
  createOrderHandler,
  getOrder,
  getOrders,
  updateOrderStatusHandler,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { USER_ROLES } from '../models/User.js';

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getOrders)
  .post(authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SALES_EMPLOYEE), createOrderHandler);

router.get('/:id', getOrder);

router.post(
  '/:id/confirm',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SALES_EMPLOYEE),
  confirmOrderHandler
);

router.patch(
  '/:id/status',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SALES_EMPLOYEE, USER_ROLES.INVENTORY_MANAGER),
  updateOrderStatusHandler
);

router.post(
  '/:id/cancel',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SALES_EMPLOYEE),
  cancelOrderHandler
);

export default router;
