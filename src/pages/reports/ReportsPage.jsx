import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Download, Printer, Search } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import {
  exportToCsv,
  formatCurrency,
  formatDate,
  formatNumber,
  getErrorMessage,
} from '../../utils/formatters.js';

export default function ReportsPage() {
  const { hasRole } = useAuth();

  const availableTabs = useMemo(() => {
    const tabs = [];
    if (hasRole('admin', 'sales_employee', 'viewer')) {
      tabs.push({ key: 'sales', label: 'Sales Reports' });
    }
    if (hasRole('admin', 'inventory_manager', 'viewer')) {
      tabs.push({ key: 'inventory', label: 'Inventory Reports' });
    }
    if (hasRole('admin', 'sales_employee', 'viewer')) {
      tabs.push({ key: 'orders', label: 'Order Reports' });
    }
    tabs.push({ key: 'products', label: 'Product Reports' });
    return tabs;
  }, [hasRole]);

  const [activeTab, setActiveTab] = useState(availableTabs[0]?.key || 'products');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [period, setPeriod] = useState('daily');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        period,
      };
      const endpoint =
        activeTab === 'sales'
          ? '/reports/sales'
          : activeTab === 'inventory'
          ? '/reports/inventory'
          : activeTab === 'orders'
          ? '/reports/orders'
          : '/reports/top-products';

      const { data } = await api.get(endpoint, { params });
      setReportData(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load report data.'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, startDate, endDate, period]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const q = search.trim().toLowerCase();

  const handleExportCsv = () => {
    if (!reportData) return;
    if (activeTab === 'sales') {
      exportToCsv(
        'sales-by-product-report.csv',
        ['Product Name', 'SKU', 'Units Sold', 'Orders', 'Sales Amount'],
        (reportData.salesByProduct || []).map((r) => [
          r.productName,
          r.SKU,
          r.unitsSold,
          r.orderCount,
          r.salesAmount,
        ])
      );
    } else if (activeTab === 'inventory') {
      exportToCsv(
        'inventory-valuation-report.csv',
        ['Product', 'SKU', 'Category', 'Quantity', 'Reorder Level', 'Status', 'Stock Value'],
        (reportData.products || []).map((p) => [
          p.name,
          p.SKU,
          p.categoryId?.categoryName || '',
          p.quantity,
          p.reorderLevel,
          p.stockStatus,
          p.stockValue,
        ])
      );
    } else if (activeTab === 'orders') {
      exportToCsv(
        'orders-report.csv',
        ['Order Number', 'Customer', 'Status', 'Total Amount', 'Created Date'],
        (reportData.orders || []).map((o) => [
          o.orderNumber,
          o.customerName,
          o.status,
          o.totalAmount,
          o.createdAt,
        ])
      );
    } else {
      exportToCsv(
        'product-performance-report.csv',
        ['Product', 'SKU', 'Category', 'Price', 'Stock Qty', 'Units Sold', 'Sales Amount'],
        (reportData.allProducts || []).map((p) => [
          p.name,
          p.SKU,
          p.categoryName,
          p.price,
          p.quantity,
          p.unitsSold,
          p.salesAmount,
        ])
      );
    }
    toast.success('Report exported to CSV.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Auditable sales, inventory valuation, order lifecycle, and SKU velocity reports."
        breadcrumbs={[{ label: 'Reports' }]}
        actions={
          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={loading || !reportData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1F2937] disabled:opacity-40"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#232F3E] hover:bg-[#37475A] text-white text-xs font-semibold"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Report</span>
            </button>
          </div>
        }
      />

      {/* Tabs + Date Filters */}
      <div className="no-print bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {availableTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.key
                  ? 'bg-white text-[#1F2937] shadow-sm'
                  : 'text-[#64748B] hover:text-[#1F2937]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter report table"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter rows..."
              className="pl-8 pr-3 py-1.5 text-xs border border-[#E5E7EB] rounded-lg"
            />
          </div>

          <input
            type="date"
            aria-label="Report start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-lg"
          />
          <input
            type="date"
            aria-label="Report end date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-lg"
          />

          {activeTab === 'sales' && (
            <select
              aria-label="Sales grouping period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-lg bg-white"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingState rows={6} label="Generating report..." />
      ) : activeTab === 'sales' && reportData ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
              <span className="text-xs text-[#64748B]">Total Completed Sales</span>
              <p className="mt-1 text-2xl font-bold text-[#16A34A] tabular-nums">
                {formatCurrency(reportData.summary?.totalSales)}
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">{reportData.salesDefinition}</p>
            </div>
            <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
              <span className="text-xs text-[#64748B]">Completed Orders</span>
              <p className="mt-1 text-2xl font-bold text-[#1F2937] tabular-nums">
                {formatNumber(reportData.summary?.completedOrders)}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
              <span className="text-xs text-[#64748B]">Average Order Value</span>
              <p className="mt-1 text-2xl font-bold text-[#1F2937] tabular-nums">
                {formatCurrency(reportData.summary?.averageOrderValue)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
            <h2 className="text-sm font-bold text-[#1F2937] mb-4">Sales by Date</h2>
            <div className="h-64">
              {reportData.salesByDate?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reportData.salesByDate}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `$${v}`} />
                    <Tooltip formatter={(v) => [formatCurrency(v), 'Sales']} />
                    <Bar dataKey="salesAmount" fill="#FF9900" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-xs text-[#64748B] text-center py-20">No completed sales in range.</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E7EB]">
              <h2 className="text-sm font-bold text-[#1F2937]">Sales by Product</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-[#E5E7EB] text-[#64748B]">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4 text-right">Units Sold</th>
                    <th className="py-3 px-4 text-right">Orders</th>
                    <th className="py-3 px-4 text-right">Total Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {(reportData.salesByProduct || [])
                    .filter(
                      (r) =>
                        !q ||
                        r.productName.toLowerCase().includes(q) ||
                        r.SKU.toLowerCase().includes(q)
                    )
                    .map((row) => (
                      <tr key={row._id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-semibold text-[#1F2937]">{row.productName}</td>
                        <td className="py-3 px-4 font-mono-num text-[#64748B]">{row.SKU}</td>
                        <td className="py-3 px-4 text-right tabular-nums">{row.unitsSold}</td>
                        <td className="py-3 px-4 text-right tabular-nums">{row.orderCount}</td>
                        <td className="py-3 px-4 text-right font-bold text-[#16A34A] tabular-nums">
                          {formatCurrency(row.salesAmount)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === 'inventory' && reportData ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
              <span className="text-xs text-[#64748B]">Total Products</span>
              <p className="mt-1 text-2xl font-bold tabular-nums">{reportData.summary?.totalProducts}</p>
            </div>
            <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
              <span className="text-xs text-[#64748B]">Total Stock Units</span>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                {formatNumber(reportData.summary?.totalStockUnits)}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
              <span className="text-xs text-[#64748B]">Inventory Value</span>
              <p className="mt-1 text-2xl font-bold text-[#16A34A] tabular-nums">
                {formatCurrency(reportData.summary?.totalInventoryValue)}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
              <span className="text-xs text-[#64748B]">Low & Out of Stock</span>
              <p className="mt-1 text-2xl font-bold text-[#D97706] tabular-nums">
                {reportData.summary?.lowStockProducts} ({reportData.summary?.outOfStockProducts} out)
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E7EB]">
              <h2 className="text-sm font-bold text-[#1F2937]">Products by Category Breakdown</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-[#E5E7EB] text-[#64748B]">
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">SKUs</th>
                    <th className="py-3 px-4 text-right">Total Units</th>
                    <th className="py-3 px-4 text-right">Valuation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {(reportData.productsByCategory || []).map((c) => (
                    <tr key={c.categoryId}>
                      <td className="py-3 px-4 font-semibold text-[#1F2937]">{c.categoryName}</td>
                      <td className="py-3 px-4 text-right tabular-nums">{c.productCount}</td>
                      <td className="py-3 px-4 text-right tabular-nums">{formatNumber(c.totalUnits)}</td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">
                        {formatCurrency(c.inventoryValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === 'orders' && reportData ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Orders', val: reportData.summary?.totalOrders },
              { label: 'Pending', val: reportData.summary?.pendingOrders },
              { label: 'Confirmed', val: reportData.summary?.confirmedOrders },
              { label: 'Processing', val: reportData.summary?.processingOrders },
              { label: 'Completed', val: reportData.summary?.completedOrders },
              { label: 'Cancelled', val: reportData.summary?.cancelledOrders },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-xl border border-[#E5E7EB] p-4">
                <span className="text-xs text-[#64748B]">{s.label}</span>
                <p className="mt-1 text-xl font-bold text-[#1F2937] tabular-nums">{s.val || 0}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-[#E5E7EB] text-[#64748B]">
                    <th className="py-3 px-4">Order Number</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {(reportData.orders || [])
                    .filter(
                      (o) =>
                        !q ||
                        o.orderNumber.toLowerCase().includes(q) ||
                        o.customerName.toLowerCase().includes(q)
                    )
                    .map((o) => (
                      <tr key={o._id}>
                        <td className="py-3 px-4 font-mono-num font-bold">{o.orderNumber}</td>
                        <td className="py-3 px-4">{o.customerName}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums">
                          {formatCurrency(o.totalAmount)}
                        </td>
                        <td className="py-3 px-4 text-[#64748B]">{formatDate(o.createdAt)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        reportData && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E5E7EB]">
                  <h2 className="text-sm font-bold text-[#1F2937]">Best-Selling Products</h2>
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-[#E5E7EB] text-[#64748B]">
                      <th className="py-2.5 px-4">Product</th>
                      <th className="py-2.5 px-4 text-right">Units Sold</th>
                      <th className="py-2.5 px-4 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {(reportData.bestSelling || []).slice(0, 8).map((p) => (
                      <tr key={p._id}>
                        <td className="py-2.5 px-4 font-medium">{p.name}</td>
                        <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                          {p.unitsSold}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-[#16A34A] tabular-nums">
                          {formatCurrency(p.salesAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E5E7EB]">
                  <h2 className="text-sm font-bold text-[#1F2937]">Least-Selling Products</h2>
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-[#E5E7EB] text-[#64748B]">
                      <th className="py-2.5 px-4">Product</th>
                      <th className="py-2.5 px-4 text-right">Stock Qty</th>
                      <th className="py-2.5 px-4 text-right">Units Sold</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {(reportData.leastSelling || []).slice(0, 8).map((p) => (
                      <tr key={p._id}>
                        <td className="py-2.5 px-4 font-medium">{p.name}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{p.quantity}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{p.unitsSold}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
