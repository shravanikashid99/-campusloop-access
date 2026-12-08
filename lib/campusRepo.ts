import { randomUUID } from "node:crypto";
import {
  applyReportToAsset,
  applyStaffAction,
  IssueLogicError,
  sortIssuesForStaffQueue,
  verifyIssueFix,
} from "./issueLogic";
import type {
  CreateAssetPayload,
  StaffActionPayload,
  SubmitReportPayload,
  VerifyIssuePayload,
} from "./schemas";
import { buildDemoSeedData } from "./seedData";
import { getSupabaseAdmin } from "./supabaseServer";
import type { Asset, Issue, IssueReport, StatusEvent } from "./types";

export interface AssetWithActiveIssue {
  asset: Asset;
  activeIssue: Issue | null;
}

export interface AssetDetailData {
  asset: Asset;
  activeIssue: Issue | null;
  reports: IssueReport[];
}

export class RepoError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "RepoError";
    this.status = status;
  }
}

/** Lists all campus assets along with their currently active (non-verified_closed) issue, if any. */
export async function listAssetsWithActiveIssues(): Promise<
  AssetWithActiveIssue[]
> {
  const supabase = getSupabaseAdmin();

  const [assetsRes, issuesRes] = await Promise.all([
    supabase.from("assets").select("*").order("name", { ascending: true }),
    supabase
      .from("issues")
      .select("*")
      .neq("status", "verified_closed")
      .order("created_at", { ascending: false }),
  ]);

  if (assetsRes.error) {
    throw new RepoError(500, `Failed to load assets: ${assetsRes.error.message}`);
  }
  if (issuesRes.error) {
    throw new RepoError(500, `Failed to load issues: ${issuesRes.error.message}`);
  }

  const assets = (assetsRes.data ?? []) as Asset[];
  const activeIssues = (issuesRes.data ?? []) as Issue[];
  const issueByAsset = new Map<string, Issue>();

  for (const issue of activeIssues) {
    if (!issueByAsset.has(issue.asset_id)) {
      issueByAsset.set(issue.asset_id, issue);
    }
  }

  return assets.map((asset) => ({
    asset,
    activeIssue: issueByAsset.get(asset.id) ?? null,
  }));
}

/** Fetches a single asset, its active issue (if any), and reports attached to that issue. */
export async function getAssetDetail(
  assetId: string,
): Promise<AssetDetailData | null> {
  const supabase = getSupabaseAdmin();

  const { data: assetData, error: assetError } = await supabase
    .from("assets")
    .select("*")
    .eq("id", assetId)
    .maybeSingle();

  if (assetError) {
    throw new RepoError(500, `Failed to load asset: ${assetError.message}`);
  }
  if (!assetData) {
    return null;
  }

  const asset = assetData as Asset;

  const { data: activeIssueData, error: issueError } = await supabase
    .from("issues")
    .select("*")
    .eq("asset_id", asset.id)
    .neq("status", "verified_closed")
    .maybeSingle();

  if (issueError) {
    throw new RepoError(500, `Failed to load active issue: ${issueError.message}`);
  }

  const activeIssue = (activeIssueData as Issue | null) ?? null;
  let reports: IssueReport[] = [];

  if (activeIssue) {
    const { data: reportsData, error: reportsError } = await supabase
      .from("issue_reports")
      .select("*")
      .eq("issue_id", activeIssue.id)
      .order("created_at", { ascending: false });

    if (reportsError) {
      throw new RepoError(
        500,
        `Failed to load issue reports: ${reportsError.message}`,
      );
    }
    reports = (reportsData ?? []) as IssueReport[];
  }

  return { asset, activeIssue, reports };
}

function deriveTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 72) return cleaned;
  return `${cleaned.slice(0, 69).trimEnd()}...`;
}

/**
 * Submits a report against an asset, automatically merging into an existing
 * non-verified_closed issue or creating a new open issue.
 */
