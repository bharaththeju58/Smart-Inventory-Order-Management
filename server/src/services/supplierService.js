import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { escapeRegex, isValidEmail, isValidObjectId, isValidPhone } from '../utils/validation.js';

export async function listSuppliers(query = {}) {
  const filter = {};
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ supplierName: rx }, { email: rx }, { phone: rx }, { address: rx }];
  }
  if (query.isActive === 'true' || query.isActive === 'false') {
    filter.isActive = query.isActive === 'true';
  }

  const [suppliers, productStats] = await Promise.all([
    Supplier.find(filter).sort({ supplierName: 1 }).lean(),
    Product.aggregate([
      {
        $group: {
          _id: '$supplierId',
          productCount: { $sum: 1 },
          activeProductCount: { $sum: { $cond: ['$isActive', 1, 0] } },
          totalStockUnits: { $sum: '$quantity' },
        },
      },
    ]),
  ]);

  const statsMap = Object.fromEntries(productStats.map((s) => [String(s._id), s]));

  return suppliers.map((sup) => {
    const stats = statsMap[String(sup._id)] || {
      productCount: 0,
      activeProductCount: 0,
      totalStockUnits: 0,
    };
    return {
      ...sup,
      productCount: stats.productCount,
      activeProductCount: stats.activeProductCount,
      totalStockUnits: stats.totalStockUnits,
    };
  });
}

export async function getSupplierById(id) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid supplier ID.', 400);
  }
  const supplier = await Supplier.findById(id).lean();
  if (!supplier) {
    throw new AppError('Supplier not found.', 404);
  }

  const products = await Product.find({ supplierId: id })
    .populate('categoryId', 'categoryName')
    .sort({ name: 1 })
    .lean();

  const totalStockUnits = products.reduce((sum, p) => sum + (p.quantity || 0), 0);

  return {
    ...supplier,
    productCount: products.length,
    totalStockUnits,
    products,
  };
}

export async function createSupplier({ supplierName, email, phone, address, description = '', isActive = true }) {
  if (!supplierName || String(supplierName).trim().length < 2) {
    throw new AppError('Supplier name must be at least 2 characters.', 400);
  }
  if (!isValidEmail(email)) {
    throw new AppError('Please provide a valid supplier email address.', 400);
  }
  if (!isValidPhone(phone)) {
    throw new AppError('Please provide a valid supplier phone number.', 400);
  }
  if (!address || String(address).trim().length < 4) {
    throw new AppError('Supplier address is required.', 400);
  }

  return Supplier.create({
    supplierName: String(supplierName).trim(),
    email: String(email).trim().toLowerCase(),
    phone: String(phone).trim(),
    address: String(address).trim(),
    description: String(description || '').trim(),
    isActive: Boolean(isActive),
  });
}

export async function updateSupplier(id, payload) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid supplier ID.', 400);
  }
  const supplier = await Supplier.findById(id);
  if (!supplier) {
    throw new AppError('Supplier not found.', 404);
  }

  if (payload.supplierName !== undefined) {
    if (String(payload.supplierName).trim().length < 2) {
      throw new AppError('Supplier name must be at least 2 characters.', 400);
    }
    supplier.supplierName = String(payload.supplierName).trim();
  }
  if (payload.email !== undefined) {
    if (!isValidEmail(payload.email)) {
      throw new AppError('Please provide a valid supplier email address.', 400);
    }
    supplier.email = String(payload.email).trim().toLowerCase();
  }
  if (payload.phone !== undefined) {
    if (!isValidPhone(payload.phone)) {
      throw new AppError('Please provide a valid supplier phone number.', 400);
    }
    supplier.phone = String(payload.phone).trim();
  }
  if (payload.address !== undefined) {
    if (String(payload.address).trim().length < 4) {
      throw new AppError('Supplier address is required.', 400);
    }
    supplier.address = String(payload.address).trim();
  }
  if (payload.description !== undefined) {
    supplier.description = String(payload.description).trim();
  }

  await supplier.save();
  return supplier;
}

export async function toggleSupplierStatus(id, isActive) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid supplier ID.', 400);
  }
  const supplier = await Supplier.findById(id);
  if (!supplier) {
    throw new AppError('Supplier not found.', 404);
  }

  const nextActive = typeof isActive === 'boolean' ? isActive : !supplier.isActive;
  if (!nextActive) {
    const activeProducts = await Product.countDocuments({ supplierId: id, isActive: true });
    if (activeProducts > 0) {
      throw new AppError(
        `Cannot deactivate supplier with ${activeProducts} active product(s). Reassign or deactivate those products first.`,
        409
      );
    }
  }

  supplier.isActive = nextActive;
  await supplier.save();
  return supplier;
}
