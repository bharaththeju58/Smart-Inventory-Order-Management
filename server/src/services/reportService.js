import Order, { ORDER_STATUS } from '../models/Order.js';
import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';
import Category from '../models/Category.js';
import { computeStockStatus } from './productService.js';

function buildDateFilter(startDate, endDate, defaultDays = 30) {
  const filter = {};
  if (startDate || endDate) {
    if (startDate) {
      const s = new Date(startDate);
      if (!Number.isNaN(s.getTime())) filter.$gte = s;
    }
    if (endDate) {
      const e = new Date(endDate);
      if (!Number.isNaN(e.getTime())) {
        e.setHours(23, 59, 59, 999);
        filter.$lte = e;
      }
    }
  } else if (defaultDays) {
    const start = new Date();
    start.setDate(start.getDate() - defaultDays);
    start.setHours(0, 0, 0, 0);
    filter.$gte = start;
  }
  return Object.keys(filter).length > 0 ? filter : null;
}

/**
 * Sales are consistently calculated using COMPLETED orders (`status === 'COMPLETED'`).
 */
export async function getDashboardSummary(query = {}) {
  const period = query.period || 'daily'; // daily | weekly | monthly
  const daysBack = Number(query.days) || (period === 'monthly' ? 180 : period === 'weekly' ? 60 : 14);
  const rangeStart = new Date();
  rangeStart.setDate(rangeStart.getDate() - daysBack);
  rangeStart.setHours(0, 0, 0, 0);

  const dateFormat =
    period === 'monthly' ? '%Y-%m' : period === 'weekly' ? '%Y-W%V' : '%Y-%m-%d';

  const [
    totalProducts,
    totalOrders,
    pendingOrders,
    inventoryStats,
    salesSummary,
    salesSeries,
    orderStatusBreakdown,
    topProducts,
    recentOrders,
    recentMovements,
    recentProducts,
  ] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    Order.countDocuments(),
    Order.countDocuments({ status: ORDER_STATUS.CREATED }),
    Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalUnits: { $sum: '$quantity' },
          inStock: {
            $sum: { $cond: [{ $gt: ['$quantity', '$reorderLevel'] }, 1, 0] },
          },
          lowStockOnly: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$reorderLevel'] }] },
                1,
                0,
              ],
            },
          },
          outOfStock: {
            $sum: { $cond: [{ $lte: ['$quantity', 0] }, 1, 0] },
          },
          lowStockTotal: {
            $sum: { $cond: [{ $lte: ['$quantity', '$reorderLevel'] }, 1, 0] },
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: { status: ORDER_STATUS.COMPLETED } },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$totalAmount' },
          completedOrders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          status: ORDER_STATUS.COMPLETED,
          createdAt: { $gte: rangeStart },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          sales: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
    ]),
    Order.aggregate([
      { $match: { status: ORDER_STATUS.COMPLETED } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.productNameSnapshot' },
          SKU: { $first: '$items.SKUSnapshot' },
          unitsSold: { $sum: '$items.quantity' },
          salesAmount: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { salesAmount: -1 } },
      { $limit: 6 },
    ]),
    Order.find()
      .populate('createdBy', 'name role')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    StockMovement.find()
      .populate('productId', 'name SKU')
      .populate('updatedBy', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Product.find()
      .populate('categoryId', 'categoryName')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const inv = inventoryStats[0] || {
    totalUnits: 0,
    inStock: 0,
    lowStockOnly: 0,
    outOfStock: 0,
    lowStockTotal: 0,
  };
  const salesInfo = salesSummary[0] || { totalSales: 0, completedOrders: 0 };

  const statusMap = Object.fromEntries(
    orderStatusBreakdown.map((s) => [s._id, { count: s.count, totalAmount: s.totalAmount }])
  );

  const orderedStatuses = [
    ORDER_STATUS.CREATED,
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.PROCESSING,
    ORDER_STATUS.COMPLETED,
    ORDER_STATUS.CANCELLED,
  ].map((st) => ({
    status: st,
    label: st === ORDER_STATUS.CREATED ? 'Pending' : st.charAt(0) + st.slice(1).toLowerCase(),
    count: statusMap[st]?.count || 0,
    totalAmount: Number((statusMap[st]?.totalAmount || 0).toFixed(2)),
  }));

  // Extract recent order status changes from recent orders
  const recentStatusChanges = recentOrders
    .flatMap((o) =>
      (o.statusHistory || []).map((h) => ({
        orderId: o._id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        previousStatus: h.previousStatus,
        newStatus: h.newStatus,
        reason: h.reason,
        timestamp: h.timestamp,
      }))
    )
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 6);

  return {
    salesDefinition: 'Total Sales is calculated exclusively from orders in COMPLETED status.',
    kpis: {
      totalProducts,
      totalOrders,
      totalInventoryUnits: inv.totalUnits,
      lowStockProducts: inv.lowStockTotal,
      outOfStockProducts: inv.outOfStock,
      totalSales: Number((salesInfo.totalSales || 0).toFixed(2)),
      completedOrders: salesInfo.completedOrders || 0,
      pendingOrders,
    },
    charts: {
      salesOverview: salesSeries.map((row) => ({
        period: row._id,
        sales: Number(row.sales.toFixed(2)),
        orders: row.orders,
      })),
      orderStatus: orderedStatuses,
      inventoryOverview: [
        { name: 'In Stock', key: 'IN_STOCK', count: inv.inStock },
        { name: 'Low Stock', key: 'LOW_STOCK', count: inv.lowStockOnly },
        { name: 'Out of Stock', key: 'OUT_OF_STOCK', count: inv.outOfStock },
      ],
      topSellingProducts: topProducts.map((p) => ({
        ...p,
        salesAmount: Number(p.salesAmount.toFixed(2)),
      })),
    },
    recentActivity: {
      recentOrders,
      recentStockMovements: recentMovements,
      recentlyAddedProducts: recentProducts.map((p) => ({
        ...p,
        stockStatus: computeStockStatus(p.quantity, p.reorderLevel),
      })),
      recentStatusChanges,
    },
  };
}

