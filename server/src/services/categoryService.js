import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { escapeRegex, isValidObjectId } from '../utils/validation.js';

export async function listCategories(query = {}) {
  const filter = {};
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ categoryName: rx }, { description: rx }];
  }
  if (query.isActive === 'true' || query.isActive === 'false') {
    filter.isActive = query.isActive === 'true';
  }

  const [categories, productCounts] = await Promise.all([
    Category.find(filter).sort({ categoryName: 1 }).lean(),
    Product.aggregate([
      {
        $group: {
          _id: '$categoryId',
          totalProducts: { $sum: 1 },
          activeProducts: { $sum: { $cond: ['$isActive', 1, 0] } },
          totalStock: { $sum: '$quantity' },
        },
      },
    ]),
  ]);

  const countMap = Object.fromEntries(productCounts.map((c) => [String(c._id), c]));

  return categories.map((cat) => {
    const stats = countMap[String(cat._id)] || {
      totalProducts: 0,
      activeProducts: 0,
      totalStock: 0,
    };
    return {
      ...cat,
      productCount: stats.totalProducts,
      activeProductCount: stats.activeProducts,
      totalStock: stats.totalStock,
    };
  });
}

export async function getCategoryById(id) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid category ID.', 400);
  }
  const category = await Category.findById(id).lean();
  if (!category) {
    throw new AppError('Category not found.', 404);
  }
  const products = await Product.find({ categoryId: id })
    .populate('supplierId', 'supplierName')
    .sort({ name: 1 })
    .lean();

  return {
    ...category,
    productCount: products.length,
    activeProductCount: products.filter((p) => p.isActive).length,
    products,
  };
}

export async function createCategory({ categoryName, description = '', isActive = true }) {
  if (!categoryName || String(categoryName).trim().length < 2) {
    throw new AppError('Category name must be at least 2 characters.', 400);
  }
  const existing = await Category.findOne({
    categoryName: new RegExp(`^${escapeRegex(String(categoryName).trim())}$`, 'i'),
  });
  if (existing) {
    throw new AppError('Category name already exists.', 409);
  }

  return Category.create({
    categoryName: String(categoryName).trim(),
    description: String(description || '').trim(),
    isActive: Boolean(isActive),
  });
}

export async function updateCategory(id, payload) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid category ID.', 400);
  }
  const category = await Category.findById(id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (payload.categoryName !== undefined) {
    const trimmed = String(payload.categoryName).trim();
    if (trimmed.length < 2) {
      throw new AppError('Category name must be at least 2 characters.', 400);
    }
    const dup = await Category.findOne({
      _id: { $ne: id },
      categoryName: new RegExp(`^${escapeRegex(trimmed)}$`, 'i'),
    });
    if (dup) {
      throw new AppError('Category name already exists.', 409);
    }
    category.categoryName = trimmed;
  }

  if (payload.description !== undefined) {
    category.description = String(payload.description).trim();
  }

  await category.save();
  return category;
}

export async function toggleCategoryStatus(id, isActive) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid category ID.', 400);
  }
  const category = await Category.findById(id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const nextActive = typeof isActive === 'boolean' ? isActive : !category.isActive;

  if (!nextActive) {
    const activeProductsCount = await Product.countDocuments({
      categoryId: id,
      isActive: true,
    });
    if (activeProductsCount > 0) {
      throw new AppError(
        `Cannot deactivate category because it has ${activeProductsCount} active product(s). Reassign or deactivate those products first.`,
        409
      );
    }
  }

  category.isActive = nextActive;
  await category.save();
  return category;
}