export async function submitReportToDb(
  payload: SubmitReportPayload,
  attempt = 0,
): Promise<{ mode: "created" | "joined"; issue: Issue }> {
  const supabase = getSupabaseAdmin();

  const detail = await getAssetDetail(payload.assetId);
  if (!detail) {
    throw new RepoError(404, "Asset not found.");
  }

  const translatedText = payload.translatedText ?? payload.rawTranscript;
  const title = payload.title ?? deriveTitle(translatedText);

  const result = applyReportToAsset({
    asset: detail.asset,
    existingActiveIssue: detail.activeIssue,
    existingReports: detail.reports,
    input: {
      newIssueId: randomUUID(),
      reporterId: payload.reporterId,
      rawTranscript: payload.rawTranscript,
      translatedText,
      language: payload.language,
      title,
      category: payload.category,
      severity: payload.severity,
    },
  });

  if (result.mode === "created") {
    const { error: insertIssueError } = await supabase
      .from("issues")
      .insert(result.issue);

    if (insertIssueError) {
      // Unique partial index violation means another reporter just opened an issue concurrently.
      if (insertIssueError.code === "23505" && attempt < 1) {
        return submitReportToDb(payload, attempt + 1);
      }
      throw new RepoError(
        500,
        `Failed to create issue: ${insertIssueError.message}`,
      );
    }
  } else {
    const { error: updateIssueError } = await supabase
      .from("issues")
      .update({
        severity: result.issue.severity,
        report_count: result.issue.report_count,
        updated_at: result.issue.updated_at,
      })
      .eq("id", result.issue.id);

    if (updateIssueError) {
      throw new RepoError(
        500,
        `Failed to update issue: ${updateIssueError.message}`,
      );
    }
  }

  const { error: reportError } = await supabase
    .from("issue_reports")
    .insert(result.newReport);

  if (reportError) {
    throw new RepoError(
      500,
      `Failed to save report: ${reportError.message}`,
    );
  }

  const { error: eventsError } = await supabase
    .from("status_events")
    .insert(result.newEvents);

  if (eventsError) {
    throw new RepoError(
      500,
      `Failed to record status event: ${eventsError.message}`,
    );
  }

  return { mode: result.mode, issue: result.issue };
}

export interface DashboardIssueItem {
  issue: Issue;
  asset: Asset;
}

export interface DashboardSummary {
  openCount: number;
  awaitingConfirmationCount: number;
  reopenedCount: number;
  chronicAssetsCount: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  queue: DashboardIssueItem[];
  recentlyClosed: DashboardIssueItem[];
}

/** Loads summary metrics and staff queue sorted by severity, report_count, and oldest first. */
export async function listDashboardData(): Promise<DashboardData> {
  const supabase = getSupabaseAdmin();

  const [assetsRes, issuesRes] = await Promise.all([
    supabase.from("assets").select("*"),
    supabase.from("issues").select("*"),
  ]);

  if (assetsRes.error) {
    throw new RepoError(500, `Failed to load assets: ${assetsRes.error.message}`);
  }
  if (issuesRes.error) {
    throw new RepoError(500, `Failed to load issues: ${issuesRes.error.message}`);
  }

  const assets = (assetsRes.data ?? []) as Asset[];
  const issues = (issuesRes.data ?? []) as Issue[];
  const assetMap = new Map<string, Asset>(assets.map((a) => [a.id, a]));

  const activeIssues = issues.filter((i) => i.status !== "verified_closed");
  const sortedActive = sortIssuesForStaffQueue(activeIssues);

  const closedIssues = issues
    .filter((i) => i.status === "verified_closed")
    .sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
    );

  const summary: DashboardSummary = {
    openCount: activeIssues.filter((i) => i.status === "open").length,
    awaitingConfirmationCount: activeIssues.filter(
      (i) => i.status === "fix_posted",
    ).length,
    reopenedCount: activeIssues.filter((i) => i.reopen_count > 0).length,
    chronicAssetsCount: assets.filter((a) => a.chronic_flag).length,
  };

  const toItems = (list: Issue[]): DashboardIssueItem[] =>
    list
      .map((issue) => {
        const asset = assetMap.get(issue.asset_id);
        return asset ? { issue, asset } : null;
      })
      .filter((item): item is DashboardIssueItem => item !== null);

  return {
    summary,
    queue: toItems(sortedActive),
    recentlyClosed: toItems(closedIssues),
  };
}

