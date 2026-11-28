import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Search } from 'lucide-react';
import api from '../../services/api.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { formatDateTime, getErrorMessage } from '../../utils/formatters.js';

export default function StockMovementsPage() {
  const [movements, setMovements] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [productId, setProductId] = useState('');
  const [movementType, setMovementType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api
      .get('/products', { params: { limit: 100 } })
      .then((res) => setProducts(res.data.data || []))
      .catch(() => {});
  }, []);

  const loadMovements = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/inventory/movements', {
        params: {
          page,
          limit: 15,
          search: search.trim() || undefined,
          productId: productId || undefined,
          movementType: movementType || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      });
      setMovements(data.data || []);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load stock movement history.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, productId, movementType, startDate, endDate]);

  useEffect(() => {
    loadMovements();
  }, [loadMovements]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Movement Audit Log"
        description="Immutable ledger of every stock receipt, adjustment, issue, order deduction, and cancellation restoration."
        breadcrumbs={[
          { label: 'Inventory', to: '/inventory' },
          { label: 'Stock Movements' },
        ]}
      />

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="mv-search" className="sr-only">
            Search movements
          </label>
          <input
            id="mv-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Product, SKU, ref, reason..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="mv-prod" className="sr-only">
            Filter by product
          </label>
          <select
            id="mv-prod"
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="">All Products</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.SKU})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mv-type" className="sr-only">
            Movement type
          </label>
          <select
            id="mv-type"
            value={movementType}
            onChange={(e) => {
              setMovementType(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="">All Movement Types</option>
            <option value="RECEIPT">Receipt</option>
            <option value="ADJUSTMENT_INCREASE">Adjustment (+)</option>
            <option value="ADJUSTMENT_DECREASE">Adjustment (-)</option>
            <option value="ISSUE">Issue</option>
            <option value="ORDER_DEDUCTION">Order Deduction</option>
            <option value="ORDER_RESTORATION">Order Restoration</option>
          </select>
        </div>

        <div>
          <label htmlFor="mv-start" className="sr-only">
            Start date
          </label>
          <input
            id="mv-start"
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="mv-end" className="sr-only">
            End date
          </label>
          <input
            id="mv-end"
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState rows={6} label="Loading stock movements..." />
      ) : movements.length === 0 ? (
        <EmptyState title="No stock movements match your filters" description="Adjust date or type filters to view audit history." />
      ) : (
        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-slate-50 text-[#64748B] font-semibold">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Movement Type</th>
                  <th className="py-3 px-4 text-right">Previous</th>
                  <th className="py-3 px-4 text-right">Changed</th>
                  <th className="py-3 px-4 text-right">New Qty</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Reference ID</th>
                  <th className="py-3 px-4">Updated By</th>
                  <th className="py-3 px-4">Date & Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {movements.map((mv) => (
                  <tr key={mv._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-[#1F2937]">
                      {mv.productId?.name || 'Deleted Product'}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-[#64748B]">
                      {mv.productId?.SKU || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={mv.movementType} />
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-[#64748B]">
                      {mv.previousQuantity}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {mv.newQuantity >= mv.previousQuantity ? `+${mv.quantity}` : `-${mv.quantity}`}
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums text-[#1F2937]">
                      {mv.newQuantity}
                    </td>
                    <td className="py-3 px-4 text-[#37475A] max-w-xs truncate">{mv.reason}</td>
                    <td className="py-3 px-4 font-mono-num text-[#64748B]">
                      {mv.referenceId || '—'}
                    </td>
                    <td className="py-3 px-4 text-[#37475A]">{mv.updatedBy?.name || 'System'}</td>
                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                      {formatDateTime(mv.createdAt)}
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
