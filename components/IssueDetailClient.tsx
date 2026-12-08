"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDemo } from "@/components/DemoProvider";
import {
  ChronicBadge,
  SeverityBadge,
  StatusBadge,
  ZoneBadge,
} from "@/components/StatusBadges";
import type { IssueDetailData } from "@/lib/campusRepo";
import type { ActorRole } from "@/lib/types";

interface IssueDetailClientProps {
  detail: IssueDetailData;
}

const ACTOR_STYLES: Record<ActorRole, string> = {
  reporter: "bg-teal-100 text-teal-900 border-teal-300",
  staff: "bg-sky-100 text-sky-900 border-sky-300",
  system: "bg-rose-100 text-rose-900 border-rose-300",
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

export function IssueDetailClient({ detail }: IssueDetailClientProps) {
  const router = useRouter();
  const { reporterId, role } = useDemo();
  const { issue, asset, reports, events } = detail;

  const [verifyNote, setVerifyNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isParticipant =
    Boolean(reporterId) &&
    reports.some((rep) => rep.reporter_id === reporterId);
  const canVerify =
    role === "reporter" && issue.status === "fix_posted" && isParticipant;

  async function handleVerify(verdict: "works_now" | "still_broken") {
    if (!reporterId) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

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
        setSuccessMsg("Thanks for confirming! This issue is now verified closed.");
      } else if (payload.becameChronic) {
        setSuccessMsg(
          "Issue reopened. This asset has reached 3 reopens and is now flagged as a chronic failure.",
        );
      } else {
        setSuccessMsg("Issue reopened and sent back to the staff queue.");
      }
      router.refresh();
    } catch {
      setErrorMsg("Network error while submitting verification.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
        <Link href="/" className="hover:text-slate-900 hover:underline">
          ← All assets
        </Link>
        <span>•</span>
        <Link
          href={`/asset/${asset.id}`}
          className="hover:text-slate-900 hover:underline"
        >
          {asset.name}
        </Link>
        <span>•</span>
        <Link href="/dashboard" className="hover:text-slate-900 hover:underline">
          Staff Queue
        </Link>
      </div>

      <section
        className={`rounded-xl border bg-white p-6 shadow-sm ${
          asset.chronic_flag
            ? "border-rose-400 ring-1 ring-rose-300"
            : "border-slate-200"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">{asset.name}</span>
              <span>•</span>
              <span>{asset.location}</span>
              <ZoneBadge zone={asset.zone_type} />
              {asset.chronic_flag && <ChronicBadge />}
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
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
          <span className="font-medium text-slate-700">
            {issue.report_count}{" "}
            {issue.report_count === 1 ? "report" : "reports"}
          </span>
          <span
            className={`font-medium ${
              issue.reopen_count > 0 ? "text-rose-700" : "text-slate-600"
            }`}
          >
            Reopened {issue.reopen_count}×
          </span>
        </div>
      </section>

      <div aria-live="polite" className="space-y-2">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
          >
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            {successMsg}
          </div>
        )}
      </div>

      {issue.status === "fix_posted" && (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
          <h2 className="text-base font-bold text-amber-950">
            Fix Posted — Reporter Confirmation Required
          </h2>

          {canVerify ? (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-amber-900">
                You reported or joined this issue. Please check the facility and
                confirm whether it works now.
              </p>
              <div>
                <label
                  htmlFor="verify-note"
                  className="block text-xs font-medium text-amber-950"
                >
                  Verification note (optional)
                </label>
                <input
                  id="verify-note"
                  type="text"
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="e.g., Tested for 5 minutes, no leak / still dripping..."
                  className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleVerify("works_now")}
                  className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Works now"}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleVerify("still_broken")}
                  className="rounded-lg bg-rose-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-rose-800 disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Still broken"}
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-amber-900">
              {role !== "reporter"
                ? "Switch to Reporter view to verify if you are one of the reporters on this issue."
                : "Only a reporter who originally reported or joined this issue can confirm or reopen this fix."}
            </p>
          )}
        </section>
      )}

      <section
        aria-labelledby="timeline-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2
          id="timeline-heading"
          className="text-lg font-bold text-slate-900"
        >
          Status Timeline ({events.length})
        </h2>

        <ol className="mt-4 space-y-3 border-l-2 border-slate-200 pl-4">
          {events.map((ev, index) => (
            <li
              key={ev.id ?? `${ev.action}-${ev.created_at}-${index}`}
              className="relative rounded-lg border border-slate-100 bg-slate-50 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs font-semibold capitalize ${ACTOR_STYLES[ev.actor_role]}`}
                  >
                    {ev.actor_role}
                  </span>
                  <span className="text-sm font-semibold text-slate-900">
                    {ACTION_LABELS[ev.action] ?? ev.action}
                  </span>
                </div>
                <time
                  dateTime={ev.created_at}
                  className="text-xs text-slate-500"
                >
                  {new Date(ev.created_at).toLocaleString()}
                </time>
              </div>
              {ev.note && (
                <p className="mt-1.5 text-sm text-slate-700">{ev.note}</p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="reports-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 id="reports-heading" className="text-lg font-bold text-slate-900">
          Submitted Reports ({reports.length})
        </h2>
        <ul className="mt-4 space-y-3">
          {reports.map((rep, index) => (
            <li
              key={rep.id ?? `${rep.reporter_id}-${index}`}
              className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm"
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
                <time dateTime={rep.created_at}>
                  {new Date(rep.created_at).toLocaleString()}
                </time>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