export async function getSalesReport(query = {}) {
  const dateFilter = buildDateFilter(query.startDate, query.endDate, null);
  const match = { status: ORDER_STATUS.COMPLETED };
  if (dateFilter) match.createdAt = dateFilter;

  const period = query.period || 'daily';
  const dateFormat =
    period === 'monthly' ? '%Y-%m' : period === 'weekly' ? '%Y-W%V' : '%Y-%m-%d';

  const [totals, salesByDate, salesByProduct] = await Promise.all([
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$totalAmount' },
          completedOrders: { $sum: 1 },
          averageOrderValue: { $avg: '$totalAmount' },
        },
      },
    ]),
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          ordersCount: { $sum: 1 },
          salesAmount: { $sum: '$totalAmount' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          productName: { $first: '$items.productNameSnapshot' },
          SKU: { $first: '$items.SKUSnapshot' },
          unitsSold: { $sum: '$items.quantity' },
          salesAmount: { $sum: '$items.lineTotal' },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { salesAmount: -1 } },
    ]),
  ]);

  const summary = totals[0] || {
    totalSales: 0,
    completedOrders: 0,
    averageOrderValue: 0,
  };

  return {
    salesDefinition: 'Total Sales is calculated from orders with status COMPLETED.',
    summary: {
      totalSales: Number((summary.totalSales || 0).toFixed(2)),
      completedOrders: summary.completedOrders || 0,
      averageOrderValue: Number((summary.averageOrderValue || 0).toFixed(2)),
    },
    salesByDate: salesByDate.map((d) => ({
      date: d._id,
      ordersCount: d.ordersCount,
      salesAmount: Number(d.salesAmount.toFixed(2)),
    })),
    salesByProduct: salesByProduct.map((p) => ({
      ...p,
      salesAmount: Number(p.salesAmount.toFixed(2)),
    })),
  };
}

