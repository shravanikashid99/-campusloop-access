import type { IssueStatus, Severity, ZoneType } from "@/lib/types";

const SEVERITY_STYLES: Record<Severity, string> = {
  low: "bg-slate-100 text-slate-800 border-slate-300",
  medium: "bg-amber-100 text-amber-900 border-amber-300",
  critical: "bg-rose-100 text-rose-900 border-rose-300",
};

const STATUS_LABELS: Record<IssueStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  fix_posted: "Fix Posted (Needs Confirmation)",
  verified_closed: "Verified Closed",
};

const STATUS_STYLES: Record<IssueStatus, string> = {
  open: "bg-rose-50 text-rose-800 border-rose-200",
  in_progress: "bg-sky-50 text-sky-800 border-sky-200",
  fix_posted: "bg-amber-50 text-amber-900 border-amber-300",
  verified_closed: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

const ZONE_LABELS: Record<ZoneType, string> = {
  hostel: "Hostel",
  lab: "Lab",
  workshop: "Workshop",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${SEVERITY_STYLES[severity]}`}
    >
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: IssueStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

export function ZoneBadge({ zone }: { zone: ZoneType }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {ZONE_LABELS[zone]}
    </span>
  );
}

export function ChronicBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-rose-400 bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">
      Chronic failure
    </span>
  );
}
