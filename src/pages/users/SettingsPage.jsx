import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { formatDateTime, formatRoleLabel } from '../../utils/formatters.js';

const PERMISSIONS_MATRIX = {
  admin: [
    'Full access to dashboard, reports, and audit history',
    'Create, update, and deactivate user accounts and roles',
    'Manage products, categories, and suppliers',
    'Receive, adjust, and issue warehouse inventory',
    'Create, confirm, process, complete, and cancel customer orders',
  ],
  inventory_manager: [
    'Manage products, categories, and suppliers',
    'Receive stock shipments, adjust stock counts, and issue authorized stock',
    'View full stock movement audit history and low-stock alerts',
    'Advance confirmed orders through processing and completion',
  ],
  sales_employee: [
    'Search product catalog and real-time stock availability',
    'Create customer orders and submit for stock validation',
    'Confirm pending orders, update fulfillment statuses, and cancel eligible orders',
    'View sales and order performance reports',
  ],
  viewer: [
    'Read-only access to products, inventory levels, and low-stock alerts',
    'View customer orders, stock movement logs, and analytical reports',
    'Blocked from creating, modifying, confirming, cancelling, or adjusting records',
  ],
};

export default function SettingsPage() {
  const { user } = useAuth();
  const permissions = PERMISSIONS_MATRIX[user?.role] || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account Settings & Permissions"
        description="Review your authenticated profile and server-enforced role capabilities."
        breadcrumbs={[{ label: 'Settings' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1F2937]">Profile Details</h2>
            <StatusBadge status={user?.isActive ? 'ACTIVE' : 'INACTIVE'} />
          </div>
          <dl className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-[#E5E7EB]">
              <dt className="text-[#64748B]">Full Name</dt>
              <dd className="font-semibold text-[#1F2937]">{user?.name}</dd>
            </div>
            <div className="flex justify-between py-2 border-b border-[#E5E7EB]">
              <dt className="text-[#64748B]">Email Address</dt>
              <dd className="font-semibold text-[#1F2937]">{user?.email}</dd>
            </div>
            <div className="flex justify-between py-2 border-b border-[#E5E7EB]">
              <dt className="text-[#64748B]">Assigned Role</dt>
              <dd className="font-bold text-[#232F3E]">{formatRoleLabel(user?.role)}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-[#64748B]">Member Since</dt>
              <dd className="text-[#1F2937]">{formatDateTime(user?.createdAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#16A34A]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#1F2937]">
              Effective Permissions ({formatRoleLabel(user?.role)})
            </h2>
          </div>
          <ul className="space-y-2.5 text-xs text-[#37475A]">
            {permissions.map((perm, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#FF9900] shrink-0" />
                <span>{perm}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
