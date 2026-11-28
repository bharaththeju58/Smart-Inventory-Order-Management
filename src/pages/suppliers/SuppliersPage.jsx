import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Plus, Search, Edit3, Power, Eye } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Modal from '../../components/common/Modal.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { formatNumber, getErrorMessage } from '../../utils/formatters.js';

const EMPTY_SUPPLIER = {
  supplierName: '',
  email: '',
  phone: '',
  address: '',
  description: '',
};

export default function SuppliersPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'inventory_manager');
  const [searchParams] = useSearchParams();

  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SUPPLIER);
  const [saving, setSaving] = useState(false);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/suppliers', {
        params: {
          search: search.trim() || undefined,
          isActive: statusFilter || undefined,
        },
      });
      setSuppliers(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load suppliers.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_SUPPLIER);
    setModalOpen(true);
  };

  const openEdit = (sup) => {
    setEditing(sup);
    setForm({
      supplierName: sup.supplierName,
      email: sup.email,
      phone: sup.phone,
      address: sup.address,
      description: sup.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/suppliers/${editing._id}`, form);
        toast.success('Supplier updated successfully.');
      } else {
        await api.post('/suppliers', form);
        toast.success('Supplier created successfully.');
      }
      setModalOpen(false);
      await loadSuppliers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save supplier.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (sup) => {
    try {
      await api.patch(`/suppliers/${sup._id}/status`, { isActive: !sup.isActive });
      toast.success(`Supplier ${!sup.isActive ? 'activated' : 'deactivated'}.`);
      await loadSuppliers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to change supplier status.'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Supplier Directory"
        description="Manage vendor contacts, fulfillment lead relationships, and supplied SKU stock."
        breadcrumbs={[{ label: 'Suppliers' }]}
        actions={
          canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] text-xs font-bold whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Supplier</span>
            </button>
          )
        }
      />

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="sup-search" className="sr-only">
            Search suppliers
          </label>
          <input
            id="sup-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by supplier name, email, phone, or address..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
          />
        </div>
        <label htmlFor="sup-status" className="sr-only">
          Filter by status
        </label>
        <select
          id="sup-status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </div>

      {loading ? (
        <LoadingState rows={5} label="Loading suppliers..." />
      ) : suppliers.length === 0 ? (
        <EmptyState title="No suppliers found" description="Add a supplier to link incoming stock." />
      ) : (
        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-slate-50 text-[11px] font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4 text-right">Products</th>
                  <th className="py-3 px-4 text-right">Total Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {suppliers.map((sup) => (
                  <tr key={sup._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <Link
                        to={`/suppliers/${sup._id}`}
                        className="font-semibold text-[#1F2937] hover:underline"
                      >
                        {sup.supplierName}
                      </Link>
                      <p className="text-[11px] text-[#64748B] truncate max-w-xs">{sup.address}</p>
                    </td>
                    <td className="py-3 px-4 text-[#37475A]">{sup.email}</td>
                    <td className="py-3 px-4 font-mono-num text-[#37475A] whitespace-nowrap">
                      {sup.phone}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {formatNumber(sup.productCount)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatNumber(sup.totalStockUnits)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={sup.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/suppliers/${sup._id}`}
                          aria-label={`View ${sup.supplierName}`}
                          className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(sup)}
                              aria-label={`Edit ${sup.supplierName}`}
                              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-100"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(sup)}
                              aria-label={`${sup.isActive ? 'Deactivate' : 'Activate'} ${sup.supplierName}`}
                              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-100"
                            >
                              <Power className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Supplier' : 'Add Supplier'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="sf-name" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Supplier Name *
            </label>
            <input
              id="sf-name"
              type="text"
              required
              value={form.supplierName}
              onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sf-email" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Email *
              </label>
              <input
                id="sf-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="sf-phone" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Phone *
              </label>
              <input
                id="sf-phone"
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
              />
            </div>
          </div>
          <div>
            <label htmlFor="sf-addr" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Address *
            </label>
            <input
              id="sf-addr"
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="sf-desc" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Description
            </label>
            <textarea
              id="sf-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E5E7EB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-[#FF9900] text-[#232F3E]"
            >
              {saving ? 'Saving...' : 'Save Supplier'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
