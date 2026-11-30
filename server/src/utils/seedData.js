import bcrypt from 'bcryptjs';
import User, { USER_ROLES } from '../models/User.js';
import Category from '../models/Category.js';
import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import Order, { ORDER_STATUS } from '../models/Order.js';
import StockMovement, { MOVEMENT_TYPE } from '../models/StockMovement.js';

export const CATEGORY_IMAGES = {
  Electronics: '/src/assets/images/prod_electronics_headphones_1795686840643.jpg',
  'Home Appliances': '/src/assets/images/prod_home_appliance_1795686841995.jpg',
  'Office Supplies': '/src/assets/images/prod_office_supplies_1795686841336.jpg',
  Accessories: '/src/assets/images/prod_accessories_pack_1795686843527.jpg',
  Grocery: '/src/assets/images/prod_grocery_pantry_1795686843226.jpg',
};

export const SAMPLE_CATEGORIES = [
  {
    categoryName: 'Electronics',
    description: 'Consumer audio, computing hubs, monitors, and smart peripherals.',
    isActive: true,
  },
  {
    categoryName: 'Home Appliances',
    description: 'Kitchen espresso hardware, air purification, and climate appliances.',
    isActive: true,
  },
  {
    categoryName: 'Office Supplies',
    description: 'Mechanical keyboards, desk lighting, paper goods, and workspace tools.',
    isActive: true,
  },
  {
    categoryName: 'Accessories',
    description: 'Laptop stands, braided cables, protective sleeves, and travel packs.',
    isActive: true,
  },
  {
    categoryName: 'Grocery',
    description: 'Specialty coffee roasts, cold-pressed oils, organic teas, and pantry staples.',
    isActive: true,
  },
];

export const SAMPLE_SUPPLIERS = [
  {
    supplierName: 'Apex Acoustics & Silicon',
    email: 'supply@apexacoustics.com',
    phone: '+1 (415) 890-2410',
    address: '420 Townsend St, San Francisco, CA 94107',
    description: 'Primary distributor for audio hardware and USB-C hubs.',
    isActive: true,
  },
  {
    supplierName: 'Nordic Home Engineering',
    email: 'orders@nordichome.io',
    phone: '+1 (206) 512-8834',
    address: '1100 Dexter Ave N, Seattle, WA 98109',
    description: 'Certified importer of espresso machines and air purifiers.',
    isActive: true,
  },
  {
    supplierName: 'Kinetix Workspace Supply',
    email: 'wholesale@kinetixsupply.com',
    phone: '+1 (512) 644-9102',
    address: '805 Congress Ave, Austin, TX 78701',
    description: 'Commercial office hardware, ergonomic peripherals, and stationery.',
    isActive: true,
  },
  {
    supplierName: 'Vanguard Carry & Cables',
    email: 'b2b@vanguardcarry.com',
    phone: '+1 (312) 709-3345',
    address: '215 W Superior St, Chicago, IL 60654',
    description: 'Travel backpacks, aluminum stands, and power delivery cabling.',
    isActive: true,
  },
  {
    supplierName: 'Highland Artisanal Provisions',
    email: 'trade@highlandprovisions.com',
    phone: '+1 (503) 441-7720',
    address: '920 NW Flanders St, Portland, OR 97209',
    description: 'Specialty single-origin coffee, organic teas, and Mediterranean oils.',
    isActive: true,
  },
];

