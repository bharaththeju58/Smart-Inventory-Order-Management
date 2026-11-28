import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { createApiApp } from '../app.js';
import User, { USER_ROLES } from '../models/User.js';
import Category from '../models/Category.js';
import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import Order, { ORDER_STATUS } from '../models/Order.js';
import StockMovement, { MOVEMENT_TYPE } from '../models/StockMovement.js';

process.env.NODE_ENV = 'test';

let server;
let baseUrl;
let adminToken;
let invToken;
let salesToken;
let viewerToken;
let categoryId;
let supplierId;

async function apiRequest(path, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  await connectDB();
  const app = createApiApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;

  // Clean collections
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Supplier.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    StockMovement.deleteMany({}),
  ]);

  // Setup initial admin via /api/auth/setup
  const setupRes = await apiRequest('/api/auth/setup', {
    method: 'POST',
    body: {
      name: 'Test Admin',
      email: 'admin@test.local',
      password: 'TestPassword123!',
      seedSampleData: false,
    },
  });
  assert.equal(setupRes.status, 201);
  adminToken = setupRes.data.data.token;

  // Create remaining 3 role users via admin API
  const roles = [
    { name: 'Inv Manager', email: 'inv@test.local', role: USER_ROLES.INVENTORY_MANAGER },
    { name: 'Sales Rep', email: 'sales@test.local', role: USER_ROLES.SALES_EMPLOYEE },
    { name: 'Read Viewer', email: 'viewer@test.local', role: USER_ROLES.VIEWER },
  ];

  for (const r of roles) {
    const createRes = await apiRequest('/api/users', {
      method: 'POST',
      token: adminToken,
      body: { ...r, password: 'TestPassword123!' },
    });
    assert.equal(createRes.status, 201);
  }

  invToken = (
    await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'inv@test.local', password: 'TestPassword123!' },
    })
  ).data.data.token;

  salesToken = (
    await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'sales@test.local', password: 'TestPassword123!' },
    })
  ).data.data.token;

  viewerToken = (
    await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: 'viewer@test.local', password: 'TestPassword123!' },
    })
  ).data.data.token;

  const catRes = await apiRequest('/api/categories', {
    method: 'POST',
    token: invToken,
    body: { categoryName: 'Electronics', description: 'Devices' },
  });
  assert.equal(catRes.status, 201);
  categoryId = catRes.data.data._id;

  const supRes = await apiRequest('/api/suppliers', {
    method: 'POST',
    token: invToken,
    body: {
      supplierName: 'Acme Distribution',
      email: 'acme@test.local',
      phone: '+1 555 222 3333',
      address: '100 Market St',
    },
  });
  assert.equal(supRes.status, 201);
  supplierId = supRes.data.data._id;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
});

test('Authentication: password hashing, JWT login, and setup lock', async () => {
  const userDoc = await User.findOne({ email: 'admin@test.local' }).select('+passwordHash');
  assert.ok(userDoc.passwordHash);
  assert.notEqual(userDoc.passwordHash, 'TestPassword123!');
  assert.equal(await bcrypt.compare('TestPassword123!', userDoc.passwordHash), true);

  const meRes = await apiRequest('/api/auth/me', { token: adminToken });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.data.user.passwordHash, undefined);

  const badLogin = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@test.local', password: 'WrongPassword!' },
  });
  assert.equal(badLogin.status, 401);

  const lockedSetup = await apiRequest('/api/auth/setup', {
    method: 'POST',
    body: { name: 'Hacker', email: 'h@test.local', password: 'Password123!' },
  });
  assert.equal(lockedSetup.status, 403);
});

