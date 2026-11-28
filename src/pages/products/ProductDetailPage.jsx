import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Boxes, Truck, FolderTree } from 'lucide-react';
import api from '../../services/api.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import ProductImage from '../../components/common/ProductImage.jsx';
import { formatCurrency, formatDateTime, formatNumber, getErrorMessage } from '../../utils/formatters.js';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [prodRes, movRes] = await Promise.all([
          api.get(`/products/${id}`),
          api.get('/inventory/movements', { params: { productId: id, limit: 10 } }).catch(() => ({ data: { data: [] } })),
        ]);
        setProduct(prodRes.data.data);
        setMovements(movRes.data.data || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load product details.'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <LoadingState rows={6} label="Loading product details..." />;
  if (error || !product) {
    return (
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-8 text-center">
        <p className="text-sm text-[#DC2626] font-medium">{error || 'Product not found'}</p>
        <Link to="/products" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#232F3E]">
          <ArrowLeft className="w-4 h-4" /> Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={product.name}
        description={`SKU ${product.SKU} · Last updated ${formatDateTime(product.updatedAt)}`}
        breadcrumbs={[
          { label: 'Products', to: '/products' },
          { label: product.SKU },
        ]}
        actions={
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#1F2937] hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Catalog</span>
          </Link>
        }
      />

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <ProductImage src={product.image} alt={product.name} className="w-full aspect-[4/3] rounded-xl" />
        </div>

        <div className="md:col-span-2 space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={product.stockStatus} />
            <StatusBadge status={product.isActive ? 'ACTIVE' : 'INACTIVE'} />
            <span className="text-xs font-mono-num text-[#64748B]">SKU: {product.SKU}</span>
          </div>

          <p className="text-sm text-[#37475A] leading-relaxed">
            {product.description || 'No product description provided.'}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#E5E7EB]">
            <div>
              <span className="text-xs text-[#64748B] block">Selling Price</span>
              <span className="text-lg font-bold text-[#1F2937] tabular-nums">
                {formatCurrency(product.price)}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#64748B] block">Available Stock</span>
              <span className="text-lg font-bold text-[#1F2937] tabular-nums">
                {formatNumber(product.quantity)}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#64748B] block">Reorder Level</span>
              <span className="text-lg font-bold text-[#1F2937] tabular-nums">
                {formatNumber(product.reorderLevel)}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#64748B] block">Stock Value</span>
              <span className="text-lg font-bold text-[#16A34A] tabular-nums">
                {formatCurrency(product.price * product.quantity)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E5E7EB] text-xs">
            <div className="flex items-center gap-2.5">
              <FolderTree className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              <div>
                <span className="text-[#64748B] block">Category</span>
                <span className="font-semibold text-[#1F2937]">
                  {product.categoryId?.categoryName || 'N/A'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              <div>
                <span className="text-[#64748B] block">Supplier</span>
                {product.supplierId?._id ? (
                  <Link
                    to={`/suppliers/${product.supplierId._id}`}
                    className="font-semibold text-[#232F3E] hover:underline"
                  >
                    {product.supplierId.supplierName}
                  </Link>
                ) : (
                  <span className="font-semibold text-[#1F2937]">N/A</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Stock Movements for this Product */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Boxes className="w-4 h-4 text-[#37475A]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#1F2937]">Product Stock Movement History</h2>
          </div>
        </div>
        {movements.length === 0 ? (
          <p className="text-xs text-[#64748B] py-6 text-center">No stock movements recorded for this product.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#64748B]">
                  <th className="py-2 pr-3">Date & Time</th>
                  <th className="py-2 px-3">Movement Type</th>
                  <th className="py-2 px-3 text-right">Previous</th>
                  <th className="py-2 px-3 text-right">Changed</th>
                  <th className="py-2 px-3 text-right">New Qty</th>
                  <th className="py-2 px-3">Reference</th>
                  <th className="py-2 px-3">Reason</th>
                  <th className="py-2 pl-3">Updated By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {movements.map((mv) => (
                  <tr key={mv._id}>
                    <td className="py-2.5 pr-3 text-[#64748B] whitespace-nowrap">
                      {formatDateTime(mv.createdAt)}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={mv.movementType} />
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{mv.previousQuantity}</td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{mv.quantity}</td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums">{mv.newQuantity}</td>
                    <td className="py-2.5 px-3 font-mono-num text-[#64748B]">{mv.referenceId || '—'}</td>
                    <td className="py-2.5 px-3 text-[#1F2937]">{mv.reason}</td>
                    <td className="py-2.5 pl-3 text-[#37475A]">{mv.updatedBy?.name || 'System'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
