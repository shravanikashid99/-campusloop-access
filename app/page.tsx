import Link from "next/link";
import {
  ChronicBadge,
  SeverityBadge,
  StatusBadge,
  ZoneBadge,
} from "@/components/StatusBadges";
import { listAssetsWithActiveIssues } from "@/lib/campusRepo";
import { isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return (
      <section className="rounded-xl border border-amber-300 bg-amber-50 p-6">
        <h1 className="text-xl font-bold text-slate-900">Campus Loop</h1>
        <p className="mt-2 text-sm text-slate-700">
          Scan a campus asset QR code to report broken or unsafe facilities—repeat
          reports merge automatically until a reporter verifies the fix.
        </p>
        <div className="mt-4 rounded-lg border border-amber-200 bg-white p-4 text-sm text-slate-800">
          <p className="font-semibold">Supabase setup required</p>
          <p className="mt-1 text-slate-600">
            Add <code className="rounded bg-slate-100 px-1">SUPABASE_URL</code>{" "}
            and{" "}
            <code className="rounded bg-slate-100 px-1">
              SUPABASE_SERVICE_ROLE_KEY
            </code>{" "}
            to <code className="rounded bg-slate-100 px-1">.env.local</code> and
            run <code className="rounded bg-slate-100 px-1">supabase/schema.sql</code>{" "}
            + <code className="rounded bg-slate-100 px-1">supabase/seed.sql</code>.
          </p>
        </div>
      </section>
    );
  }

  const items = await listAssetsWithActiveIssues();

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Campus Loop
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Scan a facility QR code to report broken or unsafe equipment—duplicate
          reports merge into one issue, and only reporters can verify a fix.
        </p>
      </section>

      <section aria-labelledby="assets-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="assets-heading" className="text-lg font-semibold text-slate-900">
            Demo Campus Assets ({items.length})
          </h2>
          <Link
            href="/dashboard"
            className="text-sm font-medium text-teal-700 hover:text-teal-900 hover:underline"
          >
            Open Staff Queue →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {items.map(({ asset, activeIssue }) => (
            <Link
              key={asset.id}
              href={`/asset/${asset.id}`}
              className={`group block rounded-xl border bg-white p-5 shadow-sm transition hover:border-teal-600 hover:shadow ${
                asset.chronic_flag
                  ? "border-rose-300 ring-1 ring-rose-200"
                  : "border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 group-hover:text-teal-800">
                    {asset.name}
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {asset.location}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <ZoneBadge zone={asset.zone_type} />
                  {asset.chronic_flag && <ChronicBadge />}
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                {activeIssue ? (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-800">
                      {activeIssue.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <StatusBadge status={activeIssue.status} />
                      <SeverityBadge severity={activeIssue.severity} />
                      <span className="text-slate-600">
                        {activeIssue.report_count}{" "}
                        {activeIssue.report_count === 1 ? "report" : "reports"}
                      </span>
                      {activeIssue.reopen_count > 0 && (
                        <span className="font-medium text-rose-700">
                          Reopened {activeIssue.reopen_count}×
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm font-medium text-emerald-700">
                    No open issue — tap to report a problem
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
