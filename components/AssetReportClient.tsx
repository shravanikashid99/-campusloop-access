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
import { VoiceTriageBox } from "@/components/VoiceTriageBox";
import type { TriageResult } from "@/lib/schemas";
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

interface PendingTriageState {
  source: "gemini" | "fallback";
  warning?: string;
  transcript: string;
  language: string;
  translated_text: string;
  title: string;
  category: Category;
  severity: Severity;
}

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

  const [pendingTriage, setPendingTriage] =
    useState<PendingTriageState | null>(null);
  const [classifyingText, setClassifyingText] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function applyTriageToConfirmScreen(payload: {
    triage: TriageResult;
    source: "gemini" | "fallback";
    warning?: string;
  }) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setNoticeMsg(payload.warning ?? null);
    setPendingTriage({
      source: payload.source,
      warning: payload.warning,
      ...payload.triage,
    });
  }

  async function handleAnalyzeText() {
    const trimmed = description.trim();
    if (trimmed.length < 3) {
      setErrorMsg("Please type at least 3 characters before classifying.");
      return;
    }

    setClassifyingText(true);
    setErrorMsg(null);
    setNoticeMsg(null);

    try {
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, assetName: asset.name }),
      });

      const data = (await res.json()) as {
        source?: "gemini" | "fallback";
        warning?: string;
        error?: string;
        triage?: TriageResult;
      };

      if (!res.ok || !data.triage) {
        setErrorMsg(data.error ?? "Failed to classify text.");
        return;
      }

      applyTriageToConfirmScreen({
        triage: data.triage,
        source: data.source === "gemini" ? "gemini" : "fallback",
        warning: data.warning,
      });
    } catch {
      setErrorMsg("Network error while classifying report.");
    } finally {
      setClassifyingText(false);
    }
  }

  async function handleConfirmTriageSubmit(e: FormEvent) {
    e.preventDefault();
    if (!reporterId || !pendingTriage) return;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetId: asset.id,
          reporterId,
          rawTranscript: pendingTriage.transcript,
          translatedText: pendingTriage.translated_text,
          language: pendingTriage.language,
          title: pendingTriage.title,
          category: pendingTriage.category,
          severity: pendingTriage.severity,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        mode?: "created" | "joined";
      };

      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to submit report.");
        return;
      }

      setPendingTriage(null);
      setDescription("");
      setTitle("");
      setJoinNote("");
      setNoticeMsg(null);
      setSuccessMsg(
        data.mode === "joined"
          ? "Report merged into the active issue. You can verify the fix once staff resolves it."
          : "Issue reported! Staff can now see it in the queue.",
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while submitting report.");
    } finally {
      setSubmitting(false);
    }
  }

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

  async function handleCreateDirectReport(e: FormEvent) {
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
        {noticeMsg && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950">
            {noticeMsg}
          </div>
        )}
        {successMsg && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            {successMsg}
          </div>
        )}
      </div>

      {pendingTriage && (
        <section
          aria-labelledby="confirm-triage-heading"
          className="rounded-xl border-2 border-teal-500 bg-white p-6 shadow-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="confirm-triage-heading"
              className="text-lg font-bold text-slate-900"
            >
              Confirm & Edit Before Submitting
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                pendingTriage.source === "gemini"
                  ? "bg-teal-100 text-teal-900"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              {pendingTriage.source === "gemini"
                ? "AI Triage (Gemini)"
                : "Keyword Fallback"}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Review the transcription, translation, and classification below, and
            edit anything before submitting.
          </p>

          <form onSubmit={handleConfirmTriageSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="confirm-title"
                className="block text-sm font-medium text-slate-800"
              >
                Issue title
              </label>
              <input
                id="confirm-title"
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={pendingTriage.title}
                onChange={(e) =>
                  setPendingTriage({ ...pendingTriage, title: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-translated"
                className="block text-sm font-medium text-slate-800"
              >
                English description
              </label>
              <textarea
                id="confirm-translated"
                rows={3}
                required
                minLength={3}
                value={pendingTriage.translated_text}
                onChange={(e) =>
                  setPendingTriage({
                    ...pendingTriage,
                    translated_text: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="confirm-language"
                  className="block text-sm font-medium text-slate-800"
                >
                  Detected language
                </label>
                <input
                  id="confirm-language"
                  type="text"
                  required
                  value={pendingTriage.language}
                  onChange={(e) =>
                    setPendingTriage({
                      ...pendingTriage,
                      language: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-category"
                  className="block text-sm font-medium text-slate-800"
                >
                  Category
                </label>
                <select
                  id="confirm-category"
                  value={pendingTriage.category}
                  onChange={(e) =>
                    setPendingTriage({
                      ...pendingTriage,
                      category: e.target.value as Category,
                    })
                  }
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
                  htmlFor="confirm-severity"
                  className="block text-sm font-medium text-slate-800"
                >
                  Severity
                </label>
                <select
                  id="confirm-severity"
                  value={pendingTriage.severity}
                  onChange={(e) =>
                    setPendingTriage({
                      ...pendingTriage,
                      severity: e.target.value as Severity,
                    })
                  }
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

            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">
                Original transcript:
              </span>{" "}
              {pendingTriage.transcript}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={submitting || !reporterId}
                className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
              >
                {submitting
                  ? "Submitting..."
                  : initialIssue
                    ? "Confirm & Join Issue"
                    : "Confirm & Submit Report"}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setPendingTriage(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Discard
              </button>
            </div>
          </form>
        </section>
      )}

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

          <VoiceTriageBox
            assetName={asset.name}
            disabled={submitting}
            onTriaged={applyTriageToConfirmScreen}
            onNotice={(msg) => setNoticeMsg(msg)}
          />

          <form
            onSubmit={handleJoinIssue}
            className="space-y-4 rounded-lg border border-teal-200 bg-teal-50/60 p-4"
          >
            <div>
              <label
                htmlFor="join-note"
                className="block text-sm font-medium text-slate-800"
              >
                Or add a quick text note (optional)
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
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Report a Problem
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Record a voice note in any language or type a description below.
            </p>
          </div>

          <VoiceTriageBox
            assetName={asset.name}
            disabled={submitting}
            onTriaged={applyTriageToConfirmScreen}
            onNotice={(msg) => setNoticeMsg(msg)}
          />

          <form onSubmit={handleCreateDirectReport} className="space-y-4">
            <div>
              <label
                htmlFor="report-description"
                className="block text-sm font-medium text-slate-800"
              >
                Or describe what is wrong <span className="text-rose-600">*</span>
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

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={classifyingText || description.trim().length < 3}
                onClick={handleAnalyzeText}
                className="rounded-lg border border-teal-700 bg-white px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {classifyingText
                  ? "Classifying..."
                  : "Auto-classify & review text"}
              </button>
              <span className="text-xs text-slate-500">
                Uses Gemini AI when configured, or keyword fallback otherwise.
              </span>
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