export const SAMPLE_PRODUCTS = [
  // Electronics (4)
  {
    name: 'Studio ANC Wireless Headphones',
    SKU: 'ELC-HD-101',
    description: 'Active noise-cancelling over-ear headphones with 40-hour battery life.',
    category: 'Electronics',
    supplier: 'Apex Acoustics & Silicon',
    price: 249.0,
    quantity: 42,
    reorderLevel: 12,
  },
  {
    name: 'ProLink 8-in-1 Aluminum USB-C Hub',
    SKU: 'ELC-HB-102',
    description: 'Dual 4K HDMI, 100W PD pass-through, and Gigabit Ethernet adapter.',
    category: 'Electronics',
    supplier: 'Apex Acoustics & Silicon',
    price: 68.5,
    quantity: 8, // Low stock
    reorderLevel: 15,
  },
  {
    name: 'UltraSharp 27" 4K IPS Monitor',
    SKU: 'ELC-MN-103',
    description: 'Factory-calibrated 4K display with USB-C 90W single-cable docking.',
    category: 'Electronics',
    supplier: 'Apex Acoustics & Silicon',
    price: 489.0,
    quantity: 0, // Out of stock
    reorderLevel: 6,
  },
  {
    name: 'QuadMic USB-C Conference Speakerphone',
    SKU: 'ELC-SP-104',
    description: '360-degree voice pickup with acoustic echo cancellation for meeting rooms.',
    category: 'Electronics',
    supplier: 'Apex Acoustics & Silicon',
    price: 139.0,
    quantity: 27,
    reorderLevel: 10,
  },

  // Home Appliances (4)
  {
    name: 'Barista Steel Espresso Machine',
    SKU: 'HMA-ES-201',
    description: '15-bar commercial portafilter espresso brewer with steam wand.',
    category: 'Home Appliances',
    supplier: 'Nordic Home Engineering',
    price: 549.0,
    quantity: 14,
    reorderLevel: 5,
  },
  {
    name: 'PureAir HEPA-13 Smart Purifier',
    SKU: 'HMA-AP-202',
    description: 'Real-time PM2.5 sensor with whisper-quiet nighttime mode.',
    category: 'Home Appliances',
    supplier: 'Nordic Home Engineering',
    price: 229.0,
    quantity: 4, // Low stock
    reorderLevel: 8,
  },
  {
    name: 'Precision Variable Temp Kettle',
    SKU: 'HMA-KT-203',
    description: 'Gooseneck stainless steel kettle with 1-degree digital PID control.',
    category: 'Home Appliances',
    supplier: 'Nordic Home Engineering',
    price: 115.0,
    quantity: 31,
    reorderLevel: 10,
  },
  {
    name: 'Countertop Convection Toaster Oven',
    SKU: 'HMA-OV-204',
    description: '6-slice quartz heating convection oven with air-fry basket.',
    category: 'Home Appliances',
    supplier: 'Nordic Home Engineering',
    price: 195.0,
    quantity: 0, // Out of stock
    reorderLevel: 6,
  },

  // Office Supplies (4)
  {
    name: 'Tactile Aluminum Mechanical Keyboard',
    SKU: 'OFC-KB-301',
    description: 'Hot-swappable 75% mechanical keyboard with walnut wrist rest.',
    category: 'Office Supplies',
    supplier: 'Kinetix Workspace Supply',
    price: 165.0,
    quantity: 35,
    reorderLevel: 10,
  },
  {
    name: 'Architect Cantilever LED Desk Lamp',
    SKU: 'OFC-LP-302',
    description: 'High-CRI glare-free aluminum task lamp with stepless dimming.',
    category: 'Office Supplies',
    supplier: 'Kinetix Workspace Supply',
    price: 89.0,
    quantity: 7, // Low stock
    reorderLevel: 10,
  },
  {
    name: 'Linen Hardcover Work Journal Set (3-Pack)',
    SKU: 'OFC-NB-303',
    description: '120gsm fountain-pen friendly dotted pages in archival cloth covers.',
    category: 'Office Supplies',
    supplier: 'Kinetix Workspace Supply',
    price: 38.0,
    quantity: 64,
    reorderLevel: 20,
  },
  {
    name: 'Ergonomic Vertical Wireless Mouse',
    SKU: 'OFC-MS-304',
    description: '57-degree wrist posture mouse with multi-device Bluetooth pairing.',
    category: 'Office Supplies',
    supplier: 'Kinetix Workspace Supply',
    price: 74.0,
    quantity: 19,
    reorderLevel: 8,
  },

  // Accessories (4)
  {
    name: 'Commuter 22L Woven Tech Backpack',
    SKU: 'ACC-BP-401',
    description: 'Weather-resistant recycled weave with suspended 16-inch laptop bay.',
    category: 'Accessories',
    supplier: 'Vanguard Carry & Cables',
    price: 128.0,
    quantity: 23,
    reorderLevel: 8,
  },
  {
    name: 'Anodized Aluminum Laptop Riser',
    SKU: 'ACC-LS-402',
    description: 'CNC-machined elevated stand with silicone thermal grip pads.',
    category: 'Accessories',
    supplier: 'Vanguard Carry & Cables',
    price: 54.0,
    quantity: 6, // Low stock
    reorderLevel: 12,
  },
  {
    name: 'Braided 240W USB-C Power Cable (2m)',
    SKU: 'ACC-CB-403',
    description: 'E-marker certified high-speed charging and data cable.',
    category: 'Accessories',
    supplier: 'Vanguard Carry & Cables',
    price: 24.0,
    quantity: 112,
    reorderLevel: 25,
  },
  {
    name: 'Magnetic Leather Desk Mat',
    SKU: 'ACC-DM-404',
    description: 'Full-grain desk blotter with integrated cable anchor bar.',
    category: 'Accessories',
    supplier: 'Vanguard Carry & Cables',
    price: 62.0,
    quantity: 0, // Out of stock
    reorderLevel: 10,
  },

  // Grocery (4)
  {
    name: 'Single-Origin Ethiopian Whole Bean Coffee (340g)',
    SKU: 'GRC-CF-501',
    description: 'Washed Yirgacheffe roast with jasmine and bergamot tasting notes.',
    category: 'Grocery',
    supplier: 'Highland Artisanal Provisions',
    price: 21.5,
    quantity: 58,
    reorderLevel: 18,
  },
  {
    name: 'Cold-Pressed Extra Virgin Olive Oil (500ml)',
    SKU: 'GRC-OL-502',
    description: 'First-harvest Greek Koroneiki olives bottled in UV-protected glass.',
    category: 'Grocery',
    supplier: 'Highland Artisanal Provisions',
    price: 28.0,
    quantity: 9, // Low stock
    reorderLevel: 15,
  },
  {
    name: 'Organic Japanese Sencha Green Tea Tin (250g)',
    SKU: 'GRC-GT-503',
    description: 'First-flush shaded green tea leaves in airtight brushed tin.',
    category: 'Grocery',
    supplier: 'Highland Artisanal Provisions',
    price: 32.0,
    quantity: 41,
    reorderLevel: 12,
  },
  {
    name: 'Raw Wildflower Comb Honey Jar (450g)',
    SKU: 'GRC-HN-504',
    description: 'Unfiltered Pacific Northwest blossom honey with natural comb.',
    category: 'Grocery',
    supplier: 'Highland Artisanal Provisions',
    price: 24.5,
    quantity: 30,
    reorderLevel: 10,
  },
];

