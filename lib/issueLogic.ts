import type {
  Asset,
  Category,
  Issue,
  IssueReport,
  IssueStatus,
  Severity,
  StatusEvent,
} from "./types";

export const CHRONIC_REOPEN_THRESHOLD = 3;

const SEVERITY_RANK: Record<Severity, number> = {
  low: 1,
  medium: 2,
  critical: 3,
};

export type IssueLogicErrorCode =
  | "INVALID_STATUS_TRANSITION"
  | "STAFF_CANNOT_VERIFY_CLOSE"
  | "FORBIDDEN_VERIFIER"
  | "INVALID_INPUT";

export class IssueLogicError extends Error {
  readonly code: IssueLogicErrorCode;

  constructor(code: IssueLogicErrorCode, message: string) {
    super(message);
    this.name = "IssueLogicError";
    this.code = code;
  }
}

/** Returns the highest severity across all provided severities (defaults to "low"). */
export function highestSeverity(severities: readonly Severity[]): Severity {
  let best: Severity = "low";
  for (const s of severities) {
    if (SEVERITY_RANK[s] > SEVERITY_RANK[best]) {
      best = s;
    }
  }
  return best;
}

export function compareSeverityDesc(a: Severity, b: Severity): number {
  return SEVERITY_RANK[b] - SEVERITY_RANK[a];
}

export interface SubmitReportInput {
  newIssueId: string;
  reporterId: string;
  rawTranscript: string;
  translatedText: string;
  language: string;
  title: string;
  category: Category;
  severity: Severity;
  now?: string;
}

export interface SubmitReportParams {
  asset: Asset;
  /** Any existing issue on the asset whose status is not "verified_closed". */
  existingActiveIssue: Issue | null;
  /** Existing reports attached to `existingActiveIssue` (used for max severity calculation). */
  existingReports: readonly Pick<IssueReport, "severity">[];
  input: SubmitReportInput;
}

export interface SubmitReportResult {
  mode: "created" | "joined";
  issue: Issue;
  newReport: Omit<IssueReport, "id">;
  newEvents: Omit<StatusEvent, "id">[];
}

/**
 * Rule 1 & Rule 2 & Rule 6:
 * - If the asset has an active issue (status !== "verified_closed"), join it:
 *   increment report_count, recompute highest severity across all reports, add report & event.
 * - Otherwise create a new open issue, add initial report & "reported" event.
 */
export function applyReportToAsset(
  params: SubmitReportParams,
): SubmitReportResult {
  const { asset, existingActiveIssue, existingReports, input } = params;
  const now = input.now ?? new Date().toISOString();

  if (
    existingActiveIssue &&
    existingActiveIssue.status !== "verified_closed"
  ) {
    const nextSeverity = highestSeverity([
      existingActiveIssue.severity,
      ...existingReports.map((r) => r.severity),
      input.severity,
    ]);

    const updatedIssue: Issue = {
      ...existingActiveIssue,
      severity: nextSeverity,
      report_count: existingActiveIssue.report_count + 1,
      updated_at: now,
    };

    const newReport: Omit<IssueReport, "id"> = {
      issue_id: existingActiveIssue.id,
      reporter_id: input.reporterId,
      raw_transcript: input.rawTranscript,
      translated_text: input.translatedText,
      language: input.language,
      severity: input.severity,
      created_at: now,
    };

    const newEvents: Omit<StatusEvent, "id">[] = [
      {
        issue_id: existingActiveIssue.id,
        actor_role: "reporter",
        action: "joined",
        note: input.translatedText,
        created_at: now,
      },
    ];

    return {
      mode: "joined",
      issue: updatedIssue,
      newReport,
      newEvents,
    };
  }

  const createdIssue: Issue = {
    id: input.newIssueId,
    asset_id: asset.id,
    title: input.title,
    category: input.category,
    severity: input.severity,
    status: "open",
    report_count: 1,
    reopen_count: 0,
    created_at: now,
    updated_at: now,
  };

  const newReport: Omit<IssueReport, "id"> = {
    issue_id: createdIssue.id,
    reporter_id: input.reporterId,
    raw_transcript: input.rawTranscript,
    translated_text: input.translatedText,
    language: input.language,
    severity: input.severity,
    created_at: now,
  };

  const newEvents: Omit<StatusEvent, "id">[] = [
    {
      issue_id: createdIssue.id,
      actor_role: "reporter",
      action: "reported",
      note: input.translatedText,
      created_at: now,
    },
  ];

  return {
    mode: "created",
    issue: createdIssue,
    newReport,
    newEvents,
  };
}

