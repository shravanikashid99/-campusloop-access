import {
  ArrowRight,
  CheckCircle2,
  Inbox,
  Layers,
  MapPin,
  Mic,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import {
  ChronicBadge,
  SeverityBadge,
  StatusBadge,
  ZoneBadge,
} from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { listAssetsWithActiveIssues } from "@/lib/campusRepo";
import { isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

const HOW_IT_WORKS = [
  {
    step: "1. Report",
    desc: "Scan an asset QR and speak in any language or type.",
    icon: Mic,
    badgeBg: "bg-lime-200",
  },
  {
    step: "2. Merge",
    desc: "Repeat reports automatically join one open issue.",
    icon: Layers,
    badgeBg: "bg-sky-200",
  },
  {
    step: "3. Fix",
    desc: "Staff prioritize by severity and post a fix note.",
    icon: Wrench,
    badgeBg: "bg-amber-200",
  },
  {
    step: "4. Confirm",
    desc: "Only participating reporters can verify closure.",
    icon: CheckCircle2,
    badgeBg: "bg-fuchsia-200",
  },
];

export default async function HomePage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border-2 border-slate-900 bg-gradient-to-br from-violet-600 via-indigo-600 to-fuchsia-600 p-6 text-white shadow-[6px_6px_0px_0px_#0f172a] sm:p-8">
          <span className="inline-flex items-center rounded-full border border-slate-900 bg-lime-300 px-3 py-1 text-xs font-bold text-slate-950">
            Hostels • Labs • Workshops
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Report broken campus facilities once—verify every fix.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-violet-100 sm:text-base">
            Scan a QR code, report in any language, and close the loop only
            when the fix actually works.
          </p>
        </section>

        <Card accentLeft="amber" className="bg-amber-100">
          <h2 className="text-base font-bold text-slate-900">
            Supabase setup required
          </h2>
          <p className="mt-1 text-sm text-slate-800">
            Add <code className="rounded bg-white px-1.5 py-0.5">SUPABASE_URL</code>{" "}
            and{" "}
            <code className="rounded bg-white px-1.5 py-0.5">
              SUPABASE_SERVICE_ROLE_KEY
            </code>{" "}
            to <code className="rounded bg-white px-1.5 py-0.5">.env.local</code>{" "}
            and run{" "}
            <code className="rounded bg-white px-1.5 py-0.5">
              supabase/schema.sql
            </code>{" "}
            +{" "}
            <code className="rounded bg-white px-1.5 py-0.5">
              supabase/seed.sql
            </code>
            .
          </p>
        </Card>
      </div>
    );
  }

  const items = await listAssetsWithActiveIssues();

  return (
    <div className="space-y-8">
      {/* Funky Hero */}
      <section className="rounded-2xl border-2 border-slate-900 bg-gradient-to-br from-violet-600 via-indigo-600 to-fuchsia-600 p-6 text-white shadow-[6px_6px_0px_0px_#0f172a] sm:p-8">
        <span className="inline-flex items-center rounded-full border border-slate-900 bg-lime-300 px-3 py-1 text-xs font-bold text-slate-950">
          Hostels • Labs • Workshops
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
          Report broken campus facilities once—verify every fix.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-violet-100 sm:text-base">
          Duplicate reports merge into a single trackable issue, multilingual
          voice notes translate automatically, and only reporters can mark a
          repair closed.
        </p>
      </section>

      {/* 4-step How it works */}
      <section aria-labelledby="how-it-works-heading">
        <h2 id="how-it-works-heading" className="sr-only">
          How Campus Loop works
        </h2>
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="p-4">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-900 text-slate-950 shadow-[2px_2px_0px_0px_#0f172a] ${item.badgeBg}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  {item.step}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Demo Assets Grid */}
      <section aria-labelledby="assets-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="assets-heading"
              className="text-xl font-bold text-slate-900"
            >
              Campus Assets ({items.length})
            </h2>
            <p className="text-xs font-medium text-slate-600">
              Select an asset to simulate scanning its QR code.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-amber-200 px-3.5 text-sm font-bold text-slate-950 shadow-[2px_2px_0px_0px_#0f172a] transition-all hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
          >
            Open Staff Queue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
            title="No campus assets found"
            description="Use the Reset demo data button in the top bar to restore the 6 sample campus assets."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {items.map(({ asset, activeIssue }) => (
              <Link
                key={asset.id}
                href={`/asset/${asset.id}`}
                className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2"
              >
                <Card
                  highlighted={asset.chronic_flag}
                  className="h-full transition-all group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:shadow-[6px_6px_0px_0px_#0f172a] motion-reduce:transition-none"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-violet-700">
                        {asset.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-600">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{asset.location}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ZoneBadge zone={asset.zone_type} />
                      {asset.chronic_flag && <ChronicBadge />}
                    </div>
                  </div>

                  <div className="mt-4 border-t-2 border-slate-100 pt-3">
                    {activeIssue ? (
                      <div className="space-y-2">
                        <p className="text-sm font-bold text-slate-900">
                          {activeIssue.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <StatusBadge status={activeIssue.status} />
                          <SeverityBadge severity={activeIssue.severity} />
                          <span className="font-semibold text-slate-700">
                            {activeIssue.report_count}{" "}
                            {activeIssue.report_count === 1
                              ? "person affected"
                              : "people affected"}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          No open issue — tap to report
                        </span>
                        <ArrowRight
                          className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-700 motion-reduce:transition-none"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
