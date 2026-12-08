"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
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
  const { showToast } = useToast();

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

  function applyTriageToConfirmScreen(payload: {
    triage: TriageResult;
    source: "gemini" | "fallback";
    warning?: string;
  }) {
    setErrorMsg(null);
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
      showToast(
        data.mode === "joined"
          ? "Joined the open issue! You can verify the fix later."
          : "Issue reported! Staff can now see it in the queue.",
        "success",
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

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to join this issue.");
        return;
      }

      setJoinNote("");
      showToast(
        "Joined! You will be able to verify when staff posts a fix.",
        "success",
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
      showToast(
        data.mode === "joined"
          ? "Merged into existing open issue."
          : "Issue reported! Staff can now see it in the queue.",
        "success",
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
      <div>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All assets
        </Link>
      </div>

      {/* Asset Header Card */}
      <Card highlighted={asset.chronic_flag}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {asset.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{asset.location}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ZoneBadge zone={asset.zone_type} />
            {asset.chronic_flag && <ChronicBadge />}
          </div>
        </div>
      </Card>

      <div aria-live="polite" className="space-y-2">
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
              className="text-xs font-semibold underline hover:text-red-950"
            >
              Dismiss
            </button>
          </div>
        )}
        {noticeMsg && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950">
            {noticeMsg}
          </div>
        )}
      </div>

      {pendingTriage && (
        <Card
          accentLeft="indigo"
          className="border-indigo-300 ring-2 ring-indigo-100"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Confirm & Edit Before Submitting
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                pendingTriage.source === "gemini"
                  ? "bg-indigo-100 text-indigo-800"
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
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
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
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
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
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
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
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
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
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                >
                  {SEVERITIES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">
                Original transcript:
              </span>{" "}
              {pendingTriage.transcript}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                size="lg"
                loading={submitting}
                disabled={!reporterId}
              >
                {initialIssue
                  ? "Confirm & Join Issue"
                  : "Confirm & Submit Report"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => setPendingTriage(null)}
              >
                Discard
              </Button>
            </div>
          </form>
        </Card>
      )}

      {initialIssue ? (
        <Card className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                Active Issue — Duplicate reports merge here
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                {initialIssue.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={initialIssue.status} />
                <SeverityBadge severity={initialIssue.severity} />
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                  {initialIssue.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {initialIssue.report_count}{" "}
                  {initialIssue.report_count === 1
                    ? "person affected"
                    : "people affected"}
                </span>
              </div>
            </div>

            <Link
              href={`/issue/${initialIssue.id}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              View timeline
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <form
            onSubmit={handleJoinIssue}
            className="space-y-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4"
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
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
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
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 sm:w-auto"
              >
                {SEVERITIES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={submitting}
              disabled={!reporterId}
            >
              I&apos;m seeing this too
            </Button>
          </form>

          <VoiceTriageBox
            assetName={asset.name}
            disabled={submitting}
            onTriaged={applyTriageToConfirmScreen}
            onNotice={(msg) => setNoticeMsg(msg)}
          />

          {initialReports.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-semibold text-slate-800">
                Merged Reports ({initialReports.length})
              </h3>
              <ul className="space-y-2">
                {initialReports.map((rep) => (
                  <li
                    key={rep.id ?? `${rep.reporter_id}-${rep.created_at}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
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
        </Card>
      ) : (
        <Card className="space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Report a Problem
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              No open issue on this asset right now. Use voice or type below.
            </p>
          </div>

          <VoiceTriageBox
            assetName={asset.name}
            disabled={submitting}
            onTriaged={applyTriageToConfirmScreen}
            onNotice={(msg) => setNoticeMsg(msg)}
          />

          <form onSubmit={handleCreateDirectReport} className="space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">
                Quick student presets (tap to fill):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Leaking water near electrical switchboard",
                  "Equipment not turning on or tripping breaker",
                  "Safety guard or door latch is loose",
                  "Bad smell or hygiene issue around unit",
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setDescription(sample)}
                    className="rounded-xl border border-slate-900 bg-lime-100 px-2.5 py-1 text-xs font-semibold text-slate-900 hover:bg-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="report-description"
                className="block text-sm font-medium text-slate-800"
              >
                Or type it <span className="text-red-600">*</span>
              </label>
              <textarea
                id="report-description"
                required
                minLength={3}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the leak, electrical fault, broken latch, or safety hazard..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                loading={classifyingText}
                disabled={description.trim().length < 3}
                onClick={handleAnalyzeText}
              >
                <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Auto-classify & review text
              </Button>
              <span className="text-xs text-slate-500">
                Uses Gemini AI when configured, or keyword fallback.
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
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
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
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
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
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                >
                  {SEVERITIES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={submitting}
              disabled={!reporterId}
            >
              Submit Report
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