export interface StaffTransitionResult {
  issue: Issue;
  newEvent: Omit<StatusEvent, "id">;
}

/**
 * Rule 3 & Rule 6:
 * Staff can transition an issue to "in_progress" or "fix_posted",
 * but can NEVER set "verified_closed".
 */
export function applyStaffAction(params: {
  issue: Issue;
  targetStatus: IssueStatus;
  note?: string;
  now?: string;
}): StaffTransitionResult {
  const { issue, targetStatus, now = new Date().toISOString() } = params;
  const note = (params.note ?? "").trim();

  if (targetStatus === "verified_closed") {
    throw new IssueLogicError(
      "STAFF_CANNOT_VERIFY_CLOSE",
      "Staff cannot set an issue to verified_closed; only participating reporters can confirm a fix.",
    );
  }

  if (issue.status === "verified_closed") {
    throw new IssueLogicError(
      "INVALID_STATUS_TRANSITION",
      "Cannot modify a verified_closed issue.",
    );
  }

  if (targetStatus === "in_progress") {
    if (issue.status !== "open") {
      throw new IssueLogicError(
        "INVALID_STATUS_TRANSITION",
        `Cannot start work on an issue in status "${issue.status}".`,
      );
    }

    return {
      issue: {
        ...issue,
        status: "in_progress",
        updated_at: now,
      },
      newEvent: {
        issue_id: issue.id,
        actor_role: "staff",
        action: "started_work",
        note: note || "Staff started working on this issue.",
        created_at: now,
      },
    };
  }

  if (targetStatus === "fix_posted") {
    if (issue.status !== "open" && issue.status !== "in_progress") {
      throw new IssueLogicError(
        "INVALID_STATUS_TRANSITION",
        `Cannot post fix for an issue in status "${issue.status}".`,
      );
    }

    return {
      issue: {
        ...issue,
        status: "fix_posted",
        updated_at: now,
      },
      newEvent: {
        issue_id: issue.id,
        actor_role: "staff",
        action: "fix_posted",
        note: note || "Staff posted a fix for verification.",
        created_at: now,
      },
    };
  }

  throw new IssueLogicError(
    "INVALID_STATUS_TRANSITION",
    `Unsupported staff target status "${targetStatus}".`,
  );
}

export type VerificationVerdict = "works_now" | "still_broken";

export interface VerifyFixParams {
  asset: Asset;
  issue: Issue;
  /** All issues belonging to `asset` (including `issue`) to sum reopen_count. */
  assetIssues: readonly Pick<Issue, "id" | "reopen_count">[];
  /** Distinct reporter_id values from issue_reports for this issue. */
  participantReporterIds: readonly string[];
  reporterId: string;
  verdict: VerificationVerdict;
  note?: string;
  now?: string;
}

export interface VerifyFixResult {
  issue: Issue;
  asset: Asset;
  totalAssetReopens: number;
  becameChronic: boolean;
  newEvents: Omit<StatusEvent, "id">[];
}

/** Compute total reopen count across all issues for an asset. */
export function sumAssetReopenCount(
  issues: readonly Pick<Issue, "reopen_count">[],
): number {
  return issues.reduce((total, item) => total + item.reopen_count, 0);
}

