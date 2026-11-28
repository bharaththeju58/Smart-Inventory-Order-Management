export default function LoadingState({ rows = 5, label = 'Loading records...' }) {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] p-5" aria-busy="true" aria-label={label}>
      <div className="space-y-3 animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/4" />
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-10 bg-slate-100 rounded-lg w-full" />
        ))}
      </div>
    </div>
  );
}
