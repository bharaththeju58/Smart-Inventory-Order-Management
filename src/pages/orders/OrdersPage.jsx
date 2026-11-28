import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Plus, Search, Eye } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { formatCurrency, formatDateTime, getErrorMessage } from '../../utils/formatters.js';

export default function OrdersPage() {
  const { hasRole } = useAuth();
  const [searchParams] = useSearchParams();
  const canCreate = hasRole('admin', 'sales_employee');

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sort, setSort] = useState('date_desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const q = searchParams.get('search');
    const st = searchParams.get('status');
    if (q !== null) setSearch(q);
    if (st !== null) setStatus(st);
  }, [searchParams]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders', {
        params: {
          page,
          limit: 12,
          search: search.trim() || undefined,
          status: status || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          sort,
        },
      });
      setOrders(data.data || []);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load orders.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, startDate, endDate, sort]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Orders"
        description="Track order creation, stock validation, warehouse fulfillment, and cancellations."
        breadcrumbs={[{ label: 'Orders' }]}
        actions={
          canCreate && (
            <Link
              to="/orders/new"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] text-xs font-bold whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Create Order</span>
            </Link>
          )
        }
      />

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="ord-search" className="sr-only">
            Search orders
          </label>
          <input
            id="ord-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Order # or customer..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="ord-status" className="sr-only">
            Filter by status
          </label>
          <select
            id="ord-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="">All Statuses</option>
            <option value="CREATED">Pending (Created)</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PROCESSING">Processing</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <div>
          <label htmlFor="ord-start" className="sr-only">
            Start date
          </label>
          <input
            id="ord-start"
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
          <label htmlFor="ord-end" className="sr-only">
            End date
          </label>
          <input
            id="ord-end"
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="ord-sort" className="sr-only">
            Sort orders
          </label>
          <select
            id="ord-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="amount_desc">Amount (High-Low)</option>
            <option value="amount_asc">Amount (Low-High)</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState rows={6} label="Loading orders..." />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders found"
          description="No customer orders match your current filters."
          action={
            canCreate && (
              <Link
                to="/orders/new"
                className="px-4 py-2 rounded-lg bg-[#FF9900] text-[#232F3E] text-xs font-bold"
              >
                Create First Order
              </Link>
            )
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-slate-50 text-[#64748B] font-semibold">
                  <th className="py-3 px-4">Order Number</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Order Date</th>
                  <th className="py-3 px-4 text-right">Items</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created By</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono-num font-bold text-[#1F2937]">
                      <Link to={`/orders/${ord._id}`} className="hover:underline">
                        {ord.orderNumber}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#1F2937]">{ord.customerName}</p>
                      <p className="text-[11px] text-[#64748B]">{ord.customerEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                      {formatDateTime(ord.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {ord.items?.reduce((s, i) => s + i.quantity, 0) || 0}
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums text-[#1F2937]">
                      {formatCurrency(ord.totalAmount)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={ord.status} />
                    </td>
                    <td className="py-3 px-4 text-[#37475A]">
                      {ord.createdBy?.name || 'System'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/orders/${ord._id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-slate-100 text-xs font-semibold text-[#232F3E]"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View</span>
                      </Link>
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
