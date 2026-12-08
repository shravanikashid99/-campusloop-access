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
import type { DashboardData } from "@/lib/campusRepo";

interface DashboardClientProps {
  data: DashboardData;
}

export function DashboardClient({ data }: DashboardClientProps) {
  const router = useRouter();
  const { role, setRole } = useDemo();

  const [notesByIssue, setNotesByIssue] = useState<Record<string, string>>({});
  const [busyIssueId, setBusyIssueId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function runStaffAction(
    issueId: string,
    action: "start_work" | "post_fix",
  ) {
    setBusyIssueId(issueId);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await fetch(`/api/issues/${issueId}/staff-action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-campus-role": role,
        },
        body: JSON.stringify({
          action,
          note: notesByIssue[issueId] ?? "",
        }),
      });

      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(payload.error ?? "Failed to update issue.");
        return;
      }

      setNotesByIssue((prev) => ({ ...prev, [issueId]: "" }));
      setStatusMsg(
        action === "start_work"
          ? "Issue marked In Progress."
          : "Fix posted — awaiting reporter confirmation.",
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while updating issue.");
    } finally {
      setBusyIssueId(null);
    }
  }

  const summaryCards = [
    {
      label: "Open issues",
      value: data.summary.openCount,
      tone: "border-slate-200 bg-white text-slate-900",
    },
    {
      label: "Awaiting confirmation",
      value: data.summary.awaitingConfirmationCount,
      tone: "border-amber-200 bg-amber-50 text-amber-950",
    },
    {
      label: "Reopened",
      value: data.summary.reopenedCount,
      tone: "border-rose-200 bg-rose-50 text-rose-950",
    },
    {
      label: "Chronic assets",
      value: data.summary.chronicAssetsCount,
      tone: "border-rose-300 bg-rose-100 text-rose-950",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Staff Maintenance Queue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sorted by highest severity, most reports, then oldest first. Staff
            can post fixes, but only reporters can close an issue.
          </p>
        </div>
      </div>

      {role !== "staff" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
          <span>
            You are currently in <strong>Reporter view</strong>. Switch to{" "}
            <strong>Staff view</strong> to start work or post fixes.
          </span>
          <button
            type="button"
            onClick={() => setRole("staff")}
            className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Switch to Staff view
          </button>
        </div>
      )}

      <section
        aria-label="Queue summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className={`rounded-xl border p-4 shadow-sm ${card.tone}`}
          >
            <p className="text-xs font-medium opacity-80">{card.label}</p>
            <p className="mt-1 text-2xl font-bold">{card.value}</p>
          </div>
        ))}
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
        {statusMsg && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            {statusMsg}
          </div>
        )}
      </div>

      <section aria-labelledby="active-queue-heading" className="space-y-3">
        <h2
          id="active-queue-heading"
          className="text-lg font-semibold text-slate-900"
        >
          Active Issues ({data.queue.length})
        </h2>

        {data.queue.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            No active issues in the queue right now.
          </div>
        ) : (
          <div className="space-y-4">
            {data.queue.map(({ issue, asset }) => {
              const isBusy = busyIssueId === issue.id;
              const noteValue = notesByIssue[issue.id] ?? "";
              const canStart = issue.status === "open";
              const canPostFix =
                issue.status === "open" || issue.status === "in_progress";

              return (
                <article
                  key={issue.id}
                  className={`rounded-xl border bg-white p-5 shadow-sm ${
                    asset.chronic_flag
                      ? "border-rose-400 bg-rose-50/30 ring-1 ring-rose-300"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/asset/${asset.id}`}
                          className="text-sm font-semibold text-teal-800 hover:underline"
                        >
                          {asset.name}
                        </Link>
                        <ZoneBadge zone={asset.zone_type} />
                        {asset.chronic_flag && <ChronicBadge />}
                      </div>
                      <p className="text-xs text-slate-600">{asset.location}</p>
                      <h3 className="pt-1 text-base font-bold text-slate-900">
                        <Link
                          href={`/issue/${issue.id}`}
                          className="hover:text-teal-800 hover:underline"
                        >
                          {issue.title}
                        </Link>
                      </h3>
                    </div>

                    <Link
                      href={`/issue/${issue.id}`}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Timeline →
                    </Link>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <SeverityBadge severity={issue.severity} />
                    <StatusBadge status={issue.status} />
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium capitalize text-slate-700">
                      {issue.category}
                    </span>
                    <span className="font-medium text-slate-700">
                      {issue.report_count}{" "}
                      {issue.report_count === 1 ? "report" : "reports"}
                    </span>
                    {issue.reopen_count > 0 && (
                      <span className="font-semibold text-rose-700">
                        Reopened {issue.reopen_count}×
                      </span>
                    )}
                  </div>

                  {role === "staff" && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      {canPostFix ? (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <label
                            htmlFor={`fix-note-${issue.id}`}
                            className="sr-only"
                          >
                            Staff note for {issue.title}
                          </label>
                          <input
                            id={`fix-note-${issue.id}`}
                            type="text"
                            value={noteValue}
                            onChange={(e) =>
                              setNotesByIssue((prev) => ({
                                ...prev,
                                [issue.id]: e.target.value,
                              }))
                            }
                            placeholder="Add work or fix note (e.g., Replaced valve seal)..."
                            className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                          />
                          <div className="flex items-center gap-2">
                            {canStart && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  runStaffAction(issue.id, "start_work")
                                }
                                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                              >
                                {isBusy ? "Working..." : "Start work"}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runStaffAction(issue.id, "post_fix")
                              }
                              className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                            >
                              {isBusy ? "Saving..." : "Post fix"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs font-medium text-amber-800">
                          Fix posted — waiting for a participating reporter to
                          confirm &ldquo;Works now&rdquo; or &ldquo;Still
                          broken&rdquo;.
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {data.recentlyClosed.length > 0 && (
        <section aria-labelledby="closed-heading" className="space-y-2 pt-2">
          <h2
            id="closed-heading"
            className="text-sm font-semibold uppercase tracking-wide text-slate-500"
          >
            Recently Verified Closed ({data.recentlyClosed.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.recentlyClosed.map(({ issue, asset }) => (
              <Link
                key={issue.id}
                href={`/issue/${issue.id}`}
                className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {asset.name}
                  </span>
                  <StatusBadge status={issue.status} />
                </div>
                <p className="mt-1 text-xs text-slate-600">{issue.title}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
