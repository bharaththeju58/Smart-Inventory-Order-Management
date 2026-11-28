import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Supplier from '../models/Supplier.js';
import StockMovement, { MOVEMENT_TYPE } from '../models/StockMovement.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { buildPagination } from '../utils/response.js';
import {
  escapeRegex,
  isSafeImageUrl,
  isValidObjectId,
  parsePaginationParams,
} from '../utils/validation.js';

export function computeStockStatus(quantity, reorderLevel) {
  if (quantity <= 0) return 'OUT_OF_STOCK';
  if (quantity <= reorderLevel) return 'LOW_STOCK';
  return 'IN_STOCK';
}

export async function listProducts(query = {}) {
  const { page, limit, skip } = parsePaginationParams(query);
  const filter = {};

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: rx }, { SKU: rx }, { description: rx }];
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

  if (query.isActive === 'true' || query.isActive === 'false') {
    filter.isActive = query.isActive === 'true';
  }

  if (query.stockStatus === 'out_of_stock') {
    filter.quantity = 0;
  } else if (query.stockStatus === 'low_stock') {
    filter.$expr = { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$reorderLevel'] }] };
  } else if (query.stockStatus === 'in_stock') {
    filter.$expr = { $gt: ['$quantity', '$reorderLevel'] };
  } else if (query.stockStatus === 'needs_reorder') {
    filter.$expr = { $lte: ['$quantity', '$reorderLevel'] };
  }

  let sort = { createdAt: -1 };
  switch (query.sort) {
    case 'name_asc':
      sort = { name: 1 };
      break;
    case 'name_desc':
      sort = { name: -1 };
      break;
    case 'price_asc':
      sort = { price: 1 };
      break;
    case 'price_desc':
      sort = { price: -1 };
      break;
    case 'quantity_asc':
      sort = { quantity: 1 };
      break;
    case 'quantity_desc':
      sort = { quantity: -1 };
      break;
    case 'newest':
    default:
      sort = { createdAt: -1 };
      break;
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'categoryName isActive')
      .populate('supplierId', 'supplierName email phone isActive')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  const enriched = products.map((p) => ({
    ...p,
    stockStatus: computeStockStatus(p.quantity, p.reorderLevel),
  }));

  return {
    products: enriched,
    pagination: buildPagination({ page, limit, total }),
  };
}

export async function getProductById(id) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid product ID.', 400);
  }
  const product = await Product.findById(id)
    .populate('categoryId', 'categoryName isActive')
    .populate('supplierId', 'supplierName email phone isActive')
    .lean();

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  return {
    ...product,
    stockStatus: computeStockStatus(product.quantity, product.reorderLevel),
  };
}

