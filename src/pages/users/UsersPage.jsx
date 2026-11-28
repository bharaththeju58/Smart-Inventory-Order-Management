import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Search, Edit3, Power } from 'lucide-react';
import api from '../../services/api.js';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import Modal from '../../components/common/Modal.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import { formatDate, formatRoleLabel, getErrorMessage } from '../../utils/formatters.js';

const INITIAL_USER_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'viewer',
};

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(INITIAL_USER_FORM);
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users', {
        params: {
          page,
          limit: 12,
          search: search.trim() || undefined,
          role: roleFilter || undefined,
        },
      });
      setUsers(data.data || []);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreate = () => {
    setEditingUser(null);
    setForm(INITIAL_USER_FORM);
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditingUser(u);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingUser && (!form.password || form.password.length < 8)) {
      toast.error('Password must be at least 8 characters for new users.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        ...(form.password ? { password: form.password } : {}),
      };

      if (editingUser) {
        await api.put(`/users/${editingUser._id}`, payload);
        toast.success('User updated successfully.');
      } else {
        await api.post('/users', payload);
        toast.success('User account created successfully.');
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save user.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (u) => {
    try {
      await api.patch(`/users/${u._id}/status`, { isActive: !u.isActive });
      toast.success(`User ${!u.isActive ? 'activated' : 'deactivated'}.`);
      await loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to update user status.'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User & Role Management"
        description="Administrator control panel for user accounts, role assignments, and account status."
        breadcrumbs={[{ label: 'User Management' }]}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-[#232F3E] text-xs font-bold whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create User</span>
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="usr-search" className="sr-only">
            Search users
          </label>
          <input
            id="usr-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or email..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E5E7EB] rounded-lg"
          />
        </div>
        <label htmlFor="usr-role" className="sr-only">
          Filter by role
        </label>
        <select
          id="usr-role"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs border border-[#E5E7EB] rounded-lg bg-white"
        >
          <option value="">All Roles</option>
          <option value="admin">Administrator</option>
          <option value="inventory_manager">Inventory Manager</option>
          <option value="sales_employee">Sales Employee</option>
          <option value="viewer">Viewer</option>
        </select>
      </div>

      {loading ? (
        <LoadingState rows={5} label="Loading user accounts..." />
      ) : (
        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-[#E5E7EB] text-[#64748B] font-semibold">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-[#1F2937]">{u.name}</td>
                    <td className="py-3 px-4 text-[#37475A]">{u.email}</td>
                    <td className="py-3 px-4 font-medium text-[#232F3E]">
                      {formatRoleLabel(u.role)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={u.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          aria-label={`Edit ${u.name}`}
                          className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(u)}
                          aria-label={`${u.isActive ? 'Deactivate' : 'Activate'} ${u.name}`}
                          className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#37475A] hover:bg-slate-100"
                        >
                          <Power className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? 'Edit User Account' : 'Create New User'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="uf-name" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Full Name *
            </label>
            <input
              id="uf-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="uf-email" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Email Address *
            </label>
            <input
              id="uf-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="uf-role" className="block text-xs font-semibold text-[#1F2937] mb-1">
              Role *
            </label>
            <select
              id="uf-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
            >
              <option value="admin">Administrator</option>
              <option value="inventory_manager">Inventory Manager</option>
              <option value="sales_employee">Sales Employee</option>
              <option value="viewer">Viewer (Read-Only)</option>
            </select>
          </div>
          <div>
            <label htmlFor="uf-pass" className="block text-xs font-semibold text-[#1F2937] mb-1">
              {editingUser ? 'Reset Password (optional)' : 'Initial Password *'}
            </label>
            <input
              id="uf-pass"
              type="password"
              required={!editingUser}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={editingUser ? 'Leave blank to keep existing' : 'Minimum 8 characters'}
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
              {saving ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
