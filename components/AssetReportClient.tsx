"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useDemo } from "@/components/DemoProvider";
import {
  ChronicBadge,
  SeverityBadge,
  StatusBadge,
  ZoneBadge,
} from "@/components/StatusBadges";
import type {
  Asset,
  Category,
  Issue,
  IssueReport,
  Severity,
} from "@/lib/types";

interface AssetReportClientProps {
  asset: Asset;
  initialIssue: Issue | null;
  initialReports: IssueReport[];
}

const CATEGORIES: { value: Category; label: string }[] = [
  { value: "electrical", label: "Electrical" },
  { value: "plumbing", label: "Plumbing" },
  { value: "equipment", label: "Equipment" },
  { value: "structural", label: "Structural" },
  { value: "hygiene", label: "Hygiene" },
  { value: "other", label: "Other" },
];

const SEVERITIES: { value: Severity; label: string }[] = [
  { value: "low", label: "Low — minor inconvenience" },
  { value: "medium", label: "Medium — broken / unusable" },
  { value: "critical", label: "Critical — safety hazard" },
];

export function AssetReportClient({
  asset,
  initialIssue,
  initialReports,
}: AssetReportClientProps) {
  const router = useRouter();
  const { reporterId } = useDemo();

  const [joinNote, setJoinNote] = useState("");
  const [joinSeverity, setJoinSeverity] = useState<Severity>(
    initialIssue?.severity ?? "medium",
  );

  const [description, setDescription] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("equipment");
  const [severity, setSeverity] = useState<Severity>("medium");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleJoinIssue(e: FormEvent) {
    e.preventDefault();
    if (!reporterId) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const text = joinNote.trim() || "Seeing the same issue on this asset.";

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetId: asset.id,
          reporterId,
          rawTranscript: text,
          translatedText: text,
          language: "en",
          category: initialIssue?.category ?? "other",
          severity: joinSeverity,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        issue?: Issue;
      };

      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to join this issue.");
        return;
      }

      setJoinNote("");
      setSuccessMsg(
        "You joined this open issue. You can now verify the fix once staff resolves it.",
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while joining issue.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateReport(e: FormEvent) {
    e.preventDefault();
    if (!reporterId) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedDesc = description.trim();
    const trimmedTitle = title.trim();

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetId: asset.id,
          reporterId,
          rawTranscript: trimmedDesc,
          translatedText: trimmedDesc,
          language: "en",
          ...(trimmedTitle.length >= 3 ? { title: trimmedTitle } : {}),
          category,
          severity,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        mode?: "created" | "joined";
        issue?: Issue;
      };

      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to submit report.");
        return;
      }

      setDescription("");
      setTitle("");
      setSuccessMsg(
        data.mode === "joined"
          ? "An open issue already existed — your report was merged into it."
          : "Issue reported! Staff can now see it in the queue.",
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while submitting report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Link href="/" className="hover:text-slate-900 hover:underline">
          ← All assets
        </Link>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{asset.name}</h1>
            <p className="mt-1 text-sm text-slate-600">{asset.location}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ZoneBadge zone={asset.zone_type} />
            {asset.chronic_flag && <ChronicBadge />}
          </div>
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

      {initialIssue ? (
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Active Issue (Duplicate reports merge here)
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                {initialIssue.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <StatusBadge status={initialIssue.status} />
                <SeverityBadge severity={initialIssue.severity} />
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                  {initialIssue.category}
                </span>
                <span className="text-xs font-medium text-slate-700">
                  {initialIssue.report_count}{" "}
                  {initialIssue.report_count === 1 ? "report" : "reports"}
                </span>
                {initialIssue.reopen_count > 0 && (
                  <span className="text-xs font-semibold text-rose-700">
                    Reopened {initialIssue.reopen_count}×
                  </span>
                )}
              </div>
            </div>

            <Link
              href={`/issue/${initialIssue.id}`}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              View timeline →
            </Link>
          </div>

          <form
            onSubmit={handleJoinIssue}
            className="space-y-4 rounded-lg border border-teal-200 bg-teal-50/60 p-4"
          >
            <div>
              <label
                htmlFor="join-note"
                className="block text-sm font-medium text-slate-800"
              >
                Add a quick note (optional)
              </label>
              <input
                id="join-note"
                type="text"
                value={joinNote}
                onChange={(e) => setJoinNote(e.target.value)}
                placeholder="e.g., Still sparking or leaking near the switchboard"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="join-severity"
                className="block text-sm font-medium text-slate-800"
              >
                Severity you observe
              </label>
              <select
                id="join-severity"
                value={joinSeverity}
                onChange={(e) => setJoinSeverity(e.target.value as Severity)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:w-auto"
              >
                {SEVERITIES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting || !reporterId}
              className="w-full rounded-lg bg-teal-700 px-5 py-3 text-base font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Joining issue..." : "I'm seeing this too"}
            </button>
          </form>

          {initialReports.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-semibold text-slate-800">
                Merged Reports ({initialReports.length})
              </h3>
              <ul className="space-y-2">
                {initialReports.map((rep) => (
                  <li
                    key={rep.id ?? `${rep.reporter_id}-${rep.created_at}`}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                  >
                    <p className="text-slate-900">{rep.translated_text}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono">{rep.reporter_id}</span>
                      <span>•</span>
                      <span className="uppercase">{rep.language}</span>
                      <span>•</span>
                      <span className="capitalize">{rep.severity}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Report a Problem
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            No open issue on this asset right now. Describe what is broken or
            unsafe below.
          </p>

          <form onSubmit={handleCreateReport} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="report-description"
                className="block text-sm font-medium text-slate-800"
              >
                What is wrong? <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="report-description"
                required
                minLength={3}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the leak, electrical fault, broken latch, or safety hazard..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="report-title"
                className="block text-sm font-medium text-slate-800"
              >
                Short summary title (optional)
              </label>
              <input
                id="report-title"
                type="text"
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Auto-filled from your description if left blank"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="report-category"
                  className="block text-sm font-medium text-slate-800"
                >
                  Category
                </label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="report-severity"
                  className="block text-sm font-medium text-slate-800"
                >
                  Severity
                </label>
                <select
                  id="report-severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as Severity)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                >
                  {SEVERITIES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !reporterId}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Report"}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
