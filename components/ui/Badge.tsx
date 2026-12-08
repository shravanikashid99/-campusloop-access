import { AlertTriangle, CheckCircle2, Clock, Sparkles, Wrench } from "lucide-react";
import type { IssueStatus, Severity, ZoneType } from "@/lib/types";

const SEVERITY_STYLES: Record<Severity, string> = {
  low: "border-slate-900 bg-emerald-200 text-slate-950",
  medium: "border-slate-900 bg-amber-200 text-slate-950",
  critical: "border-slate-900 bg-rose-200 text-rose-950",
};

const STATUS_STYLES: Record<IssueStatus, string> = {
  open: "border-slate-900 bg-slate-100 text-slate-900",
  in_progress: "border-slate-900 bg-sky-200 text-slate-950",
  fix_posted: "border-slate-900 bg-amber-200 text-slate-950",
  verified_closed: "border-slate-900 bg-emerald-300 text-slate-950",
};

const STATUS_LABELS: Record<IssueStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  fix_posted: "Fix Posted",
  verified_closed: "Verified Closed",
};

const ZONE_LABELS: Record<ZoneType, string> = {
  hostel: "Hostel",
  lab: "Lab",
  workshop: "Workshop",
};

const ZONE_STYLES: Record<ZoneType, string> = {
  hostel: "border-slate-900 bg-violet-100 text-violet-950",
  lab: "border-slate-900 bg-sky-100 text-sky-950",
  workshop: "border-slate-900 bg-orange-100 text-orange-950",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${SEVERITY_STYLES[severity]}`}
    >
      {severity === "critical" && (
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
      )}
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: IssueStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLES[status]}`}
    >
      {status === "in_progress" && (
        <Wrench className="h-3 w-3" aria-hidden="true" />
      )}
      {status === "fix_posted" && (
        <Clock className="h-3 w-3" aria-hidden="true" />
      )}
      {status === "verified_closed" && (
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      )}
      {STATUS_LABELS[status]}
    </span>
  );
}

export function ZoneBadge({ zone }: { zone: ZoneType }) {
  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-bold ${ZONE_STYLES[zone]}`}
    >
      {ZONE_LABELS[zone]}
    </span>
  );
}

export function ChronicBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-900 bg-fuchsia-300 px-2.5 py-0.5 text-xs font-bold text-slate-950">
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      Chronic failure
    </span>
  );
}