test('Product creation and duplicate SKU prevention', async () => {
  const p1 = await apiRequest('/api/products', {
    method: 'POST',
    token: invToken,
    body: {
      name: 'Wireless Headset',
      SKU: 'SKU-UNIQ-01',
      description: 'Test headset',
      categoryId,
      supplierId,
      price: 100,
      quantity: 10,
      reorderLevel: 4,
    },
  });
  assert.equal(p1.status, 201);
  assert.equal(p1.data.data.SKU, 'SKU-UNIQ-01');

  const dup = await apiRequest('/api/products', {
    method: 'POST',
    token: invToken,
    body: {
      name: 'Duplicate SKU Headset',
      SKU: 'sku-uniq-01',
      categoryId,
      supplierId,
      price: 120,
      quantity: 5,
      reorderLevel: 2,
    },
  });
  assert.equal(dup.status, 409);
  assert.match(dup.data.message, /SKU already exists/i);
});

test('TEST CASE 6: Viewer and Sales Employee receive HTTP 403 when attempting to adjust stock', async () => {
  const prod = await Product.findOne({ SKU: 'SKU-UNIQ-01' });

  const viewerRes = await apiRequest('/api/inventory/adjust', {
    method: 'POST',
    token: viewerToken,
    body: {
      productId: String(prod._id),
      adjustmentType: 'INCREASE',
      quantity: 5,
      reason: 'Unauthorized viewer attempt',
    },
  });
  assert.equal(viewerRes.status, 403);

  const salesRes = await apiRequest('/api/inventory/adjust', {
    method: 'POST',
    token: salesToken,
    body: {
      productId: String(prod._id),
      adjustmentType: 'DECREASE',
      quantity: 1,
      reason: 'Unauthorized sales attempt',
    },
  });
  assert.equal(salesRes.status, 403);
});

test('Stock receipt, adjustment, negative stock prevention, and audit movements', async () => {
  const prodRes = await apiRequest('/api/products', {
    method: 'POST',
    token: invToken,
    body: {
      name: 'USB-C Dock',
      SKU: 'SKU-DOCK-02',
      categoryId,
      supplierId,
      price: 50,
      quantity: 5,
      reorderLevel: 5,
    },
  });
  assert.equal(prodRes.status, 201);
  const pid = prodRes.data.data._id;

  const recRes = await apiRequest('/api/inventory/receive', {
    method: 'POST',
    token: invToken,
    body: { productId: pid, quantity: 5, reason: 'Restock shipment', referenceId: 'PO-900' },
  });
  assert.equal(recRes.status, 200);
  assert.equal(recRes.data.data.product.quantity, 10);

  const negRes = await apiRequest('/api/inventory/adjust', {
    method: 'POST',
    token: invToken,
    body: {
      productId: pid,
      adjustmentType: 'DECREASE',
      quantity: 15,
      reason: 'Attempt excessive decrease',
    },
  });
  assert.equal(negRes.status, 409);

  const movRes = await apiRequest(`/api/inventory/movements?productId=${pid}`, {
    token: invToken,
  });
  assert.equal(movRes.status, 200);
  assert.ok(movRes.data.data.length >= 2);
});

test('TEST CASE 1 & Server-side price snapshot & Idempotency: Available=10, Request=4 -> Stock=6', async () => {
  const prodRes = await apiRequest('/api/products', {
    method: 'POST',
    token: invToken,
    body: {
      name: 'Mechanical Keyboard TC1',
      SKU: 'SKU-TC1-10',
      categoryId,
      supplierId,
      price: 150,
      quantity: 10,
      reorderLevel: 3,
    },
  });
  const pid = prodRes.data.data._id;

  // Tampered client price should be ignored; server uses $150
  const idempKey = 'idem-order-tc1-001';
  const orderPayload = {
    customerName: 'Alice Buyer',
    customerEmail: 'alice@buyer.com',
    customerPhone: '+1 555 111 2222',
    deliveryAddress: '10 Pine St, Seattle',
    idempotencyKey: idempKey,
    items: [{ productId: pid, quantity: 4, unitPrice: 1, totalAmount: 4 }],
  };

  const create1 = await apiRequest('/api/orders', {
    method: 'POST',
    token: salesToken,
    body: orderPayload,
  });
  assert.equal(create1.status, 201);
  assert.equal(create1.data.data.totalAmount, 600);
  assert.equal(create1.data.data.items[0].unitPrice, 150);
  assert.equal(create1.data.data.stockDeducted, false);

  // Duplicate submission returns same order
  const createDup = await apiRequest('/api/orders', {
    method: 'POST',
    token: salesToken,
    body: orderPayload,
  });
  assert.equal(createDup.status, 200);
  assert.equal(createDup.data.data._id, create1.data.data._id);

  // Confirm order -> stock becomes 6
  const confirmRes = await apiRequest(`/api/orders/${create1.data.data._id}/confirm`, {
    method: 'POST',
    token: salesToken,
  });
  assert.equal(confirmRes.status, 200);
  assert.equal(confirmRes.data.data.status, ORDER_STATUS.CONFIRMED);
  assert.equal(confirmRes.data.data.stockDeducted, true);

  const updatedProd = await Product.findById(pid);
  assert.equal(updatedProd.quantity, 6);

  // Price snapshot preservation: change product price to 200, order remains 600
  await apiRequest(`/api/products/${pid}`, {
    method: 'PUT',
    token: invToken,
    body: { price: 200 },
  });
  const historicalOrder = await Order.findById(create1.data.data._id);
  assert.equal(historicalOrder.totalAmount, 600);
  assert.equal(historicalOrder.items[0].unitPrice, 150);
});

