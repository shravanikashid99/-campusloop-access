"use client";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useDemo } from "@/components/DemoProvider";
import {
  ChronicBadge,
  SeverityBadge,
  StatusBadge,
  ZoneBadge,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { useToast } from "@/components/ui/Toast";
import type { DashboardData, DashboardIssueItem } from "@/lib/campusRepo";
import { formatRelativeTime } from "@/lib/formatTime";
import type { Severity } from "@/lib/types";

interface DashboardClientProps {
  data: DashboardData;
}

const SEVERITY_ACCENT: Record<Severity, "red" | "amber" | "green"> = {
  critical: "red",
  medium: "amber",
  low: "green",
};

const ROW_BORDER: Record<Severity, string> = {
  critical: "border-l-4 border-l-red-500",
  medium: "border-l-4 border-l-amber-500",
  low: "border-l-4 border-l-green-500",
};

export function DashboardClient({ data }: DashboardClientProps) {
  const router = useRouter();
  const { role, setRole } = useDemo();
  const { showToast } = useToast();

  const [busyIssueId, setBusyIssueId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveMode, setLiveMode] = useState(true);
  const [queueFilter, setQueueFilter] = useState<
    "all" | "critical" | "chronic" | "fix_posted"
  >("all");

  const [fixModalItem, setFixModalItem] = useState<DashboardIssueItem | null>(
    null,
  );
  const [fixNote, setFixNote] = useState("");

  useEffect(() => {
    if (!liveMode) return;
    const id = setInterval(() => {
      router.refresh();
    }, 8000);
    return () => clearInterval(id);
  }, [liveMode, router]);

  const filteredQueue = useMemo(() => {
    return data.queue.filter(({ issue, asset }) => {
      if (queueFilter === "critical") return issue.severity === "critical";
      if (queueFilter === "chronic") return asset.chronic_flag;
      if (queueFilter === "fix_posted") return issue.status === "fix_posted";
      return true;
    });
  }, [data.queue, queueFilter]);

  async function runStaffAction(
    issueId: string,
    action: "start_work" | "post_fix",
    note: string,
  ) {
    setBusyIssueId(issueId);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/issues/${issueId}/staff-action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-campus-role": role,
        },
        body: JSON.stringify({ action, note }),
      });

      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(payload.error ?? "Failed to update issue.");
        return false;
      }

      showToast(
        action === "start_work"
          ? "Issue marked In Progress."
          : "Fix posted — awaiting reporter confirmation.",
        "success",
      );
      router.refresh();
      return true;
    } catch {
      setErrorMsg("Network error while updating issue.");
      return false;
    } finally {
      setBusyIssueId(null);
    }
  }

  async function handlePostFixSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fixModalItem) return;
    const ok = await runStaffAction(
      fixModalItem.issue.id,
      "post_fix",
      fixNote,
    );
    if (ok) {
      setFixModalItem(null);
      setFixNote("");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Maintenance Queue"
        description="Sorted by severity, then people affected, then oldest first. Only reporters can close an issue."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLiveMode((prev) => !prev)}
              aria-pressed={liveMode}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-slate-900 px-3 text-xs font-bold shadow-[2px_2px_0px_0px_#0f172a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                liveMode
                  ? "bg-emerald-200 text-slate-950"
                  : "bg-white text-slate-700"
              }`}
            >
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              {liveMode ? "Live (8s)" : "Live off"}
            </button>
            <Button
              variant="secondary"
              onClick={() => router.refresh()}
              className="text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </Button>
          </div>
        }
      />

      {role !== "staff" && (
        <Card accentLeft="indigo" className="bg-indigo-50/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-800">
              You are currently in <strong>Reporter view</strong>. Switch to{" "}
              <strong>Staff view</strong> to start work or post fixes.
            </p>
            <Button onClick={() => setRole("staff")}>
              Switch to Staff view
            </Button>
          </div>
        </Card>
      )}

      {/* 4 StatCards */}
      <section
        aria-label="Queue summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <StatCard
          label="Open issues"
          value={data.summary.openCount}
          tone="slate"
          icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Awaiting confirmation"
          value={data.summary.awaitingConfirmationCount}
          tone="amber"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Reopened"
          value={data.summary.reopenedCount}
          tone="red"
          icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Chronic assets"
          value={data.summary.chronicAssetsCount}
          tone="purple"
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
        />
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <section aria-labelledby="active-queue-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="active-queue-heading"
            className="text-lg font-bold text-slate-900"
          >
            Active Issues ({filteredQueue.length})
          </h2>

          <div
            role="group"
            aria-label="Filter queue"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { id: "all", label: "All" },
                { id: "critical", label: "Critical" },
                { id: "chronic", label: "Chronic" },
                { id: "fix_posted", label: "Awaiting confirmation" },
              ] as const
            ).map((tab) => {
              const active = queueFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQueueFilter(tab.id)}
                  aria-pressed={active}
                  className={`min-h-[36px] rounded-xl border-2 border-slate-900 px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                    active
                      ? "bg-violet-600 text-white shadow-[2px_2px_0px_0px_#0f172a]"
                      : "bg-white text-slate-800 hover:bg-lime-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredQueue.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
            title="All caught up"
            description="No active facility issues need attention right now."
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-hidden rounded-2xl border-2 border-slate-900 bg-white shadow-[4px_4px_0px_0px_#0f172a] md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b-2 border-slate-900 bg-lime-100 text-xs font-bold uppercase tracking-wide text-slate-900">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Asset & Issue
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Severity & Status
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Reports
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Age
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredQueue.map((item) => {
                    const { issue, asset } = item;
                    const isBusy = busyIssueId === issue.id;
                    const canStart = issue.status === "open";
                    const canPostFix =
                      issue.status === "open" || issue.status === "in_progress";

                    return (
                      <tr
                        key={issue.id}
                        className={`${ROW_BORDER[issue.severity]} ${
                          asset.chronic_flag
                            ? "bg-purple-50/50"
                            : "hover:bg-slate-50/70"
                        }`}
                      >
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              href={`/asset/${asset.id}`}
                              className="text-xs font-semibold text-indigo-700 hover:underline"
                            >
                              {asset.name}
                            </Link>
                            <ZoneBadge zone={asset.zone_type} />
                            {asset.chronic_flag && <ChronicBadge />}
                          </div>
                          <Link
                            href={`/issue/${issue.id}`}
                            className="mt-1 block font-semibold text-slate-900 hover:text-indigo-700 hover:underline"
                          >
                            {issue.title}
                          </Link>
                          {asset.chronic_flag && (
                            <p className="mt-1 text-xs font-medium text-purple-800">
                              Consider replacing — repeated failures on this
                              asset.
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-col items-start gap-1.5">
                            <SeverityBadge severity={issue.severity} />
                            <StatusBadge status={issue.status} />
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs font-semibold text-slate-700">
                          <div>{issue.report_count} reports</div>
                          {issue.reopen_count > 0 && (
                            <div className="mt-0.5 text-red-700">
                              Reopened {issue.reopen_count}×
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top text-xs text-slate-600">
                          {formatRelativeTime(issue.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right align-top">
                          {role === "staff" ? (
                            canPostFix ? (
                              <div className="inline-flex items-center gap-2">
                                {canStart && (
                                  <Button
                                    variant="secondary"
                                    loading={isBusy}
                                    onClick={() =>
                                      void runStaffAction(
                                        issue.id,
                                        "start_work",
                                        "",
                                      )
                                    }
                                    className="text-xs"
                                  >
                                    <Wrench
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    Start work
                                  </Button>
                                )}
                                <Button
                                  loading={isBusy}
                                  onClick={() => {
                                    setFixNote("");
                                    setFixModalItem(item);
                                  }}
                                  className="text-xs"
                                >
                                  Post fix
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs font-medium text-amber-800">
                                Awaiting reporter
                              </span>
                            )
                          ) : (
                            <Link
                              href={`/issue/${issue.id}`}
                              className="inline-flex min-h-[44px] items-center text-xs font-semibold text-indigo-700 hover:underline"
                            >
                              Timeline →
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="space-y-3 md:hidden">
              {filteredQueue.map((item) => {
                const { issue, asset } = item;
                const isBusy = busyIssueId === issue.id;
                const canStart = issue.status === "open";
                const canPostFix =
                  issue.status === "open" || issue.status === "in_progress";

                return (
                  <Card
                    key={issue.id}
                    accentLeft={SEVERITY_ACCENT[issue.severity]}
                    highlighted={asset.chronic_flag}
                    className="space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        href={`/asset/${asset.id}`}
                        className="text-xs font-semibold text-indigo-700 hover:underline"
                      >
                        {asset.name}
                      </Link>
                      <span className="text-xs text-slate-500">
                        {formatRelativeTime(issue.created_at)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <ZoneBadge zone={asset.zone_type} />
                      {asset.chronic_flag && <ChronicBadge />}
                    </div>

                    <h3 className="text-base font-bold text-slate-900">
                      <Link
                        href={`/issue/${issue.id}`}
                        className="hover:text-indigo-700 hover:underline"
                      >
                        {issue.title}
                      </Link>
                    </h3>

                    {asset.chronic_flag && (
                      <p className="text-xs font-medium text-purple-800">
                        Consider replacing — repeated failures on this asset.
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <SeverityBadge severity={issue.severity} />
                      <StatusBadge status={issue.status} />
                      <span className="font-medium text-slate-700">
                        {issue.report_count} reports
                      </span>
                      {issue.reopen_count > 0 && (
                        <span className="font-semibold text-red-700">
                          Reopened {issue.reopen_count}×
                        </span>
                      )}
                    </div>

                    {role === "staff" && (
                      <div className="border-t border-slate-100 pt-3">
                        {canPostFix ? (
                          <div className="grid grid-cols-2 gap-2">
                            {canStart && (
                              <Button
                                variant="secondary"
                                loading={isBusy}
                                onClick={() =>
                                  void runStaffAction(
                                    issue.id,
                                    "start_work",
                                    "",
                                  )
                                }
                              >
                                Start work
                              </Button>
                            )}
                            <Button
                              loading={isBusy}
                              onClick={() => {
                                setFixNote("");
                                setFixModalItem(item);
                              }}
                              className={!canStart ? "col-span-2" : ""}
                            >
                              Post fix
                            </Button>
                          </div>
                        ) : (
                          <p className="text-xs font-medium text-amber-800">
                            Fix posted — awaiting reporter confirmation.
                          </p>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </section>

      {data.recentlyClosed.length > 0 && (
        <section aria-labelledby="closed-heading" className="space-y-3 pt-2">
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
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <Card className="hover:border-slate-300">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {asset.name}
                    </span>
                    <StatusBadge status={issue.status} />
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-green-600"
                      aria-hidden="true"
                    />
                    {issue.title}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Accessible Post Fix Modal */}
      <Modal
        open={Boolean(fixModalItem)}
        onClose={() => {
          if (!busyIssueId) setFixModalItem(null);
        }}
        title="Post Fix for Verification"
        description={
          fixModalItem
            ? `${fixModalItem.asset.name} — ${fixModalItem.issue.title}`
            : undefined
        }
      >
        <form onSubmit={handlePostFixSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="modal-fix-note"
              className="block text-sm font-medium text-slate-800"
            >
              What was repaired?
            </label>
            <textarea
              id="modal-fix-note"
              rows={3}
              value={fixNote}
              onChange={(e) => setFixNote(e.target.value)}
              placeholder="e.g., Replaced worn valve gasket and tested for 10 minutes."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={Boolean(busyIssueId)}
              onClick={() => setFixModalItem(null)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={Boolean(busyIssueId)}>
              Confirm & Post Fix
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
