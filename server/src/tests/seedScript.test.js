import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import User, { USER_ROLES } from '../models/User.js';
import Category from '../models/Category.js';
import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import Order, { ORDER_STATUS } from '../models/Order.js';
import StockMovement from '../models/StockMovement.js';
import { hasProductionSeedApproval, runSeed } from '../utils/seed.js';
import { getDashboardSummary } from '../services/reportService.js';

process.env.NODE_ENV = 'test';

test.before(async () => {
  await connectDB();
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Supplier.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    StockMovement.deleteMany({}),
  ]);
});

test.after(async () => {
  await disconnectDB();
});

test('Production safety guard requires explicit approval and MONGODB_URI in production', async () => {
  assert.equal(hasProductionSeedApproval([], { NODE_ENV: 'production' }), false);
  assert.equal(
    hasProductionSeedApproval([], { NODE_ENV: 'production', ALLOW_PRODUCTION_SEED: 'true' }),
    true
  );
  assert.equal(hasProductionSeedApproval(['--confirm'], { NODE_ENV: 'production' }), true);

  await assert.rejects(
    () =>
      runSeed({
        argv: [],
        env: { NODE_ENV: 'production', MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/db' },
        manageConnection: false,
      }),
    /Production seed aborted/i
  );

  await assert.rejects(
    () =>
      runSeed({
        argv: ['--confirm'],
        env: { NODE_ENV: 'production', MONGODB_URI: '', MONGO_URI: '' },
        manageConnection: false,
      }),
    /MONGODB_URI environment variable is required/i
  );
});

test('Seed script preserves existing Admin & real data while inserting 20 products, 10 customers, and 15 orders idempotently', async () => {
  const realPasswordHash = await bcrypt.hash('RealOwnerSecret2026!', 12);
  const existingAdmin = await User.create({
    name: 'Real Owner Admin',
    email: 'owner@realcompany.com',
    passwordHash: realPasswordHash,
    role: USER_ROLES.ADMIN,
    isActive: true,
  });

  const realCategory = await Category.create({
    categoryName: 'Custom Real Category',
    description: 'Existing production category',
    isActive: true,
  });

  const realSupplier = await Supplier.create({
    supplierName: 'Custom Real Supplier',
    email: 'real@supplier.example',
    phone: '+1 (555) 123-4567',
    address: '100 Main St, Austin, TX 78701',
    isActive: true,
  });

  const realProduct = await Product.create({
    name: 'Existing Production Hardware',
    SKU: 'REAL-HW-900',
    description: 'Pre-existing real inventory item',
    categoryId: realCategory._id,
    supplierId: realSupplier._id,
    price: 999.99,
    quantity: 12,
    reorderLevel: 3,
    isActive: true,
  });

  const realOrder = await Order.create({
    orderNumber: 'ORD-REAL-9001',
    customerName: 'Real Existing Client',
    customerEmail: 'realclient@example.com',
    customerPhone: '+1 (555) 987-6543',
    deliveryAddress: '500 Real St, Boston, MA 02110',
    items: [
      {
        productId: realProduct._id,
        productNameSnapshot: realProduct.name,
        SKUSnapshot: realProduct.SKU,
        unitPrice: realProduct.price,
        quantity: 1,
        lineTotal: 999.99,
      },
    ],
    totalAmount: 999.99,
    status: ORDER_STATUS.COMPLETED,
    createdBy: existingAdmin._id,
    stockDeducted: true,
    stockRestored: false,
  });

  // Run 1: Should insert 20 products across 5 categories, 10 customers across 15 orders, and preserve real data
  const firstRun = await runSeed({
    argv: ['--confirm'],
    env: {
      NODE_ENV: 'production',
      MONGODB_URI: 'mongodb://placeholder-unused-because-manageConnection-false/smartstock',
      ALLOW_PRODUCTION_SEED: 'true',
      SEED_ADMIN_EMAIL: 'different-admin@smartinventory.io',
    },
    manageConnection: false,
  });

  assert.equal(firstRun.skipped, false);
  assert.equal(firstRun.categories, 5);
  assert.equal(firstRun.suppliers, 5);
  assert.equal(firstRun.products, 20);
  assert.equal(firstRun.customersRepresented, 10);
  assert.equal(firstRun.orders, 15);
  assert.ok(firstRun.movements >= 20);

  // Admin count remains 1 (no duplicate Admin created; password preserved)
  const admins = await User.find({ role: USER_ROLES.ADMIN }).select('+passwordHash');
  assert.equal(admins.length, 1);
  assert.equal(admins[0].email, 'owner@realcompany.com');
  assert.equal(await bcrypt.compare('RealOwnerSecret2026!', admins[0].passwordHash), true);
  assert.equal(await User.countDocuments(), 1);

  // Verify pre-existing real records were untouched
  const reloadedRealProduct = await Product.findById(realProduct._id);
  assert.equal(reloadedRealProduct.quantity, 12);
  assert.equal(reloadedRealProduct.price, 999.99);
  const reloadedRealOrder = await Order.findById(realOrder._id);
  assert.equal(reloadedRealOrder.customerName, 'Real Existing Client');

  // Verify counts & stock level variety
  assert.equal(await Product.countDocuments(), 21); // 1 real + 20 sample
  assert.equal(await Order.countDocuments(), 16); // 1 real + 15 sample

  const sampleOrders = await Order.find({ orderNumber: /^ORD-2026-/ }).lean();
  assert.equal(sampleOrders.length, 15);

  const distinctCustomerEmails = new Set(sampleOrders.map((o) => o.customerEmail));
  assert.equal(distinctCustomerEmails.size, 10);

  const statusSet = new Set(sampleOrders.map((o) => o.status));
  for (const requiredStatus of Object.values(ORDER_STATUS)) {
    assert.equal(statusSet.has(requiredStatus), true, `Missing status ${requiredStatus}`);
  }

  const sampleProducts = await Product.find({ SKU: /^(ELC|HMA|OFC|ACC|GRC)-/ }).lean();
  assert.equal(sampleProducts.length, 20);
  assert.ok(sampleProducts.some((p) => p.quantity === 0), 'Expected out-of-stock products');
  assert.ok(
    sampleProducts.some((p) => p.quantity > 0 && p.quantity <= p.reorderLevel),
    'Expected low-stock products'
  );
  assert.ok(
    sampleProducts.some((p) => p.quantity > p.reorderLevel),
    'Expected healthy in-stock products'
  );

  // Verify dashboard summary aggregates cleanly with seeded records
  const dashboard = await getDashboardSummary({ period: 'daily' });
  assert.equal(dashboard.kpis.totalProducts, 21);
  assert.equal(dashboard.kpis.totalOrders, 16);
  assert.ok(dashboard.kpis.totalSales > 0);

  // Run 2: Running seed again must be a no-op with 0 duplicates
  const secondRun = await runSeed({
    argv: ['--confirm'],
    env: {
      NODE_ENV: 'production',
      MONGODB_URI: 'mongodb://placeholder-unused-because-manageConnection-false/smartstock',
      ALLOW_PRODUCTION_SEED: 'true',
    },
    manageConnection: false,
  });

  assert.equal(secondRun.skipped, true);
  assert.equal(secondRun.categories, 0);
  assert.equal(secondRun.suppliers, 0);
  assert.equal(secondRun.products, 0);
  assert.equal(secondRun.orders, 0);
  assert.equal(secondRun.movements, 0);
  assert.equal(await Product.countDocuments(), 21);
  assert.equal(await Order.countDocuments(), 16);
  assert.equal(await User.countDocuments({ role: USER_ROLES.ADMIN }), 1);
});
