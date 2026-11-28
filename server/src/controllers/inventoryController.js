import { asyncHandler } from '../middleware/errorMiddleware.js';
import {
  adjustStock,
  getInventoryOverview,
  getLowStockProducts,
  getStockMovements,
  issueStock,
  receiveStock,
} from '../services/inventoryService.js';
import { sendSuccess } from '../utils/response.js';

export const getInventory = asyncHandler(async (_req, res) => {
  const data = await getInventoryOverview();
  return sendSuccess(res, {
    message: 'Inventory overview retrieved successfully',
    data,
  });
});

export const getLowStock = asyncHandler(async (req, res) => {
  const { products, pagination } = await getLowStockProducts(req.query);
  return sendSuccess(res, {
    message: 'Low-stock products retrieved successfully',
    data: products,
    pagination,
  });
});

export const receiveStockHandler = asyncHandler(async (req, res) => {
  const result = await receiveStock({
    productId: req.body.productId,
    quantity: req.body.quantity,
    reason: req.body.reason,
    referenceId: req.body.referenceId,
    userId: req.user._id,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Stock receipt recorded successfully.',
    data: result,
  });
});

export const adjustStockHandler = asyncHandler(async (req, res) => {
  const result = await adjustStock({
    productId: req.body.productId,
    adjustmentType: req.body.adjustmentType,
    quantity: req.body.quantity,
    reason: req.body.reason,
    referenceId: req.body.referenceId,
    userId: req.user._id,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Stock adjustment completed successfully.',
    data: result,
  });
});

export const issueStockHandler = asyncHandler(async (req, res) => {
  const result = await issueStock({
    productId: req.body.productId,
    quantity: req.body.quantity,
    reason: req.body.reason,
    referenceId: req.body.referenceId,
    userId: req.user._id,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Stock issued successfully.',
    data: result,
  });
});

export const getMovementsHandler = asyncHandler(async (req, res) => {
  const { movements, pagination } = await getStockMovements(req.query);
  return sendSuccess(res, {
    message: 'Stock movements retrieved successfully',
    data: movements,
    pagination,
  });
});
