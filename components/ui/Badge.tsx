import { AlertTriangle, CheckCircle2, Clock, Wrench } from "lucide-react";
import type { IssueStatus, Severity, ZoneType } from "@/lib/types";

const SEVERITY_STYLES: Record<Severity, string> = {
  low: "border-green-300 bg-green-50 text-green-800",
  medium: "border-amber-300 bg-amber-50 text-amber-900",
  critical: "border-red-300 bg-red-50 text-red-800",
};

const STATUS_STYLES: Record<IssueStatus, string> = {
  open: "border-slate-300 bg-slate-100 text-slate-800",
  in_progress: "border-blue-300 bg-blue-50 text-blue-800",
  fix_posted: "border-amber-300 bg-amber-50 text-amber-900",
  verified_closed: "border-green-300 bg-green-50 text-green-800",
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

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${SEVERITY_STYLES[severity]}`}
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
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}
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
    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {ZONE_LABELS[zone]}
    </span>
  );
}

export function ChronicBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-purple-300 bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-900">
      Chronic failure
    </span>
  );
}
