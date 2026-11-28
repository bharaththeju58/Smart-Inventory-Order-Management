import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin } from 'lucide-react';
import api from '../../services/api.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { formatCurrency, formatNumber, getErrorMessage } from '../../utils/formatters.js';

export default function SupplierDetailPage() {
  const { id } = useParams();
  const [supplier, setSupplier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const { data } = await api.get(`/suppliers/${id}`);
        setSupplier(data.data);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load supplier details.'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <LoadingState rows={5} label="Loading supplier details..." />;
  if (error || !supplier) {
    return (
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-8 text-center">
        <p className="text-sm text-[#DC2626]">{error || 'Supplier not found'}</p>
        <Link to="/suppliers" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#232F3E]">
          <ArrowLeft className="w-4 h-4" /> Back to Suppliers
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={supplier.supplierName}
        description={supplier.description || 'Registered supply partner'}
        breadcrumbs={[
          { label: 'Suppliers', to: '/suppliers' },
          { label: supplier.supplierName },
        ]}
        actions={
          <Link
            to="/suppliers"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#1F2937]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Suppliers</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1F2937]">Contact Information</h2>
            <StatusBadge status={supplier.isActive ? 'ACTIVE' : 'INACTIVE'} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#37475A]">
              <Mail className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              <span>{supplier.email}</span>
            </div>
            <div className="flex items-center gap-2 text-[#37475A]">
              <Phone className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              <span className="font-mono-num">{supplier.phone}</span>
            </div>
            <div className="sm:col-span-2 flex items-center gap-2 text-[#37475A]">
              <MapPin className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              <span>{supplier.address}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 flex flex-col justify-between">
          <h2 className="text-sm font-bold text-[#1F2937]">Supply Summary</h2>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <span className="text-xs text-[#64748B] block">Supplied SKUs</span>
              <span className="text-2xl font-bold text-[#1F2937] tabular-nums">
                {formatNumber(supplier.productCount)}
              </span>
            </div>
            <div>
              <span className="text-xs text-[#64748B] block">Units in Stock</span>
              <span className="text-2xl font-bold text-[#16A34A] tabular-nums">
                {formatNumber(supplier.totalStockUnits)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-5">
        <h2 className="text-sm font-bold text-[#1F2937] mb-4">Associated Products</h2>
        {supplier.products?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#64748B]">
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 px-3">SKU</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3 text-right">Price</th>
                  <th className="py-2 px-3 text-right">Stock Qty</th>
                  <th className="py-2 pl-3 text-right">Reorder Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {supplier.products.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-semibold text-[#1F2937]">
                      <Link to={`/products/${p._id}`} className="hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-[#64748B]">{p.SKU}</td>
                    <td className="py-2.5 px-3 text-[#37475A]">
                      {p.categoryId?.categoryName || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums">{p.quantity}</td>
                    <td className="py-2.5 pl-3 text-right tabular-nums">{p.reorderLevel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[#64748B] py-6 text-center">No products linked to this supplier.</p>
        )}
      </div>
    </div>
  );
}