test('TEST CASE 2: Available=3, Request=5 -> Confirmation rejected and stock remains 3', async () => {
  const prodRes = await apiRequest('/api/products', {
    method: 'POST',
    token: invToken,
    body: {
      name: 'Studio Monitor TC2',
      SKU: 'SKU-TC2-03',
      categoryId,
      supplierId,
      price: 300,
      quantity: 3,
      reorderLevel: 5,
    },
  });
  const pid = prodRes.data.data._id;

  const orderRes = await apiRequest('/api/orders', {
    method: 'POST',
    token: salesToken,
    body: {
      customerName: 'Bob Customer',
      customerEmail: 'bob@customer.com',
      customerPhone: '+1 555 222 3333',
      deliveryAddress: '20 Oak St',
      items: [{ productId: pid, quantity: 5 }],
    },
  });
  assert.equal(orderRes.status, 201);

  const confirmRes = await apiRequest(`/api/orders/${orderRes.data.data._id}/confirm`, {
    method: 'POST',
    token: salesToken,
  });
  assert.equal(confirmRes.status, 409);
  assert.match(confirmRes.data.message, /Insufficient stock/i);

  const prod = await Product.findById(pid);
  assert.equal(prod.quantity, 3);
});

test('TEST CASE 3: Concurrent order protection: Available=5, two users simultaneously request 4 -> only 1 succeeds', async () => {
  const prodRes = await apiRequest('/api/products', {
    method: 'POST',
    token: invToken,
    body: {
      name: 'Espresso Brewer TC3',
      SKU: 'SKU-TC3-05',
      categoryId,
      supplierId,
      price: 500,
      quantity: 5,
      reorderLevel: 2,
    },
  });
  const pid = prodRes.data.data._id;

  const [orderA, orderB] = await Promise.all([
    apiRequest('/api/orders', {
      method: 'POST',
      token: salesToken,
      body: {
        customerName: 'Concurrent User A',
        customerEmail: 'a@concurrent.com',
        customerPhone: '+1 555 000 1111',
        deliveryAddress: '1 Alpha Way',
        items: [{ productId: pid, quantity: 4 }],
      },
    }),
    apiRequest('/api/orders', {
      method: 'POST',
      token: adminToken,
      body: {
        customerName: 'Concurrent User B',
        customerEmail: 'b@concurrent.com',
        customerPhone: '+1 555 000 2222',
        deliveryAddress: '2 Beta Way',
        items: [{ productId: pid, quantity: 4 }],
      },
    }),
  ]);

  const [confirmA, confirmB] = await Promise.all([
    apiRequest(`/api/orders/${orderA.data.data._id}/confirm`, {
      method: 'POST',
      token: salesToken,
    }),
    apiRequest(`/api/orders/${orderB.data.data._id}/confirm`, {
      method: 'POST',
      token: adminToken,
    }),
  ]);

  const statuses = [confirmA.status, confirmB.status].sort();
  assert.deepEqual(statuses, [200, 409]);

  const prod = await Product.findById(pid);
  assert.equal(prod.quantity, 1);
  assert.ok(prod.quantity >= 0);
});