/**
 * Rule 4, Rule 5, Rule 6:
 * - Only a reporter_id present in issue_reports for this issue can verify.
 * - Issue must currently be in "fix_posted" status.
 * - "works_now" -> status becomes "verified_closed".
 * - "still_broken" -> status becomes "open", reopen_count +1, same issue id kept.
 * - If total reopen_count across the asset's issues reaches 3, set chronic_flag = true
 *   and emit a "system" status_event.
 */
export function verifyIssueFix(params: VerifyFixParams): VerifyFixResult {
  const {
    asset,
    issue,
    assetIssues,
    participantReporterIds,
    reporterId,
    verdict,
    now = new Date().toISOString(),
  } = params;
  const note = (params.note ?? "").trim();

  if (issue.status !== "fix_posted") {
    throw new IssueLogicError(
      "INVALID_STATUS_TRANSITION",
      `Issue must be in "fix_posted" status to verify (current: "${issue.status}").`,
    );
  }

  if (!participantReporterIds.includes(reporterId)) {
    throw new IssueLogicError(
      "FORBIDDEN_VERIFIER",
      "Only a reporter who originally reported or joined this issue can verify the fix.",
    );
  }

  if (verdict === "works_now") {
    const updatedIssue: Issue = {
      ...issue,
      status: "verified_closed",
      updated_at: now,
    };

    const totalAssetReopens = sumAssetReopenCount(
      assetIssues.map((item) =>
        item.id === issue.id ? updatedIssue : item,
      ),
    );

    return {
      issue: updatedIssue,
      asset,
      totalAssetReopens,
      becameChronic: false,
      newEvents: [
        {
          issue_id: issue.id,
          actor_role: "reporter",
          action: "verified_closed",
          note: note || "Reporter confirmed the issue works now.",
          created_at: now,
        },
      ],
    };
  }

  const updatedIssue: Issue = {
    ...issue,
    status: "open",
    reopen_count: issue.reopen_count + 1,
    updated_at: now,
  };

  // Ensure the updated issue's reopen_count is reflected even if caller didn't include it in assetIssues.
  const hasCurrentIssue = assetIssues.some((item) => item.id === issue.id);
  const mergedIssues = hasCurrentIssue
    ? assetIssues.map((item) => (item.id === issue.id ? updatedIssue : item))
    : [...assetIssues, updatedIssue];

  const totalAssetReopens = sumAssetReopenCount(mergedIssues);
  const shouldFlagChronic =
    totalAssetReopens >= CHRONIC_REOPEN_THRESHOLD && !asset.chronic_flag;

  const updatedAsset: Asset = shouldFlagChronic
    ? { ...asset, chronic_flag: true }
    : asset;

  const newEvents: Omit<StatusEvent, "id">[] = [
    {
      issue_id: issue.id,
      actor_role: "reporter",
      action: "reopened",
      note: note || "Reporter confirmed the issue is still broken.",
      created_at: now,
    },
  ];

  if (shouldFlagChronic) {
    newEvents.push({
      issue_id: issue.id,
      actor_role: "system",
      action: "chronic_flagged",
      note: `Asset reached ${totalAssetReopens} reopened fixes and was flagged as a chronic failure.`,
      created_at: now,
    });
  }

  return {
    issue: updatedIssue,
    asset: updatedAsset,
    totalAssetReopens,
    becameChronic: shouldFlagChronic,
    newEvents,
  };
}

/**
 * Sort issues for the staff queue:
 * 1. Highest severity first (critical > medium > low)
 * 2. Highest report_count first
 * 3. Oldest created_at first
 */
export function sortIssuesForStaffQueue<T extends Pick<Issue, "severity" | "report_count" | "created_at">>(
  issues: readonly T[],
): T[] {
  return [...issues].sort((a, b) => {
    const severityDiff = compareSeverityDesc(a.severity, b.severity);
    if (severityDiff !== 0) return severityDiff;

    const countDiff = b.report_count - a.report_count;
    if (countDiff !== 0) return countDiff;

    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}
