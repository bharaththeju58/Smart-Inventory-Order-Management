import { useState } from 'react';
import { Package } from 'lucide-react';

export default function ProductImage({ src, alt, className = 'w-12 h-12 rounded-lg' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-slate-100 border border-[#E5E7EB] flex items-center justify-center text-[#64748B] shrink-0`}
        aria-label={alt || 'Product placeholder'}
      >
        <Package className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || 'Product image'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover bg-slate-50 border border-[#E5E7EB] shrink-0`}
    />
  );
}