export const SAMPLE_CUSTOMERS = [
  {
    key: 'horizon',
    customerName: 'Horizon Tech Partners',
    customerEmail: 'procurement@horizontech.io',
    customerPhone: '+1 (415) 301-8890',
    deliveryAddress: '500 Howard St, Suite 400, San Francisco, CA 94105',
  },
  {
    key: 'blueridge',
    customerName: 'BlueRidge Creative Studio',
    customerEmail: 'ops@blueridge.design',
    customerPhone: '+1 (206) 440-1299',
    deliveryAddress: '1420 Fifth Ave, Seattle, WA 98101',
  },
  {
    key: 'clarachen',
    customerName: 'Clara Chen Architecture',
    customerEmail: 'studio@clarachen.arch',
    customerPhone: '+1 (503) 778-2211',
    deliveryAddress: '712 NW Couch St, Portland, OR 97209',
  },
  {
    key: 'summit',
    customerName: 'Summit Logistics Group',
    customerEmail: 'orders@summitlogistics.com',
    customerPhone: '+1 (312) 990-4452',
    deliveryAddress: '330 N Wabash Ave, Chicago, IL 60611',
  },
  {
    key: 'mercer',
    customerName: 'Mercer Culinary Collective',
    customerEmail: 'pantry@mercercollective.com',
    customerPhone: '+1 (512) 550-7133',
    deliveryAddress: '401 W 2nd St, Austin, TX 78701',
  },
  {
    key: 'verve',
    customerName: 'Verve BioLabs',
    customerEmail: 'facilities@vervebiolabs.org',
    customerPhone: '+1 (617) 889-3020',
    deliveryAddress: '200 Binney St, Cambridge, MA 02142',
  },
  {
    key: 'atlas',
    customerName: 'Atlas Field Engineering',
    customerEmail: 'purchasing@atlasfield.co',
    customerPhone: '+1 (303) 612-8840',
    deliveryAddress: '1601 Wewatta St, Denver, CO 80202',
  },
  {
    key: 'northstar',
    customerName: 'Northstar Retail Co.',
    customerEmail: 'buyers@northstarretail.com',
    customerPhone: '+1 (612) 442-9081',
    deliveryAddress: '250 Marquette Ave, Minneapolis, MN 55401',
  },
  {
    key: 'oakwood',
    customerName: 'Oakwood Hospitality',
    customerEmail: 'supply@oakwoodhotels.com',
    customerPhone: '+1 (404) 892-1174',
    deliveryAddress: '191 Peachtree St NE, Atlanta, GA 30303',
  },
  {
    key: 'redwood',
    customerName: 'Redwood Event Solutions',
    customerEmail: 'accounts@redwoodevents.com',
    customerPhone: '+1 (415) 774-5521',
    deliveryAddress: '888 Brannan St, San Francisco, CA 94103',
  },
];

