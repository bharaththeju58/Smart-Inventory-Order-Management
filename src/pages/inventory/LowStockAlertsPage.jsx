import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Download, Search, CheckCircle2 } from 'lucide-react';
import api from '../../services/api.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ProductImage from '../../components/common/ProductImage.jsx';
import { exportToCsv, formatNumber, getErrorMessage } from '../../utils/formatters.js';

export default function LowStockAlertsPage() {
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [stockStatus, setStockStatus] = useState(searchParams.get('stockStatus') || '');
  const [sort, setSort] = useState('quantity_asc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    Promise.all([
      api.get('/categories'),
      api.get('/suppliers'),
    ])
      .then(([c, s]) => {
        setCategories(c.data.data || []);
        setSuppliers(s.data.data || []);
      })
      .catch(() => {});
  }, []);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/inventory/low-stock', {
        params: {
          page,
          limit: 15,
          search: search.trim() || undefined,
          categoryId: categoryId || undefined,
          supplierId: supplierId || undefined,
          stockStatus: stockStatus || undefined,
          sort,
        },
      });
      setProducts(data.data || []);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load low-stock alerts.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId, supplierId, stockStatus, sort]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleExport = () => {
    if (!products.length) return;
    exportToCsv(
      'low-stock-alerts.csv',
      ['Product Name', 'SKU', 'Category', 'Supplier', 'Available Quantity', 'Reorder Level', 'Status'],
      products.map((p) => [
        p.name,
        p.SKU,
        p.categoryId?.categoryName || '',
        p.supplierId?.supplierName || '',
        p.quantity,
        p.reorderLevel,
        p.stockStatus,
      ])
    );
    toast.success('Low-stock report exported to CSV.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Low Stock Alerts"
        description="Active products where available quantity is at or below reorder threshold (quantity <= reorderLevel)."
        breadcrumbs={[{ label: 'Low Stock Alerts' }]}
        actions={
          <button
            type="button"
            onClick={handleExport}
            disabled={products.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-slate-50 text-xs font-semibold text-[#1F2937] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="ls-search" className="sr-only">
            Search low stock products
          </label>
          <input
            id="ls-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or SKU..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="ls-cat" className="sr-only">
            Category filter
          </label>
          <select
            id="ls-cat"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.categoryName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ls-sup" className="sr-only">
            Supplier filter
          </label>
          <select
            id="ls-sup"
            value={supplierId}
            onChange={(e) => {
              setSupplierId(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="">All Suppliers</option>
            {suppliers.map((s) => (
              <option key={s._id} value={s._id}>
                {s.supplierName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ls-status" className="sr-only">
            Alert level
          </label>
          <select
            id="ls-status"
            value={stockStatus}
            onChange={(e) => {
              setStockStatus(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="">All Low & Out of Stock</option>
            <option value="low_stock">Low Stock Warning</option>
            <option value="out_of_stock">Out of Stock (0)</option>
          </select>
        </div>

        <div>
          <label htmlFor="ls-sort" className="sr-only">
            Sort order
          </label>
          <select
            id="ls-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="quantity_asc">Lowest Quantity First</option>
            <option value="quantity_desc">Highest Quantity First</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState rows={5} label="Checking low stock alerts..." />
      ) : products.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="All inventory thresholds are healthy"
          description="No active products are currently at or below their reorder levels."
        />
      ) : (
        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-slate-50 text-[#64748B] font-semibold">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4 text-right">Available Qty</th>
                  <th className="py-3 px-4 text-right">Reorder Level</th>
                  <th className="py-3 px-4">Stock Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {products.map((prod) => (
                  <tr
                    key={prod._id}
                    className={prod.quantity === 0 ? 'bg-red-50/40 hover:bg-red-50/70' : 'hover:bg-slate-50'}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <ProductImage src={prod.image} alt={prod.name} className="w-10 h-10 rounded-lg" />
                        <Link
                          to={`/products/${prod._id}`}
                          className="font-semibold text-[#1F2937] hover:underline"
                        >
                          {prod.name}
                        </Link>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-num text-[#64748B]">{prod.SKU}</td>
                    <td className="py-3 px-4 text-[#37475A]">
                      {prod.categoryId?.categoryName || '—'}
                    </td>
                    <td className="py-3 px-4 text-[#37475A]">
                      {prod.supplierId?.supplierName || '—'}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-bold tabular-nums ${
                        prod.quantity === 0 ? 'text-[#DC2626]' : 'text-[#D97706]'
                      }`}
                    >
                      {formatNumber(prod.quantity)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#64748B]">
                      {formatNumber(prod.reorderLevel)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={prod.stockStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
