import { asyncHandler } from '../middleware/errorMiddleware.js';
import {
  cancelOrder,
  confirmOrder,
  createOrder,
  getOrderById,
  listOrders,
  updateOrderStatus,
} from '../services/orderService.js';
import { sendSuccess } from '../utils/response.js';

export const getOrders = asyncHandler(async (req, res) => {
  const { orders, pagination } = await listOrders(req.query);
  return sendSuccess(res, {
    message: 'Orders retrieved successfully',
    data: orders,
    pagination,
  });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await getOrderById(req.params.id);
  return sendSuccess(res, {
    message: 'Order retrieved successfully',
    data: order,
  });
});

export const createOrderHandler = asyncHandler(async (req, res) => {
  const idempotencyKey = req.headers['x-idempotency-key'] || req.body.idempotencyKey;
  const { order, deduplicated } = await createOrder({
    customerName: req.body.customerName,
    customerEmail: req.body.customerEmail,
    customerPhone: req.body.customerPhone,
    deliveryAddress: req.body.deliveryAddress,
    items: req.body.items,
    idempotencyKey,
    userId: req.user._id,
  });
  return sendSuccess(res, {
    statusCode: deduplicated ? 200 : 201,
    message: deduplicated
      ? 'Existing order returned for duplicate submission key'
      : 'Order created successfully',
    data: order,
  });
});

export const confirmOrderHandler = asyncHandler(async (req, res) => {
  const idempotencyKey = req.headers['x-idempotency-key'] || req.body?.idempotencyKey;
  const { order, deduplicated } = await confirmOrder({
    orderId: req.params.id,
    userId: req.user._id,
    reason: req.body?.reason,
    idempotencyKey,
  });
  return sendSuccess(res, {
    message: deduplicated
      ? 'Order was already confirmed'
      : 'Order confirmed and stock allocated successfully',
    data: order,
  });
});

export const updateOrderStatusHandler = asyncHandler(async (req, res) => {
  const { order } = await updateOrderStatus({
    orderId: req.params.id,
    newStatus: req.body.status,
    userId: req.user._id,
    reason: req.body.reason,
  });
  return sendSuccess(res, {
    message: `Order status updated to ${order.status}`,
    data: order,
  });
});

export const cancelOrderHandler = asyncHandler(async (req, res) => {
  const { order } = await cancelOrder({
    orderId: req.params.id,
    userId: req.user._id,
    reason: req.body?.reason,
  });
  return sendSuccess(res, {
    message: order.stockRestored
      ? 'Order cancelled and reserved stock restored'
      : 'Order cancelled successfully',
    data: order,
  });
});