export async function createProduct(payload, userId) {
  const {
    name,
    SKU,
    description = '',
    image = '',
    categoryId,
    supplierId,
    price,
    quantity = 0,
    reorderLevel = 10,
    isActive = true,
  } = payload;

  if (!name || String(name).trim().length < 2) {
    throw new AppError('Product name is required (min 2 characters).', 400);
  }
  if (!SKU || String(SKU).trim().length < 2) {
    throw new AppError('Product SKU is required.', 400);
  }
  if (!isValidObjectId(categoryId)) {
    throw new AppError('Valid category reference is required.', 400);
  }
  if (!isValidObjectId(supplierId)) {
    throw new AppError('Valid supplier reference is required.', 400);
  }
  if (!isSafeImageUrl(image)) {
    throw new AppError('Product image URL must be an http/https URL or local asset path.', 400);
  }

  const numPrice = Number(price);
  const numQty = Number(quantity);
  const numReorder = Number(reorderLevel);

  if (!Number.isFinite(numPrice) || numPrice <= 0) {
    throw new AppError('Selling price must be greater than zero.', 400);
  }
  if (!Number.isInteger(numQty) || numQty < 0) {
    throw new AppError('Quantity cannot be negative and must be a whole number.', 400);
  }
  if (!Number.isInteger(numReorder) || numReorder < 0) {
    throw new AppError('Reorder level cannot be negative and must be a whole number.', 400);
  }

  const [category, supplier] = await Promise.all([
    Category.findById(categoryId),
    Supplier.findById(supplierId),
  ]);

  if (!category) {
    throw new AppError('Referenced category does not exist.', 404);
  }
  if (!supplier) {
    throw new AppError('Referenced supplier does not exist.', 404);
  }

  const normalizedSku = String(SKU).trim().toUpperCase();
  const existingSku = await Product.findOne({ SKU: normalizedSku });
  if (existingSku) {
    throw new AppError('Product SKU already exists.', 409);
  }

  const product = await Product.create({
    name: String(name).trim(),
    SKU: normalizedSku,
    description: String(description || '').trim(),
    image: String(image || '').trim(),
    categoryId,
    supplierId,
    price: Number(numPrice.toFixed(2)),
    quantity: numQty,
    reorderLevel: numReorder,
    isActive: Boolean(isActive),
  });

  if (numQty > 0 && userId) {
    await StockMovement.create({
      productId: product._id,
      movementType: MOVEMENT_TYPE.RECEIPT,
      quantity: numQty,
      previousQuantity: 0,
      newQuantity: numQty,
      referenceId: `INIT-${product.SKU}`,
      reason: 'Opening stock recorded on product creation',
      updatedBy: userId,
    });
  }

  return getProductById(String(product._id));
}

export async function updateProduct(id, payload) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid product ID.', 400);
  }
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  if (payload.name !== undefined) {
    if (String(payload.name).trim().length < 2) {
      throw new AppError('Product name must be at least 2 characters.', 400);
    }
    product.name = String(payload.name).trim();
  }

  if (payload.SKU !== undefined) {
    const normalizedSku = String(payload.SKU).trim().toUpperCase();
    if (normalizedSku.length < 2) {
      throw new AppError('Product SKU is required.', 400);
    }
    const existing = await Product.findOne({ _id: { $ne: id }, SKU: normalizedSku });
    if (existing) {
      throw new AppError('Product SKU already exists.', 409);
    }
    product.SKU = normalizedSku;
  }

  if (payload.description !== undefined) {
    product.description = String(payload.description).trim();
  }

  if (payload.image !== undefined) {
    if (!isSafeImageUrl(payload.image)) {
      throw new AppError('Product image URL must be an http/https URL or local asset path.', 400);
    }
    product.image = String(payload.image).trim();
  }

  if (payload.categoryId !== undefined) {
    if (!isValidObjectId(payload.categoryId)) {
      throw new AppError('Invalid category ID.', 400);
    }
    const cat = await Category.findById(payload.categoryId);
    if (!cat) throw new AppError('Referenced category does not exist.', 404);
    product.categoryId = payload.categoryId;
  }

  if (payload.supplierId !== undefined) {
    if (!isValidObjectId(payload.supplierId)) {
      throw new AppError('Invalid supplier ID.', 400);
    }
    const sup = await Supplier.findById(payload.supplierId);
    if (!sup) throw new AppError('Referenced supplier does not exist.', 404);
    product.supplierId = payload.supplierId;
  }

  if (payload.price !== undefined) {
    const numPrice = Number(payload.price);
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      throw new AppError('Selling price must be greater than zero.', 400);
    }
    product.price = Number(numPrice.toFixed(2));
  }

  if (payload.reorderLevel !== undefined) {
    const numReorder = Number(payload.reorderLevel);
    if (!Number.isInteger(numReorder) || numReorder < 0) {
      throw new AppError('Reorder level cannot be negative.', 400);
    }
    product.reorderLevel = numReorder;
  }

  // Note: Direct quantity edits on product update are intentionally disallowed to enforce StockMovements audit trail
  await product.save();
  return getProductById(id);
}

export async function toggleProductStatus(id, isActive) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid product ID.', 400);
  }
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  product.isActive = typeof isActive === 'boolean' ? isActive : !product.isActive;
  await product.save();
  return getProductById(id);
}
