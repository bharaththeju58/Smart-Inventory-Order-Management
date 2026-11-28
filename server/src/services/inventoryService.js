import Product from '../models/Product.js';
import StockMovement, { MOVEMENT_TYPE } from '../models/StockMovement.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { buildPagination } from '../utils/response.js';
import { withOptionalTransaction } from '../utils/transaction.js';
import { escapeRegex, isValidObjectId, parsePaginationParams } from '../utils/validation.js';
import { computeStockStatus } from './productService.js';

export async function getInventoryOverview() {
  const [products, recentMovements] = await Promise.all([
    Product.find({ isActive: true })
      .populate('categoryId', 'categoryName')
      .populate('supplierId', 'supplierName')
      .sort({ updatedAt: -1 })
      .lean(),
    StockMovement.find()
      .populate('productId', 'name SKU')
      .populate('updatedBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  let totalStockUnits = 0;
  let inStockProducts = 0;
  let lowStockWarningProducts = 0;
  let outOfStockProducts = 0;

  for (const p of products) {
    totalStockUnits += p.quantity;
    if (p.quantity <= 0) {
      outOfStockProducts += 1;
    } else if (p.quantity <= p.reorderLevel) {
      lowStockWarningProducts += 1;
    } else {
      inStockProducts += 1;
    }
  }

  // Section 11 rule: A product is considered low stock when quantity <= reorderLevel
  const lowStockCount = lowStockWarningProducts + outOfStockProducts;

  return {
    summary: {
      totalActiveProducts: products.length,
      totalStockUnits,
      inStockProducts,
      lowStockProducts: lowStockCount,
      lowStockWarningOnly: lowStockWarningProducts,
      outOfStockProducts,
    },
    recentlyUpdatedProducts: products.slice(0, 12).map((p) => ({
      ...p,
      stockStatus: computeStockStatus(p.quantity, p.reorderLevel),
    })),
    recentMovements,
  };
}

export async function getLowStockProducts(query = {}) {
  const { page, limit, skip } = parsePaginationParams(query);
  const filter = {
    isActive: true,
    $expr: { $lte: ['$quantity', '$reorderLevel'] },
  };

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: rx }, { SKU: rx }];
  }
  if (query.categoryId) {
    if (!isValidObjectId(query.categoryId)) {
      throw new AppError('Invalid category filter.', 400);
    }
    filter.categoryId = query.categoryId;
  }
  if (query.supplierId) {
    if (!isValidObjectId(query.supplierId)) {
      throw new AppError('Invalid supplier filter.', 400);
    }
    filter.supplierId = query.supplierId;
  }
  if (query.stockStatus === 'out_of_stock') {
    filter.quantity = 0;
  } else if (query.stockStatus === 'low_stock') {
    filter.$expr = { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$reorderLevel'] }] };
  }

  const sortOrder = query.sort === 'quantity_desc' ? { quantity: -1 } : { quantity: 1, name: 1 };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'categoryName')
      .populate('supplierId', 'supplierName email phone')
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products: products.map((p) => ({
      ...p,
      stockStatus: computeStockStatus(p.quantity, p.reorderLevel),
    })),
    pagination: buildPagination({ page, limit, total }),
  };
}

