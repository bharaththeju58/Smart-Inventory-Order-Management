import crypto from 'crypto';
import Order, { ORDER_STATUS } from '../models/Order.js';
import Product from '../models/Product.js';
import StockMovement, { MOVEMENT_TYPE } from '../models/StockMovement.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { buildPagination } from '../utils/response.js';
import { withOptionalTransaction } from '../utils/transaction.js';
import {
  escapeRegex,
  isValidEmail,
  isValidObjectId,
  isValidPhone,
  parsePaginationParams,
} from '../utils/validation.js';

const VALID_STATUS_TRANSITIONS = {
  [ORDER_STATUS.CREATED]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.COMPLETED]: [],
  [ORDER_STATUS.CANCELLED]: [],
};

async function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${suffix}`;
}

export async function listOrders(query = {}) {
  const { page, limit, skip } = parsePaginationParams(query);
  const filter = {};

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ orderNumber: rx }, { customerName: rx }, { customerEmail: rx }];
  }

  if (query.status && Object.values(ORDER_STATUS).includes(query.status)) {
    filter.status = query.status;
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      const start = new Date(query.startDate);
      if (!Number.isNaN(start.getTime())) filter.createdAt.$gte = start;
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  let sort = { createdAt: -1 };
  switch (query.sort) {
    case 'date_asc':
      sort = { createdAt: 1 };
      break;
    case 'amount_desc':
      sort = { totalAmount: -1 };
      break;
    case 'amount_asc':
      sort = { totalAmount: 1 };
      break;
    case 'date_desc':
    default:
      sort = { createdAt: -1 };
      break;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('createdBy', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: buildPagination({ page, limit, total }),
  };
}

export async function getOrderById(id) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid order ID.', 400);
  }
  const order = await Order.findById(id)
    .populate('createdBy', 'name email role')
    .populate('statusHistory.updatedBy', 'name email role')
    .populate('items.productId', 'name SKU image quantity isActive')
    .lean();

  if (!order) {
    throw new AppError('Order not found.', 404);
  }
  return order;
}

export async function createOrder({
  customerName,
  customerEmail,
  customerPhone,
  deliveryAddress,
  items,
  idempotencyKey,
  userId,
}) {
  if (!customerName || String(customerName).trim().length < 2) {
    throw new AppError('Customer name is required.', 400);
  }
  if (!isValidEmail(customerEmail)) {
    throw new AppError('Valid customer email is required.', 400);
  }
  if (!isValidPhone(customerPhone)) {
    throw new AppError('Valid customer phone number is required.', 400);
  }
  if (!deliveryAddress || String(deliveryAddress).trim().length < 5) {
    throw new AppError('Delivery address is required.', 400);
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('Order must include at least one product item.', 400);
  }

  // Rule 6: Idempotency check for duplicate submission protection
  const normalizedIdempotencyKey =
    idempotencyKey && String(idempotencyKey).trim().length > 0
      ? String(idempotencyKey).trim()
      : undefined;

  if (normalizedIdempotencyKey) {
    const existingOrder = await Order.findOne({ idempotencyKey: normalizedIdempotencyKey })
      .populate('createdBy', 'name email role')
      .lean();
    if (existingOrder) {
      return { order: existingOrder, deduplicated: true };
    }
  }

  // Merge duplicate product lines safely and validate quantities
  const mergedQtyMap = new Map();
  for (const rawItem of items) {
    if (!rawItem || !isValidObjectId(rawItem.productId)) {
      throw new AppError('Every order item must reference a valid product ID.', 400);
    }
    const qty = Number(rawItem.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new AppError('Order item quantity must be a positive whole number.', 400);
    }
    const pid = String(rawItem.productId);
    mergedQtyMap.set(pid, (mergedQtyMap.get(pid) || 0) + qty);
  }

  const productIds = Array.from(mergedQtyMap.keys());
  const dbProducts = await Product.find({ _id: { $in: productIds } }).lean();
  const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

  // Rule 1 & Rule 7: Server-side price calculation and price snapshot from MongoDB
  const orderItems = [];
  let totalAmount = 0;

  for (const [pid, qty] of mergedQtyMap.entries()) {
    const product = productMap.get(pid);
    if (!product) {
      throw new AppError('One or more selected products do not exist.', 404);
    }
    if (!product.isActive) {
      throw new AppError(`Product "${product.name}" is inactive and cannot be ordered.`, 400);
    }
    const unitPrice = Number(product.price);
    const lineTotal = Number((unitPrice * qty).toFixed(2));
    totalAmount = Number((totalAmount + lineTotal).toFixed(2));

    orderItems.push({
      productId: product._id,
      productNameSnapshot: product.name,
      SKUSnapshot: product.SKU,
      unitPrice,
      quantity: qty,
      lineTotal,
    });
  }

  const orderNumber = await generateOrderNumber();

  try {
    const order = await Order.create({
      orderNumber,
      customerName: String(customerName).trim(),
      customerEmail: String(customerEmail).trim().toLowerCase(),
      customerPhone: String(customerPhone).trim(),
      deliveryAddress: String(deliveryAddress).trim(),
      items: orderItems,
      totalAmount,
      status: ORDER_STATUS.CREATED,
      createdBy: userId,
      stockDeducted: false,
      stockRestored: false,
      ...(normalizedIdempotencyKey ? { idempotencyKey: normalizedIdempotencyKey } : {}),
      statusHistory: [
        {
          previousStatus: null,
          newStatus: ORDER_STATUS.CREATED,
          updatedBy: userId,
          reason: 'Order created (awaiting confirmation)',
          timestamp: new Date(),
        },
      ],
    });

    const populated = await getOrderById(String(order._id));
    return { order: populated, deduplicated: false };
  } catch (err) {
    // Handle concurrent duplicate idempotencyKey race
    if (err.code === 11000 && normalizedIdempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey: normalizedIdempotencyKey })
        .populate('createdBy', 'name email role')
        .lean();
      if (existing) {
        return { order: existing, deduplicated: true };
      }
    }
    throw err;
  }
}

export async function confirmOrder({ orderId, userId, reason = 'Order confirmed and stock allocated', idempotencyKey }) {
  if (!isValidObjectId(orderId)) {
    throw new AppError('Invalid order ID.', 400);
  }

  const normalizedConfirmKey =
    idempotencyKey && String(idempotencyKey).trim().length > 0
      ? String(idempotencyKey).trim()
      : undefined;

  if (normalizedConfirmKey) {
    const alreadyConfirmed = await Order.findOne({
      _id: orderId,
      confirmIdempotencyKey: normalizedConfirmKey,
    });
    if (alreadyConfirmed) {
      return { order: await getOrderById(orderId), deduplicated: true };
    }
  }

  await withOptionalTransaction(async (session) => {
    const order = await Order.findById(orderId).session(session || null);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.status === ORDER_STATUS.CANCELLED) {
      throw new AppError('Cancelled orders cannot be confirmed.', 409);
    }
    if (order.status !== ORDER_STATUS.CREATED || order.stockDeducted) {
      throw new AppError(`Order has already been ${order.status.toLowerCase()}.`, 409);
    }

    // Rule 2: Pre-check stock availability for every item before deducting anything
    const productIds = order.items.map((i) => i.productId);
    const products = await Product.find({ _id: { $in: productIds } }).session(session || null);
    const prodMap = new Map(products.map((p) => [String(p._id), p]));

    for (const item of order.items) {
      const prod = prodMap.get(String(item.productId));
      if (!prod) {
        throw new AppError(`Product "${item.productNameSnapshot}" no longer exists.`, 404);
      }
      if (!prod.isActive) {
        throw new AppError(`Product "${prod.name}" is inactive and cannot be confirmed.`, 400);
      }
      if (prod.quantity < item.quantity) {
        throw new AppError(
          `Insufficient stock for ${prod.name}. Available quantity: ${prod.quantity}.`,
          409
        );
      }
    }

    // Rule 3 & 4: Conditional atomic stock deduction (with compensation rollback if session is null)
    const deductedItems = [];
    try {
      for (const item of order.items) {
        const updatedProd = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            isActive: true,
            quantity: { $gte: item.quantity },
          },
          { $inc: { quantity: -item.quantity } },
          { new: true, session: session || undefined }
        );

        if (!updatedProd) {
          const latest = await Product.findById(item.productId).session(session || null);
          const avail = latest ? latest.quantity : 0;
          throw new AppError(
            `Insufficient stock for ${item.productNameSnapshot}. Available quantity: ${avail}.`,
            409
          );
        }

        deductedItems.push({
          productId: updatedProd._id,
          quantity: item.quantity,
          previousQuantity: updatedProd.quantity + item.quantity,
          newQuantity: updatedProd.quantity,
        });
      }

      // Atomically lock and transition the order status from CREATED -> CONFIRMED
      const updateDoc = {
        $set: {
          status: ORDER_STATUS.CONFIRMED,
          stockDeducted: true,
          ...(normalizedConfirmKey ? { confirmIdempotencyKey: normalizedConfirmKey } : {}),
        },
        $push: {
          statusHistory: {
            previousStatus: ORDER_STATUS.CREATED,
            newStatus: ORDER_STATUS.CONFIRMED,
            updatedBy: userId,
            reason: String(reason || 'Order confirmed and stock allocated').trim(),
            timestamp: new Date(),
          },
        },
      };

      const lockedOrder = await Order.findOneAndUpdate(
        {
          _id: orderId,
          status: ORDER_STATUS.CREATED,
          stockDeducted: false,
        },
        updateDoc,
        { new: true, session: session || undefined }
      );

      if (!lockedOrder) {
        throw new AppError('Order confirmation conflict: order state changed concurrently.', 409);
      }

      // Record stock movement audit entries
      await StockMovement.insertMany(
        deductedItems.map((d) => ({
          productId: d.productId,
          movementType: MOVEMENT_TYPE.ORDER_DEDUCTION,
          quantity: d.quantity,
          previousQuantity: d.previousQuantity,
          newQuantity: d.newQuantity,
          referenceId: lockedOrder.orderNumber,
          reason: `Stock deducted on confirmation of order ${lockedOrder.orderNumber}`,
          updatedBy: userId,
        })),
        session ? { session } : undefined
      );
    } catch (err) {
      // If running without MongoDB transactions (standalone mode), compensate any deducted items
      if (!session && deductedItems.length > 0) {
        for (const d of deductedItems) {
          await Product.updateOne({ _id: d.productId }, { $inc: { quantity: d.quantity } });
        }
      }
      throw err;
    }
  });

  return { order: await getOrderById(orderId), deduplicated: false };
}

export async function updateOrderStatus({ orderId, newStatus, userId, reason = '' }) {
  if (!isValidObjectId(orderId)) {
    throw new AppError('Invalid order ID.', 400);
  }
  const targetStatus = String(newStatus || '').toUpperCase();
  if (!Object.values(ORDER_STATUS).includes(targetStatus)) {
    throw new AppError('Invalid target order status.', 400);
  }
  if (targetStatus === ORDER_STATUS.CONFIRMED) {
    return confirmOrder({ orderId, userId, reason });
  }
  if (targetStatus === ORDER_STATUS.CANCELLED) {
    return cancelOrder({ orderId, userId, reason });
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const allowed = VALID_STATUS_TRANSITIONS[order.status] || [];
  if (!allowed.includes(targetStatus)) {
    throw new AppError(
      `Invalid status transition from ${order.status} to ${targetStatus}.`,
      409
    );
  }

  const updated = await Order.findOneAndUpdate(
    { _id: orderId, status: order.status },
    {
      $set: { status: targetStatus },
      $push: {
        statusHistory: {
          previousStatus: order.status,
          newStatus: targetStatus,
          updatedBy: userId,
          reason:
            String(reason || '').trim() ||
            (targetStatus === ORDER_STATUS.PROCESSING
              ? 'Order moved to warehouse processing'
              : 'Order marked as completed'),
          timestamp: new Date(),
        },
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new AppError('Order status changed concurrently. Please refresh and try again.', 409);
  }

  return { order: await getOrderById(orderId) };
}

export async function cancelOrder({ orderId, userId, reason = 'Order cancelled' }) {
  if (!isValidObjectId(orderId)) {
    throw new AppError('Invalid order ID.', 400);
  }

  await withOptionalTransaction(async (session) => {
    const order = await Order.findById(orderId).session(session || null);
    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.status === ORDER_STATUS.CANCELLED) {
      throw new AppError('Order has already been cancelled.', 409);
    }
    if (order.status === ORDER_STATUS.COMPLETED) {
      throw new AppError('Completed orders cannot be cancelled.', 409);
    }

    const previousStatus = order.status;

    if (!order.stockDeducted) {
      // Order was never confirmed (CREATED) -> cancel atomically without touching stock
      const cancelled = await Order.findOneAndUpdate(
        {
          _id: orderId,
          status: ORDER_STATUS.CREATED,
          stockDeducted: false,
        },
        {
          $set: { status: ORDER_STATUS.CANCELLED },
          $push: {
            statusHistory: {
              previousStatus,
              newStatus: ORDER_STATUS.CANCELLED,
              updatedBy: userId,
              reason: String(reason || 'Order cancelled prior to stock allocation').trim(),
              timestamp: new Date(),
            },
          },
        },
        { new: true, session: session || undefined }
      );

      if (!cancelled) {
        throw new AppError('Order has already been updated or cancelled.', 409);
      }
      return;
    }

    // Rule 5: Idempotent cancellation & single restoration of deducted stock
    const claimedCancellation = await Order.findOneAndUpdate(
      {
        _id: orderId,
        status: { $in: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING] },
        stockDeducted: true,
        stockRestored: false,
      },
      {
        $set: {
          status: ORDER_STATUS.CANCELLED,
          stockRestored: true,
        },
        $push: {
          statusHistory: {
            previousStatus,
            newStatus: ORDER_STATUS.CANCELLED,
            updatedBy: userId,
            reason: String(reason || 'Order cancelled and stock restored').trim(),
            timestamp: new Date(),
          },
        },
      },
      { new: true, session: session || undefined }
    );

    if (!claimedCancellation) {
      throw new AppError('Order has already been cancelled.', 409);
    }

    const movementDocs = [];
    for (const item of claimedCancellation.items) {
      const restoredProd = await Product.findOneAndUpdate(
        { _id: item.productId },
        { $inc: { quantity: item.quantity } },
        { new: true, session: session || undefined }
      );

      if (restoredProd) {
        movementDocs.push({
          productId: restoredProd._id,
          movementType: MOVEMENT_TYPE.ORDER_RESTORATION,
          quantity: item.quantity,
          previousQuantity: restoredProd.quantity - item.quantity,
          newQuantity: restoredProd.quantity,
          referenceId: claimedCancellation.orderNumber,
          reason: `Stock restored on cancellation of order ${claimedCancellation.orderNumber}`,
          updatedBy: userId,
        });
      }
    }

    if (movementDocs.length > 0) {
      await StockMovement.insertMany(movementDocs, session ? { session } : undefined);
    }
  });

  return { order: await getOrderById(orderId) };
}
