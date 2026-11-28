import Breadcrumb from './Breadcrumb.jsx';

export default function PageHeader({ title, description, breadcrumbs = [], actions = null }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
        <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-[#64748B]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}