export async function getInventoryReport(query = {}) {
  const dateFilter = buildDateFilter(query.startDate, query.endDate, null);
  const movementMatch = dateFilter ? { createdAt: dateFilter } : {};

  const [products, categories, movementSummary] = await Promise.all([
    Product.find({ isActive: true })
      .populate('categoryId', 'categoryName')
      .populate('supplierId', 'supplierName')
      .sort({ quantity: 1 })
      .lean(),
    Category.find({ isActive: true }).lean(),
    StockMovement.aggregate([
      { $match: movementMatch },
      {
        $group: {
          _id: '$movementType',
          count: { $sum: 1 },
          totalUnitsMoved: { $sum: '$quantity' },
        },
      },
    ]),
  ]);

  let totalStockUnits = 0;
  let totalInventoryValue = 0;
  let lowStockProducts = 0;
  let outOfStockProducts = 0;

  const enrichedProducts = products.map((p) => {
    totalStockUnits += p.quantity;
    totalInventoryValue += p.quantity * p.price;
    const status = computeStockStatus(p.quantity, p.reorderLevel);
    if (status === 'LOW_STOCK') lowStockProducts += 1;
    if (status === 'OUT_OF_STOCK') outOfStockProducts += 1;
    return {
      ...p,
      stockStatus: status,
      stockValue: Number((p.quantity * p.price).toFixed(2)),
    };
  });

  const byCategoryMap = new Map();
  for (const cat of categories) {
    byCategoryMap.set(String(cat._id), {
      categoryId: cat._id,
      categoryName: cat.categoryName,
      productCount: 0,
      totalUnits: 0,
      inventoryValue: 0,
    });
  }
  for (const p of enrichedProducts) {
    const cid = String(p.categoryId?._id || p.categoryId);
    const entry = byCategoryMap.get(cid);
    if (entry) {
      entry.productCount += 1;
      entry.totalUnits += p.quantity;
      entry.inventoryValue = Number((entry.inventoryValue + p.stockValue).toFixed(2));
    }
  }

  return {
    summary: {
      totalProducts: products.length,
      totalStockUnits,
      totalInventoryValue: Number(totalInventoryValue.toFixed(2)),
      lowStockProducts: lowStockProducts + outOfStockProducts,
      lowStockOnlyProducts: lowStockProducts,
      outOfStockProducts,
    },
    movementSummary,
    productsByCategory: Array.from(byCategoryMap.values()),
    products: enrichedProducts,
  };
}

export async function getOrderReport(query = {}) {
  const dateFilter = buildDateFilter(query.startDate, query.endDate, null);
  const match = dateFilter ? { createdAt: dateFilter } : {};

  const [statusCounts, orders] = await Promise.all([
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
    ]),
    Order.find(match)
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  const map = Object.fromEntries(statusCounts.map((s) => [s._id, s]));
  const totalOrders = statusCounts.reduce((acc, s) => acc + s.count, 0);

  return {
    summary: {
      totalOrders,
      pendingOrders: map[ORDER_STATUS.CREATED]?.count || 0,
      confirmedOrders: map[ORDER_STATUS.CONFIRMED]?.count || 0,
      processingOrders: map[ORDER_STATUS.PROCESSING]?.count || 0,
      completedOrders: map[ORDER_STATUS.COMPLETED]?.count || 0,
      cancelledOrders: map[ORDER_STATUS.CANCELLED]?.count || 0,
    },
    orders,
  };
}

export async function getTopProductsReport(query = {}) {
  const dateFilter = buildDateFilter(query.startDate, query.endDate, null);
  const match = { status: ORDER_STATUS.COMPLETED };
  if (dateFilter) match.createdAt = dateFilter;

  const [soldAgg, allProducts] = await Promise.all([
    Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          unitsSold: { $sum: '$items.quantity' },
          salesAmount: { $sum: '$items.lineTotal' },
        },
      },
    ]),
    Product.find({ isActive: true })
      .populate('categoryId', 'categoryName')
      .populate('supplierId', 'supplierName')
      .lean(),
  ]);

  const soldMap = Object.fromEntries(soldAgg.map((s) => [String(s._id), s]));

  const combined = allProducts.map((p) => {
    const sold = soldMap[String(p._id)] || { unitsSold: 0, salesAmount: 0 };
    return {
      _id: p._id,
      name: p.name,
      SKU: p.SKU,
      categoryName: p.categoryId?.categoryName || 'Uncategorized',
      supplierName: p.supplierId?.supplierName || 'N/A',
      price: p.price,
      quantity: p.quantity,
      reorderLevel: p.reorderLevel,
      stockStatus: computeStockStatus(p.quantity, p.reorderLevel),
      unitsSold: sold.unitsSold,
      salesAmount: Number((sold.salesAmount || 0).toFixed(2)),
    };
  });

  const bestSelling = [...combined].sort((a, b) => b.unitsSold - a.unitsSold || b.salesAmount - a.salesAmount);
  const leastSelling = [...combined].sort((a, b) => a.unitsSold - b.unitsSold || a.salesAmount - b.salesAmount);
  const lowInventory = combined.filter((p) => p.quantity <= p.reorderLevel).sort((a, b) => a.quantity - b.quantity);

  return {
    bestSelling: bestSelling.slice(0, 10),
    leastSelling: leastSelling.slice(0, 10),
    lowInventory,
    allProducts: bestSelling,
  };
}
