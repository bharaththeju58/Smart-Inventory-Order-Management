import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Plus, Trash2, Search, ShoppingCart } from 'lucide-react';
import api from '../../services/api.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import { formatCurrency, getErrorMessage } from '../../utils/formatters.js';

export default function CreateOrderPage() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [lines, setLines] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Stable idempotency key per form session to guard against accidental double-clicks
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `ord-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  useEffect(() => {
    api
      .get('/products', { params: { limit: 100, isActive: 'true' } })
      .then((res) => setProducts(res.data.data || []))
      .catch((err) => toast.error(getErrorMessage(err, 'Failed to load product catalog.')));
  }, []);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.SKU.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const addProductLine = (prod) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.product._id === prod._id);
      if (existing) {
        return prev.map((l) =>
          l.product._id === prod._id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { product: prod, quantity: 1 }];
    });
  };

  const updateLineQty = (productId, qtyVal) => {
    const qty = Math.max(1, parseInt(qtyVal, 10) || 1);
    setLines((prev) =>
      prev.map((l) => (l.product._id === productId ? { ...l, quantity: qty } : l))
    );
  };

  const removeLine = (productId) => {
    setLines((prev) => prev.filter((l) => l.product._id !== productId));
  };

  const estimatedTotal = useMemo(
    () => lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0),
    [lines]
  );

  const totalUnits = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity, 0),
    [lines]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim() || !deliveryAddress.trim()) {
      toast.error('Please fill in all customer delivery details.');
      return;
    }
    if (lines.length === 0) {
      toast.error('Please add at least one product to the order.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        idempotencyKey,
        items: lines.map((l) => ({
          productId: l.product._id,
          quantity: l.quantity,
        })),
      });
      toast.success('Order created in Pending state. Confirm the order to validate and allocate stock.');
      navigate(`/orders/${data.data._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create order.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Create Customer Order"
        description="Orders are saved in Pending state first; stock is validated and deducted upon confirmation."
        breadcrumbs={[
          { label: 'Orders', to: '/orders' },
          { label: 'Create Order' },
        ]}
        actions={
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#1F2937]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Orders</span>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 columns: Customer Details + Product Picker */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#1F2937]">Customer Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="co-name" className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Customer Name *
                </label>
                <input
                  id="co-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Horizon Tech Partners"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="co-email" className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Customer Email *
                </label>
                <input
                  id="co-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="orders@company.com"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Customer Phone *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+1 (415) 555-0199"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="co-addr" className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Delivery Address *
                </label>
                <input
                  id="co-addr"
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Street, City, State, ZIP"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#1F2937]">Add Order Items</h2>
                <p className="text-xs text-[#64748B]">Search active SKUs and check live stock availability</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <label htmlFor="co-prod-search" className="sr-only">
                  Search products to add
                </label>
                <input
                  id="co-prod-search"
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Filter catalog..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-[#E5E7EB] rounded-lg"
                />
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto border border-[#E5E7EB] rounded-lg divide-y divide-[#E5E7EB]">
              {filteredProducts.map((prod) => (
                <div
                  key={prod._id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#1F2937] truncate">{prod.name}</p>
                    <p className="text-[11px] text-[#64748B] font-mono-num">
                      {prod.SKU} · {formatCurrency(prod.price)} ·{' '}
                      <span className={prod.quantity === 0 ? 'text-[#DC2626] font-semibold' : ''}>
                        {prod.quantity} in stock
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addProductLine(prod)}
                    aria-label={`Add ${prod.name} to order`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#232F3E] hover:bg-[#37475A] text-white text-[11px] font-semibold shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Selected Order Items Table */}
            {lines.length > 0 && (
              <div className="pt-2">
                <h3 className="text-xs font-bold text-[#1F2937] mb-2">Selected Items</h3>
                <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-[#E5E7EB] text-[#64748B]">
                        <th className="py-2 px-3">Product</th>
                        <th className="py-2 px-3 text-right">Available</th>
                        <th className="py-2 px-3 text-right">Unit Price</th>
                        <th className="py-2 px-3 text-right">Qty</th>
                        <th className="py-2 px-3 text-right">Line Total</th>
                        <th className="py-2 px-3 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {lines.map((l) => {
                        const overStock = l.quantity > l.product.quantity;
                        return (
                          <tr key={l.product._id}>
                            <td className="py-2.5 px-3">
                              <p className="font-semibold text-[#1F2937]">{l.product.name}</p>
                              <p className="text-[11px] font-mono-num text-[#64748B]">
                                {l.product.SKU}
                              </p>
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right tabular-nums ${
                                overStock ? 'text-[#DC2626] font-bold' : 'text-[#64748B]'
                              }`}
                            >
                              {l.product.quantity}
                            </td>
                            <td className="py-2.5 px-3 text-right tabular-nums">
                              {formatCurrency(l.product.price)}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                min="1"
                                step="1"
                                aria-label={`Quantity for ${l.product.name}`}
                                value={l.quantity}
                                onChange={(e) => updateLineQty(l.product._id, e.target.value)}
                                className="w-16 px-2 py-1 text-right border border-[#E5E7EB] rounded tabular-nums"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                              {formatCurrency(l.product.price * l.quantity)}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => removeLine(l.product._id)}
                                aria-label={`Remove ${l.product.name}`}
                                className="p-1 text-[#DC2626] hover:bg-red-50 rounded"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right column: Summary */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-4 sticky top-24">
            <h2 className="text-sm font-bold text-[#1F2937]">Order Summary</h2>
            <div className="space-y-2 text-xs border-b border-[#E5E7EB] pb-4">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Distinct SKUs</span>
                <span className="font-semibold tabular-nums">{lines.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Total Units</span>
                <span className="font-semibold tabular-nums">{totalUnits}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Estimated Subtotal</span>
                <span className="font-semibold tabular-nums">{formatCurrency(estimatedTotal)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#1F2937]">Estimated Total</span>
              <span className="text-xl font-bold text-[#1F2937] tabular-nums">
                {formatCurrency(estimatedTotal)}
              </span>
            </div>

            <p className="text-[11px] text-[#64748B]">
              Final unit prices and order totals are verified server-side from MongoDB upon submission.
            </p>

            <button
              type="submit"
              disabled={submitting || lines.length === 0}
              className="w-full py-2.5 px-4 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Creating Order...' : 'Submit Order'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