async function applyStockDelta({
  productId,
  delta,
  movementType,
  reason,
  referenceId = '',
  userId,
}) {
  if (!isValidObjectId(productId)) {
    throw new AppError('Valid product ID is required.', 400);
  }
  const absQty = Math.abs(Number(delta));
  if (!Number.isInteger(absQty) || absQty <= 0) {
    throw new AppError('Quantity must be a positive whole number.', 400);
  }
  if (!reason || String(reason).trim().length < 3) {
    throw new AppError('A clear reason (min 3 characters) is required for stock changes.', 400);
  }

  return withOptionalTransaction(async (session) => {
    const queryFilter = { _id: productId };
    if (delta < 0) {
      queryFilter.quantity = { $gte: absQty };
    }

    const updatedProduct = await Product.findOneAndUpdate(
      queryFilter,
      { $inc: { quantity: delta } },
      { new: true, session: session || undefined }
    )
      .populate('categoryId', 'categoryName')
      .populate('supplierId', 'supplierName');

    if (!updatedProduct) {
      const existing = await Product.findById(productId).session(session || null);
      if (!existing) {
        throw new AppError('Product not found.', 404);
      }
      throw new AppError(
        `Insufficient stock. Available quantity: ${existing.quantity}. Stock cannot become negative.`,
        409
      );
    }

    const newQuantity = updatedProduct.quantity;
    const previousQuantity = newQuantity - delta;

    const [movement] = await StockMovement.create(
      [
        {
          productId: updatedProduct._id,
          movementType,
          quantity: absQty,
          previousQuantity,
          newQuantity,
          referenceId: String(referenceId || '').trim(),
          reason: String(reason).trim(),
          updatedBy: userId,
        },
      ],
      session ? { session } : undefined
    );

    return {
      product: {
        ...updatedProduct.toJSON(),
        stockStatus: computeStockStatus(updatedProduct.quantity, updatedProduct.reorderLevel),
      },
      movement,
    };
  });
}

export async function receiveStock({ productId, quantity, reason, referenceId, userId }) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new AppError('Received quantity must be a positive whole number.', 400);
  }
  return applyStockDelta({
    productId,
    delta: qty,
    movementType: MOVEMENT_TYPE.RECEIPT,
    reason: reason || 'Stock receipt from supplier',
    referenceId,
    userId,
  });
}

export async function adjustStock({ productId, adjustmentType, quantity, reason, referenceId, userId }) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new AppError('Adjustment quantity must be a positive whole number.', 400);
  }
  const normalizedType = String(adjustmentType || '').toUpperCase();
  if (normalizedType !== 'INCREASE' && normalizedType !== 'DECREASE') {
    throw new AppError('Adjustment type must be INCREASE or DECREASE.', 400);
  }

  return applyStockDelta({
    productId,
    delta: normalizedType === 'INCREASE' ? qty : -qty,
    movementType:
      normalizedType === 'INCREASE'
        ? MOVEMENT_TYPE.ADJUSTMENT_INCREASE
        : MOVEMENT_TYPE.ADJUSTMENT_DECREASE,
    reason,
    referenceId,
    userId,
  });
}

export async function issueStock({ productId, quantity, reason, referenceId, userId }) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new AppError('Issued quantity must be a positive whole number.', 400);
  }
  return applyStockDelta({
    productId,
    delta: -qty,
    movementType: MOVEMENT_TYPE.ISSUE,
    reason,
    referenceId,
    userId,
  });
}

export async function getStockMovements(query = {}) {
  const { page, limit, skip } = parsePaginationParams(query);
  const filter = {};

  if (query.productId) {
    if (!isValidObjectId(query.productId)) {
      throw new AppError('Invalid product ID filter.', 400);
    }
    filter.productId = query.productId;
  }

  if (query.movementType && Object.values(MOVEMENT_TYPE).includes(query.movementType)) {
    filter.movementType = query.movementType;
  }

  if (query.updatedBy) {
    if (!isValidObjectId(query.updatedBy)) {
      throw new AppError('Invalid user filter.', 400);
    }
    filter.updatedBy = query.updatedBy;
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

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
    const matchingProducts = await Product.find({ $or: [{ name: rx }, { SKU: rx }] })
      .select('_id')
      .lean();
    const productIds = matchingProducts.map((p) => p._id);
    filter.$or = [{ reason: rx }, { referenceId: rx }, { productId: { $in: productIds } }];
  }

  const [movements, total] = await Promise.all([
    StockMovement.find(filter)
      .populate('productId', 'name SKU image')
      .populate('updatedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StockMovement.countDocuments(filter),
  ]);

  return {
    movements,
    pagination: buildPagination({ page, limit, total }),
  };
}
