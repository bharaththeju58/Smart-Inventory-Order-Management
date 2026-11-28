import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function Breadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B] mb-2">
      <Link to="/" className="hover:text-[#232F3E] transition-colors">
        Home
      </Link>
      {items.map((item, idx) => (
        <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          {item.to ? (
            <Link to={item.to} className="hover:text-[#232F3E] transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-[#1F2937] font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
