"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDemo } from "@/components/DemoProvider";
import {
  ChronicBadge,
  SeverityBadge,
  StatusBadge,
  ZoneBadge,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import type { IssueDetailData } from "@/lib/campusRepo";
import { formatRelativeTime } from "@/lib/formatTime";
import type { ActorRole } from "@/lib/types";

interface IssueDetailClientProps {
  detail: IssueDetailData;
}

const ACTOR_STYLES: Record<ActorRole, string> = {
  reporter: "border-indigo-200 bg-indigo-50 text-indigo-800",
  staff: "border-blue-200 bg-blue-50 text-blue-800",
  system: "border-purple-200 bg-purple-50 text-purple-900",
};

const ACTION_LABELS: Record<string, string> = {
  reported: "Reported issue",
  joined: "Joined issue",
  started_work: "Started work",
  fix_posted: "Posted fix",
  verified_closed: "Verified closed",
  reopened: "Reopened (still broken)",
  chronic_flagged: "Flagged chronic failure",
};

function EventIcon({ action }: { action: string }) {
  switch (action) {
    case "reopened":
      return <RotateCcw className="h-4 w-4 text-red-600" aria-hidden="true" />;
    case "chronic_flagged":
      return (
        <ShieldAlert className="h-4 w-4 text-purple-700" aria-hidden="true" />
      );
    case "verified_closed":
      return (
        <CheckCircle2 className="h-4 w-4 text-green-600" aria-hidden="true" />
      );
    case "fix_posted":
      return <Clock className="h-4 w-4 text-amber-700" aria-hidden="true" />;
    case "started_work":
      return <Wrench className="h-4 w-4 text-blue-600" aria-hidden="true" />;
    case "joined":
      return <Users className="h-4 w-4 text-indigo-600" aria-hidden="true" />;
    default:
      return <FileText className="h-4 w-4 text-slate-600" aria-hidden="true" />;
  }
}

export function IssueDetailClient({ detail }: IssueDetailClientProps) {
  const router = useRouter();
  const { reporterId, role } = useDemo();
  const { showToast } = useToast();
  const { issue, asset, reports, events } = detail;

  const [verifyNote, setVerifyNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isParticipant =
    Boolean(reporterId) &&
    reports.some((rep) => rep.reporter_id === reporterId);
  const canVerify =
    role === "reporter" && issue.status === "fix_posted" && isParticipant;

  async function handleVerify(verdict: "works_now" | "still_broken") {
    if (!reporterId) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/issues/${issue.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reporterId,
          verdict,
          note: verifyNote,
        }),
      });

      const payload = (await res.json()) as {
        error?: string;
        becameChronic?: boolean;
      };

      if (!res.ok) {
        setErrorMsg(payload.error ?? "Verification failed.");
        return;
      }

      setVerifyNote("");
      if (verdict === "works_now") {
        showToast("Confirmed! This issue is now verified closed.", "success");
      } else if (payload.becameChronic) {
        showToast(
          "Issue reopened. Asset reached 3 reopens and is now flagged chronic.",
          "info",
        );
      } else {
        showToast("Issue reopened and sent back to the staff queue.", "info");
      }
      router.refresh();
    } catch {
      setErrorMsg("Network error while submitting verification.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All assets
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/asset/${asset.id}`}
          className="inline-flex min-h-[44px] items-center rounded-lg px-2 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
        >
          {asset.name}
        </Link>
      </div>

      {/* Summary Card */}
      <Card highlighted={asset.chronic_flag}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">{asset.name}</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {asset.location}
              </span>
              <ZoneBadge zone={asset.zone_type} />
              {asset.chronic_flag && <ChronicBadge />}
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {issue.title}
            </h1>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <StatusBadge status={issue.status} />
          <SeverityBadge severity={issue.severity} />
          <span className="rounded-md bg-slate-100 px-2.5 py-0.5 font-medium capitalize text-slate-700">
            {issue.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-800">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {issue.report_count}{" "}
            {issue.report_count === 1 ? "report" : "reports"}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-semibold ${
              issue.reopen_count > 0
                ? "bg-red-50 text-red-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reopened {issue.reopen_count}×
          </span>
        </div>
      </Card>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Verification Section (with sticky bottom bar on phones) */}
      {issue.status === "fix_posted" && (
        <Card accentLeft="amber" className="bg-amber-50/40">
          <h2 className="text-base font-bold text-slate-900">
            Fix Posted — Reporter Confirmation Required
          </h2>

          {canVerify ? (
            <div className="mt-3 space-y-4">
              <p className="text-sm text-slate-700">
                You reported or joined this issue. Please check the facility and
                confirm whether it works now.
              </p>
              <div>
                <label
                  htmlFor="verify-note"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Verification note (optional)
                </label>
                <input
                  id="verify-note"
                  type="text"
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="e.g., Tested for 5 minutes, no leak / still dripping..."
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>

              <div className="sticky bottom-3 z-30 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
                <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
                  <Button
                    variant="success"
                    size="lg"
                    loading={submitting}
                    onClick={() => handleVerify("works_now")}
                    className="w-full sm:w-auto"
                  >
                    Works now
                  </Button>
                  <Button
                    variant="danger"
                    size="lg"
                    loading={submitting}
                    onClick={() => handleVerify("still_broken")}
                    className="w-full sm:w-auto"
                  >
                    Still broken
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-2 flex items-start gap-2 text-sm text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {role !== "reporter"
                  ? "Switch to Reporter view to verify if you are one of the reporters on this issue."
                  : "Only a reporter who originally reported or joined this issue can confirm or reopen this fix."}
              </span>
            </p>
          )}
        </Card>
      )}

      {/* Vertical Timeline Stepper */}
      <Card>
        <h2 className="text-lg font-bold text-slate-900">
          Status Timeline ({events.length})
        </h2>

        <ol className="mt-5 space-y-4">
          {events.map((ev, index) => {
            const isReopen = ev.action === "reopened";
            const isLast = index === events.length - 1;

            return (
              <li
                key={ev.id ?? `${ev.action}-${ev.created_at}-${index}`}
                className="relative flex gap-4"
              >
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute left-4 top-9 bottom-[-16px] w-0.5 bg-slate-200"
                  />
                )}

                <div
                  className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-white ${
                    isReopen
                      ? "border-red-300 bg-red-50"
                      : ev.action === "chronic_flagged"
                        ? "border-purple-300 bg-purple-50"
                        : "border-slate-200"
                  }`}
                >
                  <EventIcon action={ev.action} />
                </div>

                <div
                  className={`flex-1 rounded-xl border p-3.5 ${
                    isReopen
                      ? "border-red-200 bg-red-50/70"
                      : "border-slate-200 bg-slate-50/70"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-semibold capitalize ${ACTOR_STYLES[ev.actor_role]}`}
                      >
                        {ev.actor_role}
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          isReopen ? "text-red-900" : "text-slate-900"
                        }`}
                      >
                        {ACTION_LABELS[ev.action] ?? ev.action}
                      </span>
                    </div>
                    <time
                      dateTime={ev.created_at}
                      title={new Date(ev.created_at).toLocaleString()}
                      className="text-xs font-medium text-slate-500"
                    >
                      {formatRelativeTime(ev.created_at)}
                    </time>
                  </div>
                  {ev.note && (
                    <p
                      className={`mt-1.5 text-sm ${
                        isReopen ? "text-red-900" : "text-slate-700"
                      }`}
                    >
                      {ev.note}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </Card>

      {/* Submitted Reports */}
      <Card>
        <h2 className="text-lg font-bold text-slate-900">
          Submitted Reports ({reports.length})
        </h2>
        <ul className="mt-4 space-y-3">
          {reports.map((rep, index) => (
            <li
              key={rep.id ?? `${rep.reporter_id}-${index}`}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm"
            >
              <p className="font-medium text-slate-900">{rep.translated_text}</p>
              {rep.raw_transcript !== rep.translated_text && (
                <p className="mt-1 text-xs italic text-slate-600">
                  Original ({rep.language}): &ldquo;{rep.raw_transcript}&rdquo;
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono">{rep.reporter_id}</span>
                <span>•</span>
                <SeverityBadge severity={rep.severity} />
                <span>•</span>
                <time
                  dateTime={rep.created_at}
                  title={new Date(rep.created_at).toLocaleString()}
                >
                  {formatRelativeTime(rep.created_at)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