export interface IssueDetailData {
  issue: Issue;
  asset: Asset;
  reports: IssueReport[];
  events: StatusEvent[];
}

/** Fetches full issue details, its asset, merged reports, and chronological status_events timeline. */
export async function getIssueDetail(
  issueId: string,
): Promise<IssueDetailData | null> {
  const supabase = getSupabaseAdmin();

  const { data: issueData, error: issueError } = await supabase
    .from("issues")
    .select("*")
    .eq("id", issueId)
    .maybeSingle();

  if (issueError) {
    throw new RepoError(500, `Failed to load issue: ${issueError.message}`);
  }
  if (!issueData) {
    return null;
  }

  const issue = issueData as Issue;

  const [assetRes, reportsRes, eventsRes] = await Promise.all([
    supabase.from("assets").select("*").eq("id", issue.asset_id).single(),
    supabase
      .from("issue_reports")
      .select("*")
      .eq("issue_id", issue.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("status_events")
      .select("*")
      .eq("issue_id", issue.id)
      .order("created_at", { ascending: true }),
  ]);

  if (assetRes.error) {
    throw new RepoError(500, `Failed to load asset: ${assetRes.error.message}`);
  }
  if (reportsRes.error) {
    throw new RepoError(
      500,
      `Failed to load reports: ${reportsRes.error.message}`,
    );
  }
  if (eventsRes.error) {
    throw new RepoError(
      500,
      `Failed to load status events: ${eventsRes.error.message}`,
    );
  }

  return {
    issue,
    asset: assetRes.data as Asset,
    reports: (reportsRes.data ?? []) as IssueReport[],
    events: (eventsRes.data ?? []) as StatusEvent[],
  };
}

function mapLogicError(err: IssueLogicError): RepoError {
  if (err.code === "FORBIDDEN_VERIFIER") {
    return new RepoError(403, err.message);
  }
  if (
    err.code === "INVALID_STATUS_TRANSITION" ||
    err.code === "STAFF_CANNOT_VERIFY_CLOSE"
  ) {
    return new RepoError(409, err.message);
  }
  return new RepoError(400, err.message);
}

/** Transitions an issue via staff action ("start_work" -> in_progress, "post_fix" -> fix_posted). */
export async function performStaffActionOnIssue(
  issueId: string,
  payload: StaffActionPayload,
): Promise<{ issue: Issue }> {
  const supabase = getSupabaseAdmin();

  const { data: issueData, error: issueError } = await supabase
    .from("issues")
    .select("*")
    .eq("id", issueId)
    .maybeSingle();

  if (issueError) {
    throw new RepoError(500, `Failed to load issue: ${issueError.message}`);
  }
  if (!issueData) {
    throw new RepoError(404, "Issue not found.");
  }

  const targetStatus =
    payload.action === "start_work" ? "in_progress" : "fix_posted";

  let transition;
  try {
    transition = applyStaffAction({
      issue: issueData as Issue,
      targetStatus,
      note: payload.note,
    });
  } catch (err) {
    if (err instanceof IssueLogicError) {
      throw mapLogicError(err);
    }
    throw err;
  }

  const { error: updateError } = await supabase
    .from("issues")
    .update({
      status: transition.issue.status,
      updated_at: transition.issue.updated_at,
    })
    .eq("id", issueId);

  if (updateError) {
    throw new RepoError(500, `Failed to update issue: ${updateError.message}`);
  }

  const { error: eventError } = await supabase
    .from("status_events")
    .insert(transition.newEvent);

  if (eventError) {
    throw new RepoError(
      500,
      `Failed to record status event: ${eventError.message}`,
    );
  }

  return { issue: transition.issue };
}

/**
 * Verifies a posted fix as a participating reporter:
 * "works_now" -> verified_closed, "still_broken" -> reopen same issue & flag chronic at 3 reopens.
 */
export async function verifyIssueInDb(
  issueId: string,
  payload: VerifyIssuePayload,
): Promise<{ issue: Issue; asset: Asset; becameChronic: boolean }> {
  const supabase = getSupabaseAdmin();

  const { data: issueData, error: issueError } = await supabase
    .from("issues")
    .select("*")
    .eq("id", issueId)
    .maybeSingle();

  if (issueError) {
    throw new RepoError(500, `Failed to load issue: ${issueError.message}`);
  }
  if (!issueData) {
    throw new RepoError(404, "Issue not found.");
  }

  const issue = issueData as Issue;

  const [assetRes, assetIssuesRes, reportsRes] = await Promise.all([
    supabase.from("assets").select("*").eq("id", issue.asset_id).single(),
    supabase
      .from("issues")
      .select("id, reopen_count")
      .eq("asset_id", issue.asset_id),
    supabase
      .from("issue_reports")
      .select("reporter_id")
      .eq("issue_id", issue.id),
  ]);

  if (assetRes.error) {
    throw new RepoError(500, `Failed to load asset: ${assetRes.error.message}`);
  }
  if (assetIssuesRes.error) {
    throw new RepoError(
      500,
      `Failed to load asset issues: ${assetIssuesRes.error.message}`,
    );
  }
  if (reportsRes.error) {
    throw new RepoError(
      500,
      `Failed to load issue participants: ${reportsRes.error.message}`,
    );
  }

  const participantReporterIds = Array.from(
    new Set(
      ((reportsRes.data ?? []) as { reporter_id: string }[]).map(
        (r) => r.reporter_id,
      ),
    ),
  );

  let verified;
  try {
    verified = verifyIssueFix({
      asset: assetRes.data as Asset,
      issue,
      assetIssues: (assetIssuesRes.data ?? []) as Pick<
        Issue,
        "id" | "reopen_count"
      >[],
      participantReporterIds,
      reporterId: payload.reporterId,
      verdict: payload.verdict,
      note: payload.note,
    });
  } catch (err) {
    if (err instanceof IssueLogicError) {
      throw mapLogicError(err);
    }
    throw err;
  }

  const { error: updateIssueError } = await supabase
    .from("issues")
    .update({
      status: verified.issue.status,
      reopen_count: verified.issue.reopen_count,
      updated_at: verified.issue.updated_at,
    })
    .eq("id", issue.id);

  if (updateIssueError) {
    throw new RepoError(
      500,
      `Failed to update issue: ${updateIssueError.message}`,
    );
  }

  if (verified.becameChronic) {
    const { error: updateAssetError } = await supabase
      .from("assets")
      .update({ chronic_flag: true })
      .eq("id", verified.asset.id);

    if (updateAssetError) {
      throw new RepoError(
        500,
        `Failed to flag chronic asset: ${updateAssetError.message}`,
      );
    }
  }

  const { error: eventsError } = await supabase
    .from("status_events")
    .insert(verified.newEvents);

  if (eventsError) {
    throw new RepoError(
      500,
      `Failed to record status events: ${eventsError.message}`,
    );
  }

  return {
    issue: verified.issue,
    asset: verified.asset,
    becameChronic: verified.becameChronic,
  };
}

/** Resets all demo tables and re-seeds the 6 campus assets, 5 issues, reports, and events. */
export async function resetDemoData(): Promise<void> {
  const supabase = getSupabaseAdmin();
  const seed = buildDemoSeedData();

  const tables = ["status_events", "issue_reports", "issues", "assets"] as const;
  for (const table of tables) {
    const { error } = await supabase
      .from(table)
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) {
      throw new RepoError(
        500,
        `Failed to clear ${table}: ${error.message}`,
      );
    }
  }

  const { error: assetsErr } = await supabase.from("assets").insert(seed.assets);
  if (assetsErr) {
    throw new RepoError(500, `Failed to seed assets: ${assetsErr.message}`);
  }

  const { error: issuesErr } = await supabase.from("issues").insert(seed.issues);
  if (issuesErr) {
    throw new RepoError(500, `Failed to seed issues: ${issuesErr.message}`);
  }

  const { error: reportsErr } = await supabase
    .from("issue_reports")
    .insert(seed.reports);
  if (reportsErr) {
    throw new RepoError(500, `Failed to seed reports: ${reportsErr.message}`);
  }

  const { error: eventsErr } = await supabase
    .from("status_events")
    .insert(seed.events);
  if (eventsErr) {
    throw new RepoError(500, `Failed to seed events: ${eventsErr.message}`);
  }
}

