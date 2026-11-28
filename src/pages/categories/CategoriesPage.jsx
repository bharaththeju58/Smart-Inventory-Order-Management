import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Search, Edit3, Power, Eye } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Modal from '../../components/common/Modal.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { formatDate, formatNumber, getErrorMessage } from '../../utils/formatters.js';

export default function CategoriesPage() {
  const { hasRole } = useAuth();
  const canManage = hasRole('admin', 'inventory_manager');

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ categoryName: '', description: '' });
  const [saving, setSaving] = useState(false);

  const [detailCat, setDetailCat] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/categories', {
        params: { search: search.trim() || undefined },
      });
      setCategories(data.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load categories.'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm({ categoryName: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({ categoryName: cat.categoryName, description: cat.description || '' });
    setModalOpen(true);
  };

  const viewCategory = async (cat) => {
    try {
      const { data } = await api.get(`/categories/${cat._id}`);
      setDetailCat(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load category details.'));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.categoryName.trim().length < 2) {
      toast.error('Category name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/categories/${editing._id}`, form);
        toast.success('Category updated successfully.');
      } else {
        await api.post('/categories', form);
        toast.success('Category created successfully.');
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save category.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (cat) => {
    try {
      await api.patch(`/categories/${cat._id}/status`, { isActive: !cat.isActive });
      toast.success(`Category ${!cat.isActive ? 'activated' : 'deactivated'}.`);
      await loadCategories();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to change category status.'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Categories"
        description="Organize your catalog into structured classifications with active-product protection."
        breadcrumbs={[{ label: 'Categories' }]}
        actions={
          canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] text-xs font-bold whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Category</span>
            </button>
          )
        }
      />

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4">
        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="cat-search" className="sr-only">
            Search categories
          </label>
          <input
            id="cat-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories by name or description..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState rows={5} label="Loading categories..." />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories found" description="Create a category to classify products." />
      ) : (
        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-slate-50 text-[11px] font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Category Name</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Products</th>
                  <th className="py-3 px-4 text-right">Total Units</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {categories.map((cat) => (
                  <tr key={cat._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-[#1F2937]">{cat.categoryName}</td>
                    <td className="py-3 px-4 text-[#64748B] max-w-xs truncate">
                      {cat.description || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {formatNumber(cat.productCount)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatNumber(cat.totalStock)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={cat.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                      {formatDate(cat.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => viewCategory(cat)}
                          aria-label={`View ${cat.categoryName}`}
                          className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(cat)}
                              aria-label={`Edit ${cat.categoryName}`}
                              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-100"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(cat)}
                              aria-label={`${cat.isActive ? 'Deactivate' : 'Activate'} ${cat.categoryName}`}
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
        title={editing ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="cf-name" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Category Name *
            </label>
            <input
              id="cf-name"
              type="text"
              required
              value={form.categoryName}
              onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="cf-desc" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Description
            </label>
            <textarea
              id="cf-desc"
              rows={3}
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
              {saving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(detailCat)}
        onClose={() => setDetailCat(null)}
        title={detailCat?.categoryName || 'Category'}
        subtitle={detailCat?.description}
      >
        {detailCat && (
          <div className="space-y-3">
            <p className="text-xs text-[#64748B]">
              Associated products ({detailCat.productCount}):
            </p>
            {detailCat.products?.length ? (
              <div className="divide-y divide-[#E5E7EB] max-h-64 overflow-y-auto">
                {detailCat.products.map((p) => (
                  <div key={p._id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#1F2937]">{p.name}</p>
                      <p className="font-mono-num text-[#64748B]">{p.SKU}</p>
                    </div>
                    <span className="font-semibold tabular-nums">{p.quantity} units</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#64748B] py-4">No products assigned to this category.</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
