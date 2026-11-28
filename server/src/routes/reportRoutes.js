import express from 'express';
import {
  getDashboardReport,
  getInventoryReportHandler,
  getOrderReportHandler,
  getSalesReportHandler,
  getTopProductsReportHandler,
} from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { USER_ROLES } from '../models/User.js';

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboardReport);
router.get(
  '/sales',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SALES_EMPLOYEE, USER_ROLES.VIEWER),
  getSalesReportHandler
);
router.get(
  '/inventory',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER, USER_ROLES.VIEWER),
  getInventoryReportHandler
);
router.get(
  '/orders',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.SALES_EMPLOYEE, USER_ROLES.VIEWER),
  getOrderReportHandler
);
router.get('/top-products', getTopProductsReportHandler);

export default router;
