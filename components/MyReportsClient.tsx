"use client";

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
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
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ReporterIssueItem } from "@/lib/campusRepo";
import { formatRelativeTime } from "@/lib/formatTime";

export function MyReportsClient() {
  const { reporterId } = useDemo();
  const [items, setItems] = useState<ReporterIssueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function loadReports(id: string) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/my-reports?reporterId=${encodeURIComponent(id)}`,
      );
      const data = (await res.json()) as {
        error?: string;
        items?: ReporterIssueItem[];
      };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to load your reports.");
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setErrorMsg("Network error while loading your reports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!reporterId) return;
    void loadReports(reporterId);
  }, [reporterId]);

  const awaitingCount = items.filter(
    (item) => item.issue.status === "fix_posted",
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Reports"
        description={
          reporterId
            ? `Issues reported or joined by your browser ID (${reporterId}).`
            : "Loading your anonymous reporter ID..."
        }
        actions={
          <Link href="/">
            <Button variant="secondary">Browse Assets</Button>
          </Link>
        }
      />

      {awaitingCount > 0 && (
        <Card accentLeft="amber" className="bg-amber-100/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-bold text-slate-950">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {awaitingCount}{" "}
                {awaitingCount === 1
                  ? "issue has a fix posted and is waiting for your confirmation!"
                  : "issues have fixes posted and are waiting for your confirmation!"}
              </span>
            </p>
          </div>
        </Card>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-slate-900 bg-rose-100 px-4 py-3 text-sm font-bold text-rose-950"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          {reporterId && (
            <Button
              variant="secondary"
              onClick={() => void loadReports(reporterId)}
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {loading ? (
        <div role="status" aria-live="polite" className="space-y-3">
          <Card className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64" />
          </Card>
          <Card className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64" />
          </Card>
          <span className="sr-only">Loading your reports...</span>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" aria-hidden="true" />}
          title="You haven't reported or joined any issues yet"
          description="Pick any campus asset (or click Post Problem Anywhere) to report a problem—it will appear here for tracking and verification."
          action={
            <Link href="/">
              <Button>Find a Campus Facility</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map(({ issue, asset }) => {
            const needsConfirm = issue.status === "fix_posted";
            return (
              <Card
                key={issue.id}
                accentLeft={needsConfirm ? "amber" : undefined}
                highlighted={asset.chronic_flag}
                className={needsConfirm ? "bg-amber-50/70" : ""}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-bold text-violet-700">
                        {asset.name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {asset.location}
                      </span>
                      <ZoneBadge zone={asset.zone_type} />
                      {asset.chronic_flag && <ChronicBadge />}
                    </div>

                    <h2 className="pt-1 text-base font-bold text-slate-900">
                      {issue.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                      <StatusBadge status={issue.status} />
                      <SeverityBadge severity={issue.severity} />
                      <span className="font-medium text-slate-600">
                        Updated {formatRelativeTime(issue.updated_at)}
                      </span>
                    </div>
                  </div>

                  <Link href={`/issue/${issue.id}`}>
                    <Button variant={needsConfirm ? "primary" : "secondary"}>
                      {needsConfirm ? (
                        <>
                          <CheckCircle2
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                          Verify fix
                        </>
                      ) : (
                        <>
                          View timeline
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
