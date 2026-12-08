export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
      <div className="h-4 w-full max-w-md animate-pulse rounded bg-slate-100" />
      <div className="grid gap-4 pt-2 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
      </div>
      <span className="sr-only">Loading Campus Loop...</span>
    </div>
  );
}
