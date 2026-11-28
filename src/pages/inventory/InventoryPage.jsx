import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowDownCircle, ArrowUpCircle, SlidersHorizontal, Boxes, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApp } from '../../context/AppContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Modal from '../../components/common/Modal.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { formatDateTime, formatNumber, getErrorMessage } from '../../utils/formatters.js';

export default function InventoryPage() {
  const { hasRole } = useAuth();
  const { refreshLowStockAlerts } = useApp();
  const canMutate = hasRole('admin', 'inventory_manager');

  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [opModal, setOpModal] = useState(null); // 'receive' | 'adjust' | 'issue' | null
  const [opForm, setOpForm] = useState({
    productId: '',
    adjustmentType: 'INCREASE',
    quantity: '1',
    referenceId: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, prodRes] = await Promise.all([
        api.get('/inventory'),
        api.get('/products', { params: { limit: 100, isActive: 'true' } }),
      ]);
      setOverview(invRes.data.data);
      setProducts(prodRes.data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load inventory overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openOperation = (type, preselectId = '') => {
    setOpForm({
      productId: preselectId || products[0]?._id || '',
      adjustmentType: 'INCREASE',
      quantity: '1',
      referenceId: '',
      reason:
        type === 'receive'
          ? 'Supplier restock delivery'
          : type === 'issue'
          ? 'Authorized internal stock issue'
          : '',
    });
    setOpModal(type);
  };

  const selectedProduct = products.find((p) => p._id === opForm.productId);

  const handleOperationSubmit = async (e) => {
    e.preventDefault();
    const qty = Number(opForm.quantity);
    if (!opForm.productId) {
      toast.error('Please select a product.');
      return;
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      toast.error('Quantity must be a positive whole number.');
      return;
    }
    if (!opForm.reason || opForm.reason.trim().length < 3) {
      toast.error('Please provide a reason (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    try {
      if (opModal === 'receive') {
        await api.post('/inventory/receive', {
          productId: opForm.productId,
          quantity: qty,
          referenceId: opForm.referenceId,
          reason: opForm.reason,
        });
        toast.success('Stock receipt recorded successfully.');
      } else if (opModal === 'adjust') {
        await api.post('/inventory/adjust', {
          productId: opForm.productId,
          adjustmentType: opForm.adjustmentType,
          quantity: qty,
          referenceId: opForm.referenceId,
          reason: opForm.reason,
        });
        toast.success('Stock adjustment completed successfully.');
      } else if (opModal === 'issue') {
        await api.post('/inventory/issue', {
          productId: opForm.productId,
          quantity: qty,
          referenceId: opForm.referenceId,
          reason: opForm.reason,
        });
        toast.success('Stock issue recorded successfully.');
      }
      setOpModal(null);
      await loadData();
      refreshLowStockAlerts();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Inventory operation failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !overview) {
    return (
      <div>
        <PageHeader
          title="Inventory Control"
          description="Receive supplier shipments, adjust physical counts, and issue authorized stock."
          breadcrumbs={[{ label: 'Inventory' }]}
        />
        <LoadingState rows={6} label="Loading inventory..." />
      </div>
    );
  }

  const summary = overview?.summary || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Control"
        description="Centralized stock receipts, authorized adjustments, and warehouse stock levels."
        breadcrumbs={[{ label: 'Inventory' }]}
        actions={
          canMutate && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openOperation('receive')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] text-xs font-bold whitespace-nowrap shrink-0"
              >
                <ArrowDownCircle className="w-4 h-4" aria-hidden="true" />
                <span>Receive Stock</span>
              </button>
              <button
                type="button"
                onClick={() => openOperation('adjust')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#232F3E] hover:bg-[#37475A] text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Adjust Stock</span>
              </button>
              <button
                type="button"
                onClick={() => openOperation('issue')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-slate-50 text-[#1F2937] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <ArrowUpCircle className="w-4 h-4" aria-hidden="true" />
                <span>Issue Stock</span>
              </button>
            </div>
          )
        }
      />

      {/* Inventory Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#64748B]">Total Stock Units</span>
            <p className="mt-1 text-2xl font-bold text-[#1F2937] tabular-nums">
              {formatNumber(summary.totalStockUnits)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#232F3E] flex items-center justify-center">
            <Boxes className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#64748B]">In-Stock SKUs</span>
            <p className="mt-1 text-2xl font-bold text-[#16A34A] tabular-nums">
              {formatNumber(summary.inStockProducts)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#16A34A] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <Link
          to="/low-stock"
          className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex items-center justify-between hover:border-amber-300 transition-colors"
        >
          <div>
            <span className="text-xs text-[#64748B]">Low-Stock Alerts (Total)</span>
            <p className="mt-1 text-2xl font-bold text-[#D97706] tabular-nums">
              {formatNumber(summary.lowStockProducts)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-[#D97706] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
        </Link>

        <Link
          to="/low-stock?stockStatus=out_of_stock"
          className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex items-center justify-between hover:border-red-300 transition-colors"
        >
          <div>
            <span className="text-xs text-[#64748B]">Out-of-Stock SKUs</span>
            <p className="mt-1 text-2xl font-bold text-[#DC2626] tabular-nums">
              {formatNumber(summary.outOfStockProducts)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-red-50 text-[#DC2626] flex items-center justify-center">
            <XCircle className="w-5 h-5" aria-hidden="true" />
          </div>
        </Link>
      </div>

      {/* Recently Updated Inventory */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#1F2937]">Recently Updated Inventory</h2>
            <p className="text-xs text-[#64748B]">Latest stock quantities and reorder thresholds</p>
          </div>
          {hasRole('admin', 'inventory_manager', 'viewer') && (
            <Link
              to="/stock-movements"
              className="text-xs font-semibold text-[#232F3E] hover:text-[#FF9900]"
            >
              View Movement History
            </Link>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-slate-50 text-[#64748B] font-semibold">
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Available Qty</th>
                <th className="py-3 px-4 text-right">Reorder Level</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Updated</th>
                {canMutate && <th className="py-3 px-4 text-right">Quick Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {(overview?.recentlyUpdatedProducts || []).map((prod) => (
                <tr key={prod._id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-[#1F2937]">
                    <Link to={`/products/${prod._id}`} className="hover:underline">
                      {prod.name}
                    </Link>
                  </td>
                  <td className="py-3 px-4 font-mono-num text-[#64748B]">{prod.SKU}</td>
                  <td className="py-3 px-4 text-[#37475A]">
                    {prod.categoryId?.categoryName || '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums">{prod.quantity}</td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#64748B]">
                    {prod.reorderLevel}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={prod.stockStatus} />
                  </td>
                  <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                    {formatDateTime(prod.updatedAt)}
                  </td>
                  {canMutate && (
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openOperation('receive', prod._id)}
                        className="px-2.5 py-1 rounded-md border border-[#E5E7EB] bg-white hover:bg-slate-100 text-[11px] font-semibold text-[#232F3E] whitespace-nowrap"
                      >
                        Receive
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inventory Operation Modal */}
      <Modal
        isOpen={Boolean(opModal)}
        onClose={() => setOpModal(null)}
        title={
          opModal === 'receive'
            ? 'Receive Stock Shipment'
            : opModal === 'adjust'
            ? 'Inventory Stock Adjustment'
            : 'Issue Authorized Stock'
        }
        subtitle="Every inventory modification records an immutable audit trail entry."
      >
        <form onSubmit={handleOperationSubmit} className="space-y-4">
          <div>
            <label htmlFor="inv-prod" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Product *
            </label>
            <select
              id="inv-prod"
              required
              value={opForm.productId}
              onChange={(e) => setOpForm({ ...opForm, productId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
            >
              <option value="">Select product</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.SKU}) — Available: {p.quantity}
                </option>
              ))}
            </select>
          </div>

          {selectedProduct && (
            <div className="px-3 py-2.5 rounded-lg bg-slate-50 border border-[#E5E7EB] flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Current Available Quantity</span>
              <span className="font-bold text-[#1F2937] tabular-nums">
                {selectedProduct.quantity} units
              </span>
            </div>
          )}

          {opModal === 'adjust' && (
            <div>
              <label htmlFor="inv-adj-type" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Adjustment Type *
              </label>
              <select
                id="inv-adj-type"
                value={opForm.adjustmentType}
                onChange={(e) => setOpForm({ ...opForm, adjustmentType: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
              >
                <option value="INCREASE">Increase (+)</option>
                <option value="DECREASE">Decrease (-)</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="inv-qty" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Quantity *
              </label>
              <input
                id="inv-qty"
                type="number"
                min="1"
                step="1"
                required
                value={opForm.quantity}
                onChange={(e) => setOpForm({ ...opForm, quantity: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="inv-ref" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Reference ID (PO / Ticket)
              </label>
              <input
                id="inv-ref"
                type="text"
                value={opForm.referenceId}
                onChange={(e) => setOpForm({ ...opForm, referenceId: e.target.value })}
                placeholder="e.g. PO-2026-441"
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#E5E7EB] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label htmlFor="inv-reason" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Reason / Audit Note *
            </label>
            <textarea
              id="inv-reason"
              rows={2}
              required
              value={opForm.reason}
              onChange={(e) => setOpForm({ ...opForm, reason: e.target.value })}
              placeholder="Explain why stock is changing..."
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setOpModal(null)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E5E7EB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-[#FF9900] text-[#232F3E] disabled:opacity-50"
            >
              {submitting ? 'Processing...' : 'Confirm Operation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