test('TEST CASE 4 & 5: Cancel confirmed order restores stock once; cancelling twice does not double-restore', async () => {
  const prodRes = await apiRequest('/api/products', {
    method: 'POST',
    token: invToken,
    body: {
      name: 'Travel Pack TC4',
      SKU: 'SKU-TC4-10',
      categoryId,
      supplierId,
      price: 80,
      quantity: 10,
      reorderLevel: 3,
    },
  });
  const pid = prodRes.data.data._id;

  const orderRes = await apiRequest('/api/orders', {
    method: 'POST',
    token: salesToken,
    body: {
      customerName: 'Carol Cancel',
      customerEmail: 'carol@test.com',
      customerPhone: '+1 555 444 5555',
      deliveryAddress: '50 Cedar Rd',
      items: [{ productId: pid, quantity: 3 }],
    },
  });
  const oid = orderRes.data.data._id;

  const conf = await apiRequest(`/api/orders/${oid}/confirm`, {
    method: 'POST',
    token: salesToken,
  });
  assert.equal(conf.status, 200);
  assert.equal((await Product.findById(pid)).quantity, 7);

  // First cancel restores stock to 10
  const cancel1 = await apiRequest(`/api/orders/${oid}/cancel`, {
    method: 'POST',
    token: salesToken,
    body: { reason: 'Customer changed mind' },
  });
  assert.equal(cancel1.status, 200);
  assert.equal(cancel1.data.data.status, ORDER_STATUS.CANCELLED);
  assert.equal(cancel1.data.data.stockRestored, true);
  assert.equal((await Product.findById(pid)).quantity, 10);

  // Second cancel rejected and stock stays 10
  const cancel2 = await apiRequest(`/api/orders/${oid}/cancel`, {
    method: 'POST',
    token: salesToken,
  });
  assert.equal(cancel2.status, 409);
  assert.match(cancel2.data.message, /already been cancelled/i);
  assert.equal((await Product.findById(pid)).quantity, 10);

  // Verify both deduction and restoration movements exist
  const movements = await StockMovement.find({ productId: pid });
  const types = movements.map((m) => m.movementType);
  assert.ok(types.includes(MOVEMENT_TYPE.ORDER_DEDUCTION));
  assert.ok(types.includes(MOVEMENT_TYPE.ORDER_RESTORATION));
});

test('Reports & Low-stock calculations reconcile with database state', async () => {
  // Complete the TC1 order so sales report includes it ($600)
  const tc1Order = await Order.findOne({ customerEmail: 'alice@buyer.com' });
  const proc = await apiRequest(`/api/orders/${tc1Order._id}/status`, {
    method: 'PATCH',
    token: invToken,
    body: { status: 'PROCESSING' },
  });
  assert.equal(proc.status, 200);

  const comp = await apiRequest(`/api/orders/${tc1Order._id}/status`, {
    method: 'PATCH',
    token: invToken,
    body: { status: 'COMPLETED' },
  });
  assert.equal(comp.status, 200);

  const [dashRes, salesRes, lowStockRes] = await Promise.all([
    apiRequest('/api/reports/dashboard', { token: adminToken }),
    apiRequest('/api/reports/sales', { token: adminToken }),
    apiRequest('/api/inventory/low-stock', { token: adminToken }),
  ]);

  assert.equal(dashRes.status, 200);
  assert.equal(salesRes.status, 200);
  assert.equal(lowStockRes.status, 200);

  // TC1 order was $600 and is the only COMPLETED order in this isolated test DB
  assert.equal(dashRes.data.data.kpis.totalSales, 600);
  assert.equal(salesRes.data.data.summary.totalSales, 600);
  assert.equal(salesRes.data.data.summary.completedOrders, 1);

  // Low-stock count on dashboard must match actual query count
  assert.equal(
    dashRes.data.data.kpis.lowStockProducts,
    lowStockRes.data.pagination.total
  );
});