const customerByKey = Object.fromEntries(SAMPLE_CUSTOMERS.map((c) => [c.key, c]));

export const SAMPLE_ORDERS = [
  {
    orderNumber: 'ORD-2026-1001',
    customerKey: 'horizon',
    status: ORDER_STATUS.COMPLETED,
    daysAgo: 14,
    items: [
      { sku: 'ELC-HD-101', qty: 4 },
      { sku: 'OFC-KB-301', qty: 3 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1002',
    customerKey: 'blueridge',
    status: ORDER_STATUS.COMPLETED,
    daysAgo: 12,
    items: [
      { sku: 'HMA-ES-201', qty: 2 },
      { sku: 'GRC-CF-501', qty: 8 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1003',
    customerKey: 'clarachen',
    status: ORDER_STATUS.COMPLETED,
    daysAgo: 10,
    items: [
      { sku: 'OFC-LP-302', qty: 5 },
      { sku: 'OFC-NB-303', qty: 10 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1004',
    customerKey: 'summit',
    status: ORDER_STATUS.COMPLETED,
    daysAgo: 8,
    items: [
      { sku: 'ACC-BP-401', qty: 6 },
      { sku: 'ACC-CB-403', qty: 15 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1005',
    customerKey: 'mercer',
    status: ORDER_STATUS.COMPLETED,
    daysAgo: 6,
    items: [
      { sku: 'HMA-KT-203', qty: 4 },
      { sku: 'GRC-OL-502', qty: 6 },
      { sku: 'GRC-GT-503', qty: 5 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1006',
    customerKey: 'verve',
    status: ORDER_STATUS.PROCESSING,
    daysAgo: 5,
    items: [
      { sku: 'HMA-AP-202', qty: 2 },
      { sku: 'ELC-SP-104', qty: 3 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1007',
    customerKey: 'atlas',
    status: ORDER_STATUS.CONFIRMED,
    daysAgo: 4,
    items: [
      { sku: 'ELC-HB-102', qty: 4 },
      { sku: 'ACC-LS-402', qty: 4 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1008',
    customerKey: 'northstar',
    status: ORDER_STATUS.CREATED,
    daysAgo: 3,
    items: [
      { sku: 'ELC-HD-101', qty: 3 },
      { sku: 'OFC-MS-304', qty: 5 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1009',
    customerKey: 'oakwood',
    status: ORDER_STATUS.CREATED,
    daysAgo: 2,
    items: [
      { sku: 'GRC-CF-501', qty: 10 },
      { sku: 'GRC-HN-504', qty: 6 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1010',
    customerKey: 'redwood',
    status: ORDER_STATUS.CANCELLED,
    daysAgo: 5,
    cancelledAfterConfirm: false,
    items: [{ sku: 'OFC-KB-301', qty: 2 }],
  },
  {
    orderNumber: 'ORD-2026-1011',
    customerKey: 'horizon',
    status: ORDER_STATUS.CONFIRMED,
    daysAgo: 2,
    items: [
      { sku: 'ELC-SP-104', qty: 4 },
      { sku: 'ACC-CB-403', qty: 10 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1012',
    customerKey: 'blueridge',
    status: ORDER_STATUS.PROCESSING,
    daysAgo: 2,
    items: [
      { sku: 'OFC-NB-303', qty: 8 },
      { sku: 'OFC-MS-304', qty: 4 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1013',
    customerKey: 'summit',
    status: ORDER_STATUS.COMPLETED,
    daysAgo: 3,
    items: [
      { sku: 'ACC-BP-401', qty: 4 },
      { sku: 'ELC-HD-101', qty: 2 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1014',
    customerKey: 'verve',
    status: ORDER_STATUS.CANCELLED,
    daysAgo: 1,
    cancelledAfterConfirm: true,
    items: [
      { sku: 'HMA-KT-203', qty: 2 },
      { sku: 'GRC-GT-503', qty: 3 },
    ],
  },
  {
    orderNumber: 'ORD-2026-1015',
    customerKey: 'northstar',
    status: ORDER_STATUS.PROCESSING,
    daysAgo: 1,
    items: [
      { sku: 'GRC-HN-504', qty: 5 },
      { sku: 'GRC-CF-501', qty: 6 },
    ],
  },
];

export async function seedSampleCatalogAndOrders({
  adminUser,
  teamPassword,
  createTeamUsers = Boolean(teamPassword),
} = {}) {
  if (!adminUser) {
    throw new Error('An existing Admin user is required to attribute seeded records.');
  }

  let invManager = await User.findOne({ role: USER_ROLES.INVENTORY_MANAGER });
  let salesEmp = await User.findOne({ role: USER_ROLES.SALES_EMPLOYEE });

  if (createTeamUsers && teamPassword) {
    let viewer = await User.findOne({ role: USER_ROLES.VIEWER });
    const teamHash = await bcrypt.hash(String(teamPassword), 12);
    if (!invManager) {
      invManager = await User.create({
        name: 'Elena Rostova',
        email: 'inventory@smartinventory.io',
        passwordHash: teamHash,
        role: USER_ROLES.INVENTORY_MANAGER,
        isActive: true,
      });
    }
    if (!salesEmp) {
      salesEmp = await User.create({
        name: 'Marcus Vance',
        email: 'sales@smartinventory.io',
        passwordHash: teamHash,
        role: USER_ROLES.SALES_EMPLOYEE,
        isActive: true,
      });
    }
    if (!viewer) {
      viewer = await User.create({
        name: 'Priya Nair',
        email: 'viewer@smartinventory.io',
        passwordHash: teamHash,
        role: USER_ROLES.VIEWER,
        isActive: true,
      });
    }
  }

  const actorInv = invManager || adminUser;
  const actorSales = salesEmp || adminUser;

  // 1. Idempotent Categories (preserve any existing real or sample categories)
  const existingCategories = await Category.find({
    categoryName: { $in: SAMPLE_CATEGORIES.map((c) => c.categoryName) },
  });
  const catMap = Object.fromEntries(existingCategories.map((c) => [c.categoryName, c._id]));
  const missingCategories = SAMPLE_CATEGORIES.filter((c) => !catMap[c.categoryName]);
  let categoriesInserted = 0;
  if (missingCategories.length > 0) {
    const inserted = await Category.insertMany(missingCategories);
    categoriesInserted = inserted.length;
    for (const c of inserted) {
      catMap[c.categoryName] = c._id;
    }
  }

  // 2. Idempotent Suppliers (preserve any existing real or sample suppliers)
  const existingSuppliers = await Supplier.find({
    supplierName: { $in: SAMPLE_SUPPLIERS.map((s) => s.supplierName) },
  });
  const supMap = Object.fromEntries(existingSuppliers.map((s) => [s.supplierName, s._id]));
  const missingSuppliers = SAMPLE_SUPPLIERS.filter((s) => !supMap[s.supplierName]);
  let suppliersInserted = 0;
  if (missingSuppliers.length > 0) {
    const inserted = await Supplier.insertMany(missingSuppliers);
    suppliersInserted = inserted.length;
    for (const s of inserted) {
      supMap[s.supplierName] = s._id;
    }
  }

  // 3. Idempotent Products (lookup by unique SKU, never overwrite existing products)
  const existingProducts = await Product.find({
    SKU: { $in: SAMPLE_PRODUCTS.map((p) => p.SKU) },
  });
  const prodBySku = Object.fromEntries(existingProducts.map((p) => [p.SKU, p]));
  const newlyCreatedSkus = new Set();
  const missingProducts = SAMPLE_PRODUCTS.filter((p) => !prodBySku[p.SKU]);

  let productsInserted = 0;
  if (missingProducts.length > 0) {
    const inserted = await Product.insertMany(
      missingProducts.map((p) => ({
        name: p.name,
        SKU: p.SKU,
        description: p.description,
        image: CATEGORY_IMAGES[p.category],
        categoryId: catMap[p.category],
        supplierId: supMap[p.supplier],
        price: p.price,
        quantity: p.quantity,
        reorderLevel: p.reorderLevel,
        isActive: true,
      }))
    );
    productsInserted = inserted.length;
    for (const prod of inserted) {
      prodBySku[prod.SKU] = prod;
      newlyCreatedSkus.add(prod.SKU);
    }
  }

  // 4. Idempotent Orders (lookup by unique orderNumber, never overwrite existing orders)
  const existingOrders = await Order.find({
    orderNumber: { $in: SAMPLE_ORDERS.map((o) => o.orderNumber) },
  }).select('orderNumber');
  const existingOrderNumbers = new Set(existingOrders.map((o) => o.orderNumber));
  const missingOrders = SAMPLE_ORDERS.filter((o) => !existingOrderNumbers.has(o.orderNumber));

  // Track total net deductions per newly created SKU so StockMovement balances reconcile cleanly
  const deductedTotalsBySku = new Map();
  for (const spec of missingOrders) {
    const isDeducted = [
      ORDER_STATUS.CONFIRMED,
      ORDER_STATUS.PROCESSING,
      ORDER_STATUS.COMPLETED,
    ].includes(spec.status);
    if (isDeducted) {
      for (const item of spec.items) {
        if (newlyCreatedSkus.has(item.sku)) {
          deductedTotalsBySku.set(item.sku, (deductedTotalsBySku.get(item.sku) || 0) + item.qty);
        }
      }
    }
  }

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const movements = [];
  const runningBalanceBySku = new Map();

  // Initial stock receipt movements for newly inserted sample products
  const existingMovementRefs = new Set(
    (
      await StockMovement.find({
        referenceId: {
          $in: [
            ...SAMPLE_PRODUCTS.map((_, idx) => `PO-2026-${String(1001 + idx)}`),
            ...SAMPLE_ORDERS.map((o) => o.orderNumber),
          ],
        },
      }).select('referenceId')
    ).map((m) => m.referenceId)
  );

  SAMPLE_PRODUCTS.forEach((seedSpec, idx) => {
    const prod = prodBySku[seedSpec.SKU];
    if (!prod || !newlyCreatedSkus.has(seedSpec.SKU)) {
      return;
    }
    const netDeducted = deductedTotalsBySku.get(seedSpec.SKU) || 0;
    const initialIntakeQty = prod.quantity + netDeducted;
    const poRef = `PO-2026-${String(1001 + idx)}`;
    runningBalanceBySku.set(seedSpec.SKU, initialIntakeQty);

    if (initialIntakeQty > 0 && !existingMovementRefs.has(poRef)) {
      movements.push({
        productId: prod._id,
        movementType: MOVEMENT_TYPE.RECEIPT,
        quantity: initialIntakeQty,
        previousQuantity: 0,
        newQuantity: initialIntakeQty,
        referenceId: poRef,
        reason: 'Initial warehouse inventory stock intake',
        updatedBy: actorInv._id,
        createdAt: new Date(now - (20 - (idx % 6)) * dayMs),
      });
    }
  });

  // Sort missing orders oldest -> newest so sequential stock movements follow chronological order
  const chronologicalMissingOrders = [...missingOrders].sort((a, b) => b.daysAgo - a.daysAgo);
  const orderDocs = [];

  for (const spec of chronologicalMissingOrders) {
    const customer = customerByKey[spec.customerKey];
    const items = spec.items.map(({ sku, qty }) => {
      const prod = prodBySku[sku];
      const lineTotal = Number((prod.price * qty).toFixed(2));
      return {
        productId: prod._id,
        productNameSnapshot: prod.name,
        SKUSnapshot: prod.SKU,
        unitPrice: prod.price,
        quantity: qty,
        lineTotal,
      };
    });

    const totalAmount = Number(items.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2));
    const createdAt = new Date(now - spec.daysAgo * dayMs);
    const activeAllocation = [
      ORDER_STATUS.CONFIRMED,
      ORDER_STATUS.PROCESSING,
      ORDER_STATUS.COMPLETED,
    ].includes(spec.status);
    const cancelledAfterConfirm = spec.status === ORDER_STATUS.CANCELLED && Boolean(spec.cancelledAfterConfirm);
    const stockDeducted = activeAllocation || cancelledAfterConfirm;
    const stockRestored = cancelledAfterConfirm;

    const statusHistory = [
      {
        previousStatus: null,
        newStatus: ORDER_STATUS.CREATED,
        updatedBy: actorSales._id,
        reason: 'Customer order submitted',
        timestamp: createdAt,
      },
    ];

    if (spec.status === ORDER_STATUS.CANCELLED && !cancelledAfterConfirm) {
      statusHistory.push({
        previousStatus: ORDER_STATUS.CREATED,
        newStatus: ORDER_STATUS.CANCELLED,
        updatedBy: actorSales._id,
        reason: 'Customer requested cancellation prior to fulfillment',
        timestamp: new Date(createdAt.getTime() + 3600000),
      });
    } else if (stockDeducted) {
      const confirmedAt = new Date(createdAt.getTime() + 1800000);
      statusHistory.push({
        previousStatus: ORDER_STATUS.CREATED,
        newStatus: ORDER_STATUS.CONFIRMED,
        updatedBy: actorSales._id,
        reason: 'Stock verified and allocated',
        timestamp: confirmedAt,
      });

      if (cancelledAfterConfirm) {
        statusHistory.push({
          previousStatus: ORDER_STATUS.CONFIRMED,
          newStatus: ORDER_STATUS.CANCELLED,
          updatedBy: actorSales._id,
          reason: 'Order cancelled and allocated stock restored to inventory',
          timestamp: new Date(createdAt.getTime() + 5400000),
        });
      } else {
        if (spec.status === ORDER_STATUS.PROCESSING || spec.status === ORDER_STATUS.COMPLETED) {
          statusHistory.push({
            previousStatus: ORDER_STATUS.CONFIRMED,
            newStatus: ORDER_STATUS.PROCESSING,
            updatedBy: actorInv._id,
            reason: 'Order picked and packed in warehouse',
            timestamp: new Date(createdAt.getTime() + 7200000),
          });
        }
        if (spec.status === ORDER_STATUS.COMPLETED) {
          statusHistory.push({
            previousStatus: ORDER_STATUS.PROCESSING,
            newStatus: ORDER_STATUS.COMPLETED,
            updatedBy: actorInv._id,
            reason: 'Delivered and signed by customer',
            timestamp: new Date(createdAt.getTime() + 14400000),
          });
        }
      }
    }

    orderDocs.push({
      orderNumber: spec.orderNumber,
      customerName: customer.customerName,
      customerEmail: customer.customerEmail,
      customerPhone: customer.customerPhone,
      deliveryAddress: customer.deliveryAddress,
      items,
      totalAmount,
      status: spec.status,
      createdBy: actorSales._id,
      statusHistory,
      stockDeducted,
      stockRestored,
      createdAt,
      updatedAt: statusHistory[statusHistory.length - 1].timestamp,
    });

    if (stockDeducted && !existingMovementRefs.has(spec.orderNumber)) {
      for (const item of items) {
        const prod = prodBySku[item.SKUSnapshot];
        if (!newlyCreatedSkus.has(item.SKUSnapshot)) {
          continue;
        }
        const prevQty = runningBalanceBySku.get(item.SKUSnapshot) ?? prod.quantity;
        const afterDeductQty = Math.max(0, prevQty - item.quantity);
        runningBalanceBySku.set(item.SKUSnapshot, afterDeductQty);

        movements.push({
          productId: prod._id,
          movementType: MOVEMENT_TYPE.ORDER_DEDUCTION,
          quantity: item.quantity,
          previousQuantity: prevQty,
          newQuantity: afterDeductQty,
          referenceId: spec.orderNumber,
          reason: `Stock allocated for order ${spec.orderNumber}`,
          updatedBy: actorSales._id,
          createdAt: new Date(createdAt.getTime() + 1800000),
        });

        if (cancelledAfterConfirm) {
          const restoredQty = afterDeductQty + item.quantity;
          runningBalanceBySku.set(item.SKUSnapshot, restoredQty);
          movements.push({
            productId: prod._id,
            movementType: MOVEMENT_TYPE.ORDER_RESTORATION,
            quantity: item.quantity,
            previousQuantity: afterDeductQty,
            newQuantity: restoredQty,
            referenceId: spec.orderNumber,
            reason: `Stock restored on cancellation of order ${spec.orderNumber}`,
            updatedBy: actorSales._id,
            createdAt: new Date(createdAt.getTime() + 5400000),
          });
        }
      }
    }
  }

  let ordersInserted = 0;
  if (orderDocs.length > 0) {
    const insertedOrders = await Order.insertMany(orderDocs);
    ordersInserted = insertedOrders.length;
  }

  let movementsInserted = 0;
  if (movements.length > 0) {
    const insertedMovements = await StockMovement.insertMany(movements);
    movementsInserted = insertedMovements.length;
  }

  const skipped =
    categoriesInserted === 0 &&
    suppliersInserted === 0 &&
    productsInserted === 0 &&
    ordersInserted === 0 &&
    movementsInserted === 0;

  return {
    skipped,
    categories: categoriesInserted,
    suppliers: suppliersInserted,
    products: productsInserted,
    customersRepresented: SAMPLE_CUSTOMERS.length,
    orders: ordersInserted,
    movements: movementsInserted,
  };
}
