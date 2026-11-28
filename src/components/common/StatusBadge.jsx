import { CheckCircle2, AlertTriangle, XCircle, Clock, Truck, PackageCheck, Ban } from 'lucide-react';

const STATUS_STYLES = {
  // Stock statuses
  IN_STOCK: {
    label: 'In Stock',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  LOW_STOCK: {
    label: 'Low Stock',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: AlertTriangle,
  },
  OUT_OF_STOCK: {
    label: 'Out of Stock',
    classes: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
  // Order statuses
  CREATED: {
    label: 'Pending',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: Clock,
  },
  CONFIRMED: {
    label: 'Confirmed',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: CheckCircle2,
  },
  PROCESSING: {
    label: 'Processing',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Truck,
  },
  COMPLETED: {
    label: 'Completed',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: PackageCheck,
  },
  CANCELLED: {
    label: 'Cancelled',
    classes: 'bg-red-50 text-red-700 border-red-200',
    icon: Ban,
  },
  // Movement types
  RECEIPT: {
    label: 'Receipt',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  ADJUSTMENT_INCREASE: {
    label: 'Adjust (+)',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: CheckCircle2,
  },
  ADJUSTMENT_DECREASE: {
    label: 'Adjust (-)',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: AlertTriangle,
  },
  ISSUE: {
    label: 'Issue',
    classes: 'bg-orange-50 text-orange-700 border-orange-200',
    icon: Truck,
  },
  ORDER_DEDUCTION: {
    label: 'Order Deduct',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: Truck,
  },
  ORDER_RESTORATION: {
    label: 'Order Restore',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  // Generic active/inactive
  ACTIVE: {
    label: 'Active',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  INACTIVE: {
    label: 'Inactive',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: Ban,
  },
};

export default function StatusBadge({ status, customLabel }) {
  const cfg = STATUS_STYLES[status] || {
    label: customLabel || status || 'Unknown',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: Clock,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${cfg.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{customLabel || cfg.label}</span>
    </span>
  );
}
