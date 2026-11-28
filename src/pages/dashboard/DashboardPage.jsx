import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  ShoppingCart,
  Boxes,
  AlertTriangle,
  DollarSign,
  Clock,
  ArrowRight,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApp } from '../../context/AppContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { formatCurrency, formatDateTime, formatNumber, getErrorMessage } from '../../utils/formatters.js';

const INVENTORY_COLORS = ['#16A34A', '#F59E0B', '#DC2626'];

export default function DashboardPage() {
  const { hasRole } = useAuth();
  const { refreshLowStockAlerts } = useApp();
  const [period, setPeriod] = useState('daily');
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/dashboard', { params: { period, days } });
      setData(res.data.data);
      refreshLowStockAlerts();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, [period, days, refreshLowStockAlerts]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) {
    return (
      <div>
        <PageHeader
          title="Operations Dashboard"
          description="Real-time inventory levels, sales performance, and fulfillment activity."
          breadcrumbs={[{ label: 'Dashboard' }]}
        />
        <LoadingState rows={6} label="Loading dashboard..." />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-white rounded-xl border border-red-200 p-6 text-center">
        <p className="text-sm font-medium text-[#DC2626]">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-3 px-4 py-2 text-xs font-semibold rounded-lg bg-[#232F3E] text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const recent = data?.recentActivity || {};

  const kpiCards = [
    {
      label: 'Total Products',
      value: formatNumber(kpis.totalProducts),
      sub: 'Active catalog SKUs',
      icon: Package,
      to: '/products',
      tone: 'text-[#232F3E] bg-slate-100',
    },
    {
      label: 'Total Orders',
      value: formatNumber(kpis.totalOrders),
      sub: `${formatNumber(kpis.completedOrders)} completed`,
      icon: ShoppingCart,
      to: '/orders',
      tone: 'text-[#232F3E] bg-slate-100',
    },
    {
      label: 'Total Inventory Units',
      value: formatNumber(kpis.totalInventoryUnits),
      sub: 'Units across warehouse',
      icon: Boxes,
      to: '/inventory',
      tone: 'text-[#16A34A] bg-emerald-50',
    },
    {
      label: 'Low Stock Products',
      value: formatNumber(kpis.lowStockProducts),
      sub: `${formatNumber(kpis.outOfStockProducts)} out of stock`,
      icon: AlertTriangle,
      to: '/low-stock',
      tone: kpis.lowStockProducts > 0 ? 'text-[#D97706] bg-amber-50' : 'text-[#16A34A] bg-emerald-50',
    },
    {
      label: 'Total Sales',
      value: formatCurrency(kpis.totalSales),
      sub: 'From completed orders',
      icon: DollarSign,
      to: '/reports',
      tone: 'text-[#16A34A] bg-emerald-50',
    },
    {
      label: 'Pending Orders',
      value: formatNumber(kpis.pendingOrders),
      sub: 'Awaiting stock confirmation',
      icon: Clock,
      to: '/orders?status=CREATED',
      tone: kpis.pendingOrders > 0 ? 'text-[#FF9900] bg-orange-50' : 'text-[#64748B] bg-slate-100',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Dashboard"
        description="Live inventory health, order fulfillment velocity, and completed sales revenue."
        breadcrumbs={[{ label: 'Dashboard' }]}
        actions={
          <>
            {hasRole('admin', 'sales_employee') && (
              <Link
                to="/orders/new"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create Order</span>
              </Link>
            )}
            {hasRole('admin', 'inventory_manager') && (
              <Link
                to="/inventory"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#232F3E] hover:bg-[#37475A] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Manage Stock</span>
              </Link>
            )}
          </>
        }
      />

      {/* 6 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group bg-white rounded-xl border border-[#E5E7EB] p-4 hover:border-[#232F3E]/30 hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748B]">{card.label}</span>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.tone}`}>
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
              <div className="mt-3">
                <p className="text-xl font-bold text-[#1F2937] tabular-nums">{card.value}</p>
                <p className="mt-1 text-[11px] text-[#64748B] flex items-center justify-between">
                  <span>{card.sub}</span>
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts Row 1: Sales Overview + Order Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#1F2937]">Sales Overview</h2>
              <p className="text-xs text-[#64748B]">Revenue from completed orders</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {['daily', 'weekly', 'monthly'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                      period === p
                        ? 'bg-white text-[#1F2937] shadow-sm'
                        : 'text-[#64748B] hover:text-[#1F2937]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <label htmlFor="dash-range" className="sr-only">
                Date range
              </label>
              <select
                id="dash-range"
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="text-xs border border-[#E5E7EB] rounded-lg px-2.5 py-1.5 bg-white text-[#1F2937]"
              >
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
                <option value={365}>Last 12 months</option>
              </select>
            </div>
          </div>
          <div className="h-64">
            {charts.salesOverview?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.salesOverview} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF9900" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#FF9900" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val), 'Sales']}
                    contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#FF9900"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#salesFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#64748B]">
                No completed order revenue recorded in the selected range.
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-[#1F2937]">Order Status Distribution</h2>
            <p className="text-xs text-[#64748B]">Orders across lifecycle stages</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.orderStatus || []} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis dataKey="label" type="category" width={80} tick={{ fontSize: 11, fill: '#1F2937' }} />
                <Tooltip
                  formatter={(val) => [val, 'Orders']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#232F3E" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Inventory Overview + Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-[#1F2937]">Inventory Health Overview</h2>
            <p className="text-xs text-[#64748B]">Active SKUs by stock threshold</p>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.inventoryOverview || []}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {(charts.inventoryOverview || []).map((entry, idx) => (
                    <Cell key={entry.key} fill={INVENTORY_COLORS[idx % INVENTORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', borderColor: '#E5E7EB', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 pt-3 border-t border-[#E5E7EB] text-center">
            {(charts.inventoryOverview || []).map((item, idx) => (
              <div key={item.key}>
                <span className="text-[11px] text-[#64748B] block">{item.name}</span>
                <span
                  className="text-sm font-bold tabular-nums"
                  style={{ color: INVENTORY_COLORS[idx % INVENTORY_COLORS.length] }}
                >
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#1F2937]">Top-Selling Products</h2>
              <p className="text-xs text-[#64748B]">Units sold & revenue from completed orders</p>
            </div>
            <Link to="/reports" className="text-xs font-semibold text-[#232F3E] hover:text-[#FF9900]">
              Full Report
            </Link>
          </div>
          {charts.topSellingProducts?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-[11px] font-semibold text-[#64748B]">
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 px-3">SKU</th>
                    <th className="py-2 px-3 text-right">Units Sold</th>
                    <th className="py-2 pl-3 text-right">Sales Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] text-xs">
                  {charts.topSellingProducts.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-medium text-[#1F2937]">{item.name}</td>
                      <td className="py-2.5 px-3 font-mono-num text-[#64748B]">{item.SKU}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatNumber(item.unitsSold)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-semibold text-[#16A34A] tabular-nums">
                        {formatCurrency(item.salesAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-10 text-center text-xs text-[#64748B]">
              No completed product sales yet.
            </p>
          )}
        </div>
      </div>

      {/* Recent Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#1F2937]">Recent Orders</h2>
            <Link to="/orders" className="text-xs font-semibold text-[#232F3E] hover:text-[#FF9900]">
              View All
            </Link>
          </div>
          <div className="divide-y divide-[#E5E7EB]">
            {(recent.recentOrders || []).map((ord) => (
              <Link
                key={ord._id}
                to={`/orders/${ord._id}`}
                className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 -mx-2 rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1F2937] font-mono-num">{ord.orderNumber}</p>
                  <p className="text-xs text-[#64748B] truncate">
                    {ord.customerName} · {formatDateTime(ord.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-bold text-[#1F2937] tabular-nums">
                    {formatCurrency(ord.totalAmount)}
                  </span>
                  <StatusBadge status={ord.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Stock Movements */}
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#1F2937]">Recent Stock Movements</h2>
            {hasRole('admin', 'inventory_manager', 'viewer') && (
              <Link
                to="/stock-movements"
                className="text-xs font-semibold text-[#232F3E] hover:text-[#FF9900]"
              >
                Audit Log
              </Link>
            )}
          </div>
          <div className="divide-y divide-[#E5E7EB]">
            {(recent.recentStockMovements || []).map((mv) => (
              <div key={mv._id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1F2937] truncate">
                    {mv.productId?.name || 'Product'}
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">
                    {mv.reason} · {mv.updatedBy?.name || 'System'}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-mono-num text-[#1F2937] tabular-nums">
                    {mv.previousQuantity} → {mv.newQuantity}
                  </span>
                  <StatusBadge status={mv.movementType} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recently Added Products */}
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#1F2937]">Recently Added Products</h2>
            <Link to="/products" className="text-xs font-semibold text-[#232F3E] hover:text-[#FF9900]">
              Catalog
            </Link>
          </div>
          <div className="divide-y divide-[#E5E7EB]">
            {(recent.recentlyAddedProducts || []).map((prod) => (
              <Link
                key={prod._id}
                to={`/products/${prod._id}`}
                className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 -mx-2 rounded-lg"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1F2937] truncate">{prod.name}</p>
                  <p className="text-[11px] text-[#64748B] font-mono-num">
                    {prod.SKU} · {prod.categoryId?.categoryName || 'Uncategorized'}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-semibold tabular-nums">{formatCurrency(prod.price)}</span>
                  <StatusBadge status={prod.stockStatus} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Order Status Changes */}
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#1F2937]">Recent Order Status Changes</h2>
            <Link to="/orders" className="text-xs font-semibold text-[#232F3E] hover:text-[#FF9900]">
              Orders
            </Link>
          </div>
          <div className="divide-y divide-[#E5E7EB]">
            {(recent.recentStatusChanges || []).map((chg, idx) => (
              <Link
                key={`${chg.orderId}-${idx}`}
                to={`/orders/${chg.orderId}`}
                className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 -mx-2 rounded-lg"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1F2937] font-mono-num">
                    {chg.orderNumber} · {chg.customerName}
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">
                    {chg.reason || 'Status transition'} · {formatDateTime(chg.timestamp)}
                  </p>
                </div>
                <StatusBadge status={chg.newStatus} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
