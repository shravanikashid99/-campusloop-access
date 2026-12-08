export function Footer() {
  return (
    <footer className="mt-12 border-t-2 border-slate-900 bg-white print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-slate-600">
        <p className="font-medium">
          Campus Loop — Closed-loop campus facility reporting with voice triage
          and reporter-verified closure.
        </p>
        <span className="rounded-full border border-slate-900 bg-lime-200 px-2.5 py-0.5 font-bold text-slate-950">
          Demo mode
        </span>
      </div>
    </footer>
  );
}