/** Creates a new campus asset/location so students or staff can report problems anywhere on campus. */
export async function createAssetInDb(
  payload: CreateAssetPayload,
): Promise<Asset> {
  const supabase = getSupabaseAdmin();
  const newAsset: Asset = {
    id: randomUUID(),
    name: payload.name,
    location: payload.location,
    zone_type: payload.zoneType,
    chronic_flag: false,
  };

  const { error } = await supabase.from("assets").insert(newAsset);
  if (error) {
    throw new RepoError(500, `Failed to add campus facility: ${error.message}`);
  }

  return newAsset;
}

export interface ReporterIssueItem {
  issue: Issue;
  asset: Asset;
}

/** Lists all issues a given reporter_id has reported or joined, with fix_posted first. */
export async function listIssuesByReporter(
  reporterId: string,
): Promise<ReporterIssueItem[]> {
  const supabase = getSupabaseAdmin();

  const { data: reportRows, error: reportsError } = await supabase
    .from("issue_reports")
    .select("issue_id")
    .eq("reporter_id", reporterId);

  if (reportsError) {
    throw new RepoError(
      500,
      `Failed to load reporter history: ${reportsError.message}`,
    );
  }

  const issueIds = Array.from(
    new Set(
      ((reportRows ?? []) as { issue_id: string }[]).map((r) => r.issue_id),
    ),
  );

  if (issueIds.length === 0) {
    return [];
  }

  const { data: issuesData, error: issuesError } = await supabase
    .from("issues")
    .select("*")
    .in("id", issueIds)
    .order("updated_at", { ascending: false });

  if (issuesError) {
    throw new RepoError(500, `Failed to load issues: ${issuesError.message}`);
  }

  const issues = (issuesData ?? []) as Issue[];
  const assetIds = Array.from(new Set(issues.map((i) => i.asset_id)));

  const { data: assetsData, error: assetsError } = await supabase
    .from("assets")
    .select("*")
    .in("id", assetIds);

  if (assetsError) {
    throw new RepoError(500, `Failed to load assets: ${assetsError.message}`);
  }

  const assetMap = new Map<string, Asset>(
    ((assetsData ?? []) as Asset[]).map((a) => [a.id, a]),
  );

  const statusPriority: Record<Issue["status"], number> = {
    fix_posted: 0,
    open: 1,
    in_progress: 2,
    verified_closed: 3,
  };

  return issues
    .map((issue) => {
      const asset = assetMap.get(issue.asset_id);
      return asset ? { issue, asset } : null;
    })
    .filter((item): item is ReporterIssueItem => item !== null)
    .sort((a, b) => statusPriority[a.issue.status] - statusPriority[b.issue.status]);
}
