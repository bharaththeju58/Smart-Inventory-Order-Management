import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Edit3,
  Power,
  Eye,
} from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApp } from '../../context/AppContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import Modal from '../../components/common/Modal.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import ProductImage from '../../components/common/ProductImage.jsx';
import { formatCurrency, formatNumber, getErrorMessage } from '../../utils/formatters.js';

const PRESET_IMAGES = [
  { label: 'Electronics', url: '/src/assets/images/prod_electronics_headphones_1795686840643.jpg' },
  { label: 'Home Appliances', url: '/src/assets/images/prod_home_appliance_1795686841995.jpg' },
  { label: 'Office Supplies', url: '/src/assets/images/prod_office_supplies_1795686841336.jpg' },
  { label: 'Accessories', url: '/src/assets/images/prod_accessories_pack_1795686843527.jpg' },
  { label: 'Grocery', url: '/src/assets/images/prod_grocery_pantry_1795686843226.jpg' },
];

const INITIAL_FORM = {
  name: '',
  SKU: '',
  description: '',
  image: PRESET_IMAGES[0].url,
  categoryId: '',
  supplierId: '',
  price: '',
  quantity: '0',
  reorderLevel: '10',
};

export default function ProductsPage() {
  const { hasRole } = useAuth();
  const { refreshLowStockAlerts } = useApp();
  const [searchParams] = useSearchParams();
  const canManage = hasRole('admin', 'inventory_manager');

  const [viewMode, setViewMode] = useState('grid');
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryId, setCategoryId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearch(q);
  }, [searchParams]);

  const loadFilters = useCallback(async () => {
    try {
      const [catRes, supRes] = await Promise.all([
        api.get('/categories', { params: { isActive: 'true' } }),
        api.get('/suppliers', { params: { isActive: 'true' } }),
      ]);
      setCategories(catRes.data.data || []);
      setSuppliers(supRes.data.data || []);
    } catch {
      // handled on main load
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', {
        params: {
          page,
          limit: 12,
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
      toast.error(getErrorMessage(err, 'Failed to load products.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId, supplierId, stockStatus, sort]);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...INITIAL_FORM,
      categoryId: categories[0]?._id || '',
      supplierId: suppliers[0]?._id || '',
    });
    setModalOpen(true);
  };

  const openEditModal = (prod) => {
    setEditingProduct(prod);
    setForm({
      name: prod.name || '',
      SKU: prod.SKU || '',
      description: prod.description || '',
      image: prod.image || PRESET_IMAGES[0].url,
      categoryId: prod.categoryId?._id || prod.categoryId || '',
      supplierId: prod.supplierId?._id || prod.supplierId || '',
      price: String(prod.price ?? ''),
      quantity: String(prod.quantity ?? 0),
      reorderLevel: String(prod.reorderLevel ?? 10),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.SKU.trim() || !form.categoryId || !form.supplierId) {
      toast.error('Name, SKU, Category, and Supplier are required.');
      return;
    }
    const numPrice = Number(form.price);
    const numQty = Number(form.quantity);
    const numReorder = Number(form.reorderLevel);

    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      toast.error('Selling price must be greater than zero.');
      return;
    }
    if (!editingProduct && (!Number.isInteger(numQty) || numQty < 0)) {
      toast.error('Initial quantity must be a whole number >= 0.');
      return;
    }
    if (!Number.isInteger(numReorder) || numReorder < 0) {
      toast.error('Reorder level must be a whole number >= 0.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        SKU: form.SKU.trim().toUpperCase(),
        description: form.description.trim(),
        image: form.image.trim(),
        categoryId: form.categoryId,
        supplierId: form.supplierId,
        price: numPrice,
        reorderLevel: numReorder,
        ...(editingProduct ? {} : { quantity: numQty }),
      };

      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, payload);
        toast.success('Product updated successfully.');
      } else {
        await api.post('/products', payload);
        toast.success('Product created successfully.');
      }
      setModalOpen(false);
      await loadProducts();
      refreshLowStockAlerts();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save product.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (prod) => {
    try {
      await api.patch(`/products/${prod._id}/status`, { isActive: !prod.isActive });
      toast.success(`Product ${!prod.isActive ? 'activated' : 'deactivated'}.`);
      await loadProducts();
      refreshLowStockAlerts();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update product status.'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Catalog"
        description="Browse, search, and manage SKUs, supplier sourcing, pricing, and stock thresholds."
        breadcrumbs={[{ label: 'Products' }]}
        actions={
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7EB] rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'grid' ? 'bg-[#232F3E] text-white' : 'text-[#64748B] hover:text-[#1F2937]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'table' ? 'bg-[#232F3E] text-white' : 'text-[#64748B] hover:text-[#1F2937]'
                }`}
              >
                <List className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {canManage && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Product</span>
              </button>
            )}
          </div>
        }
      />

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="prod-search" className="sr-only">
            Search products
          </label>
          <input
            id="prod-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, SKU, or description..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
          />
        </div>

        <div>
          <label htmlFor="prod-cat-filter" className="sr-only">
            Filter by category
          </label>
          <select
            id="prod-cat-filter"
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
          <label htmlFor="prod-sup-filter" className="sr-only">
            Filter by supplier
          </label>
          <select
            id="prod-sup-filter"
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

        <div className="flex gap-2">
          <label htmlFor="prod-stock-filter" className="sr-only">
            Stock status
          </label>
          <select
            id="prod-stock-filter"
            value={stockStatus}
            onChange={(e) => {
              setStockStatus(e.target.value);
              setPage(1);
            }}
            className="w-1/2 px-2.5 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="">All Stock</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>

          <label htmlFor="prod-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="prod-sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="w-1/2 px-2.5 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
          >
            <option value="newest">Newest</option>
            <option value="name_asc">Name (A-Z)</option>
            <option value="price_asc">Price (Low-High)</option>
            <option value="price_desc">Price (High-Low)</option>
            <option value="quantity_asc">Qty (Low-High)</option>
            <option value="quantity_desc">Qty (High-Low)</option>
          </select>
        </div>
      </div>

      {/* Product List */}
      {loading ? (
        <LoadingState rows={6} label="Loading product catalog..." />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products match your filters"
          description="Try clearing filters or add a new SKU to the catalog."
          action={
            canManage && (
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2 rounded-lg bg-[#FF9900] text-[#232F3E] text-xs font-bold"
              >
                Add Product
              </button>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {products.map((prod) => (
              <div
                key={prod._id}
                className={`bg-white rounded-xl border border-[#E5E7EB] overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md ${
                  !prod.isActive ? 'opacity-65' : ''
                }`}
              >
                <div>
                  <Link to={`/products/${prod._id}`} className="block aspect-[4/3] bg-slate-50 overflow-hidden">
                    <ProductImage
                      src={prod.image}
                      alt={prod.name}
                      className="w-full h-full border-0 rounded-none"
                    />
                  </Link>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                      <span>{prod.categoryId?.categoryName || 'Uncategorized'}</span>
                      <span className="font-mono-num">{prod.SKU}</span>
                    </div>
                    <Link
                      to={`/products/${prod._id}`}
                      className="mt-1.5 block text-sm font-bold text-[#1F2937] hover:text-[#232F3E] line-clamp-2"
                    >
                      {prod.name}
                    </Link>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-base font-bold text-[#1F2937] tabular-nums">
                        {formatCurrency(prod.price)}
                      </span>
                      <StatusBadge status={prod.stockStatus} />
                    </div>
                    <p className="mt-1.5 text-xs text-[#64748B] tabular-nums">
                      Available: <strong className="text-[#1F2937]">{formatNumber(prod.quantity)}</strong> units
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 bg-slate-50 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                  <Link
                    to={`/products/${prod._id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#232F3E] hover:text-[#FF9900]"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View Details</span>
                  </Link>

                  {canManage && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(prod)}
                        aria-label={`Edit ${prod.name}`}
                        className="p-1.5 rounded-lg border border-[#E5E7EB] bg-white text-[#37475A] hover:bg-slate-100"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(prod)}
                        aria-label={`${prod.isActive ? 'Deactivate' : 'Activate'} ${prod.name}`}
                        className="p-1.5 rounded-lg border border-[#E5E7EB] bg-white text-[#37475A] hover:bg-slate-100"
                      >
                        <Power className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        </>
      ) : (
        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-slate-50 text-[11px] font-semibold text-[#64748B]">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Quantity</th>
                  <th className="py-3 px-4">Stock Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {products.map((prod) => (
                  <tr key={prod._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <ProductImage src={prod.image} alt={prod.name} className="w-10 h-10 rounded-lg" />
                        <div>
                          <Link
                            to={`/products/${prod._id}`}
                            className="font-semibold text-[#1F2937] hover:underline"
                          >
                            {prod.name}
                          </Link>
                          {!prod.isActive && (
                            <span className="ml-2 text-[11px] text-[#DC2626] font-medium">(Inactive)</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-num text-[#64748B]">{prod.SKU}</td>
                    <td className="py-3 px-4 text-[#37475A]">{prod.categoryId?.categoryName || '—'}</td>
                    <td className="py-3 px-4 text-[#37475A]">{prod.supplierId?.supplierName || '—'}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {formatCurrency(prod.price)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {formatNumber(prod.quantity)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={prod.stockStatus} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/products/${prod._id}`}
                          aria-label={`View ${prod.name}`}
                          className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(prod)}
                              aria-label={`Edit ${prod.name}`}
                              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-100"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(prod)}
                              aria-label={`${prod.isActive ? 'Deactivate' : 'Activate'} ${prod.name}`}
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
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
        subtitle={
          editingProduct
            ? 'Stock quantity is modified exclusively through Inventory Operations.'
            : 'Enter SKU, pricing, supplier, and initial stock threshold.'
        }
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-name" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Product Name *
              </label>
              <input
                id="pf-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="pf-sku" className="block text-xs font-semibold text-[#1F2937] mb-1">
                SKU (Unique) *
              </label>
              <input
                id="pf-sku"
                type="text"
                required
                value={form.SKU}
                onChange={(e) => setForm({ ...form, SKU: e.target.value.toUpperCase() })}
                placeholder="e.g. ELC-HD-105"
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#E5E7EB] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-cat" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Category *
              </label>
              <select
                id="pf-cat"
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.categoryName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pf-sup" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Supplier *
              </label>
              <select
                id="pf-sup"
                required
                value={form.supplierId}
                onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
              >
                <option value="">Select supplier</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.supplierName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pf-price" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Selling Price ($) *
              </label>
              <input
                id="pf-price"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg tabular-nums"
              />
            </div>

            {!editingProduct && (
              <div>
                <label htmlFor="pf-qty" className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Opening Quantity
                </label>
                <input
                  id="pf-qty"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg tabular-nums"
                />
              </div>
            )}

            <div>
              <label htmlFor="pf-reorder" className="block text-xs font-semibold text-[#1F2937] mb-1">
                Reorder Level
              </label>
              <input
                id="pf-reorder"
                type="number"
                min="0"
                step="1"
                required
                value={form.reorderLevel}
                onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pf-img-preset" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Product Image Preset or Custom URL
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                id="pf-img-preset"
                value={PRESET_IMAGES.some((p) => p.url === form.image) ? form.image : ''}
                onChange={(e) => e.target.value && setForm({ ...form, image: e.target.value })}
                className="px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
              >
                <option value="">Custom Image Path / URL</option>
                {PRESET_IMAGES.map((p) => (
                  <option key={p.url} value={p.url}>
                    {p.label} Studio Photo
                  </option>
                ))}
              </select>
              <input
                type="text"
                aria-label="Custom product image URL"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="/src/assets/images/..."
                className="px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pf-desc" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Description
            </label>
            <textarea
              id="pf-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
