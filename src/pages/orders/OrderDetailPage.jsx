import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, CheckCircle2, Truck, PackageCheck, Ban } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApp } from '../../context/AppContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Modal from '../../components/common/Modal.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { formatCurrency, formatDateTime, getErrorMessage } from '../../utils/formatters.js';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { hasRole } = useAuth();
  const { refreshLowStockAlerts } = useApp();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Customer requested cancellation');

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load order details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleConfirm = async () => {
    setActionLoading(true);
    try {
      const { data } = await api.post(`/orders/${id}/confirm`, {
        reason: 'Stock validated and order confirmed',
      });
      setOrder(data.data);
      toast.success('Order confirmed and stock deducted successfully.');
      refreshLowStockAlerts();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Order confirmation failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleAdvanceStatus = async (nextStatus) => {
    setActionLoading(true);
    try {
      const { data } = await api.patch(`/orders/${id}/status`, {
        status: nextStatus,
      });
      setOrder(data.data);
      toast.success(`Order moved to ${nextStatus}.`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update order status.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const { data } = await api.post(`/orders/${id}/cancel`, {
        reason: cancelReason.trim() || 'Order cancelled',
      });
      setOrder(data.data);
      setCancelModalOpen(false);
      toast.success(
        data.data.stockRestored
          ? 'Order cancelled and reserved stock restored.'
          : 'Order cancelled successfully.'
      );
      refreshLowStockAlerts();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to cancel order.'));
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingState rows={6} label="Loading order details..." />;
  if (!order) {
    return (
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-8 text-center">
        <p className="text-sm text-[#DC2626] font-medium">Order not found.</p>
        <Link to="/orders" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#232F3E]">
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </Link>
      </div>
    );
  }

  const canConfirmOrCancel = hasRole('admin', 'sales_employee');
  const canUpdateFulfillment = hasRole('admin', 'sales_employee', 'inventory_manager');

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Created on ${formatDateTime(order.createdAt)} by ${order.createdBy?.name || 'System'}`}
        breadcrumbs={[
          { label: 'Orders', to: '/orders' },
          { label: order.orderNumber },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/orders"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#1F2937]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>All Orders</span>
            </Link>

            {order.status === 'CREATED' && canConfirmOrCancel && (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] text-xs font-bold disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Confirm Order & Allocate Stock</span>
              </button>
            )}

            {order.status === 'CONFIRMED' && canUpdateFulfillment && (
              <button
                type="button"
                onClick={() => handleAdvanceStatus('PROCESSING')}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#232F3E] hover:bg-[#37475A] text-white text-xs font-semibold disabled:opacity-50"
              >
                <Truck className="w-4 h-4" aria-hidden="true" />
                <span>Mark Processing</span>
              </button>
            )}

            {order.status === 'PROCESSING' && canUpdateFulfillment && (
              <button
                type="button"
                onClick={() => handleAdvanceStatus('COMPLETED')}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                <PackageCheck className="w-4 h-4" aria-hidden="true" />
                <span>Mark Completed</span>
              </button>
            )}

            {['CREATED', 'CONFIRMED', 'PROCESSING'].includes(order.status) && canConfirmOrCancel && (
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[#DC2626] text-xs font-semibold disabled:opacity-50"
              >
                <Ban className="w-4 h-4" aria-hidden="true" />
                <span>Cancel Order</span>
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Items & Customer */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-3">
                <StatusBadge status={order.status} />
                <span className="text-xs text-[#64748B]">
                  Stock Allocated: <strong>{order.stockDeducted ? 'Yes' : 'No'}</strong>
                  {order.stockRestored ? ' · Stock Restored on Cancel' : ''}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#64748B] block">Order Total</span>
                <span className="text-lg font-bold text-[#1F2937] tabular-nums">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 text-xs">
              <div>
                <span className="text-[#64748B] block">Customer Name</span>
                <span className="font-semibold text-[#1F2937]">{order.customerName}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Customer Email</span>
                <span className="font-semibold text-[#1F2937]">{order.customerEmail}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Phone</span>
                <span className="font-mono-num text-[#1F2937]">{order.customerPhone}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Delivery Address</span>
                <span className="text-[#1F2937]">{order.deliveryAddress}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7EB]">
              <h2 className="text-sm font-bold text-[#1F2937]">Order Line Items (Price Snapshot)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-[#E5E7EB] text-[#64748B]">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">SKU Snapshot</th>
                    <th className="py-3 px-4 text-right">Unit Price</th>
                    <th className="py-3 px-4 text-right">Quantity</th>
                    <th className="py-3 px-4 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {order.items.map((item, idx) => (
                    <tr key={`${item.SKUSnapshot}-${idx}`}>
                      <td className="py-3 px-4 font-semibold text-[#1F2937]">
                        {item.productNameSnapshot}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-[#64748B]">{item.SKUSnapshot}</td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatCurrency(item.unitPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums text-[#1F2937]">
                        {formatCurrency(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t border-[#E5E7EB]">
                    <td colSpan={4} className="py-3 px-4 text-right font-bold text-[#1F2937]">
                      Order Total
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-sm text-[#1F2937] tabular-nums">
                      {formatCurrency(order.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Status History Timeline */}
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 h-fit">
          <h2 className="text-sm font-bold text-[#1F2937] mb-4">Order Status History</h2>
          <div className="space-y-4">
            {(order.statusHistory || []).map((entry, idx) => (
              <div key={idx} className="pb-4 border-b border-[#E5E7EB] last:border-b-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={entry.newStatus} />
                  <span className="text-[11px] text-[#64748B] tabular-nums">
                    {formatDateTime(entry.timestamp)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#1F2937]">
                  {entry.reason || 'Status updated'}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  {entry.previousStatus ? `From ${entry.previousStatus} · ` : ''}
                  By {entry.updatedBy?.name || 'System'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cancel Order Confirmation Modal */}
      <Modal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="Cancel Customer Order"
        subtitle={
          order.stockDeducted
            ? 'Stock was already deducted for this order and will be automatically restored once.'
            : 'This order has not deducted stock yet.'
        }
      >
        <form onSubmit={handleCancel} className="space-y-4">
          <div>
            <label htmlFor="cancel-reason" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Cancellation Reason
            </label>
            <textarea
              id="cancel-reason"
              rows={3}
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setCancelModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E5E7EB]"
            >
              Keep Order
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-[#DC2626] text-white hover:bg-red-700 disabled:opacity-50"
            >
              {actionLoading ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
