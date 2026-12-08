import { randomUUID } from "node:crypto";
import { applyReportToAsset } from "./issueLogic";
import type { SubmitReportPayload } from "./schemas";
import { getSupabaseAdmin } from "./supabaseServer";
import type { Asset, Issue, IssueReport } from "./types";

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
