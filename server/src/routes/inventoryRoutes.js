import express from 'express';
import {
  adjustStockHandler,
  getInventory,
  getLowStock,
  getMovementsHandler,
  issueStockHandler,
  receiveStockHandler,
} from '../controllers/inventoryController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { USER_ROLES } from '../models/User.js';

const router = express.Router();

router.use(protect);

router.get('/', getInventory);
router.get('/low-stock', getLowStock);
router.get(
  '/movements',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER, USER_ROLES.VIEWER),
  getMovementsHandler
);

router.post(
  '/receive',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER),
  receiveStockHandler
);
router.post(
  '/adjust',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER),
  adjustStockHandler
);
router.post(
  '/issue',
  authorizeRoles(USER_ROLES.ADMIN, USER_ROLES.INVENTORY_MANAGER),
  issueStockHandler
);

export default router;
