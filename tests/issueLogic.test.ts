import { describe, expect, it } from "vitest";
import {
  applyReportToAsset,
  applyStaffAction,
  highestSeverity,
  IssueLogicError,
  sortIssuesForStaffQueue,
  verifyIssueFix,
} from "@/lib/issueLogic";
import type { Asset, Issue, IssueReport } from "@/lib/types";

const baseAsset: Asset = {
  id: "11111111-1111-4111-8111-111111111101",
  name: "Hostel B Water Cooler #2",
  location: "Hostel B, Ground Floor",
  zone_type: "hostel",
  chronic_flag: false,
};

function makeIssue(overrides: Partial<Issue> = {}): Issue {
  return {
    id: "22222222-2222-4222-8222-222222222201",
    asset_id: baseAsset.id,
    title: "Water cooler leaking",
    category: "plumbing",
    severity: "low",
    status: "open",
    report_count: 1,
    reopen_count: 0,
    created_at: "2026-12-01T10:00:00.000Z",
    updated_at: "2026-12-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("Campus Loop business rules (lib/issueLogic.ts)", () => {
  describe("Rule 1 & Rule 6: Create vs. join existing non-closed issue + status_events", () => {
    it("creates a new open issue when the asset has no active issue", () => {
      const result = applyReportToAsset({
        asset: baseAsset,
        existingActiveIssue: null,
        existingReports: [],
        input: {
          newIssueId: "issue-new-1",
          reporterId: "reporter-a",
          rawTranscript: "Paani beh raha hai",
          translatedText: "Water is leaking",
          language: "hi",
          title: "Water cooler leaking",
          category: "plumbing",
          severity: "medium",
          now: "2026-12-08T10:00:00.000Z",
        },
      });

      expect(result.mode).toBe("created");
      expect(result.issue).toMatchObject({
        id: "issue-new-1",
        asset_id: baseAsset.id,
        status: "open",
        severity: "medium",
        report_count: 1,
        reopen_count: 0,
      });
      expect(result.newReport).toMatchObject({
        issue_id: "issue-new-1",
        reporter_id: "reporter-a",
        language: "hi",
      });
      expect(result.newEvents).toEqual([
        {
          issue_id: "issue-new-1",
          actor_role: "reporter",
          action: "reported",
          note: "Water is leaking",
          created_at: "2026-12-08T10:00:00.000Z",
        },
      ]);
    });

    it("creates a new issue if the only prior issue is verified_closed", () => {
      const closedIssue = makeIssue({ id: "issue-old", status: "verified_closed" });
      const result = applyReportToAsset({
        asset: baseAsset,
        existingActiveIssue: closedIssue,
        existingReports: [{ severity: "critical" }],
        input: {
          newIssueId: "issue-new-2",
          reporterId: "reporter-b",
          rawTranscript: "Button stuck",
          translatedText: "Button stuck",
          language: "en",
          title: "Cooler button stuck",
          category: "equipment",
          severity: "low",
          now: "2026-12-08T11:00:00.000Z",
        },
      });

      expect(result.mode).toBe("created");
      expect(result.issue.id).toBe("issue-new-2");
      expect(result.issue.report_count).toBe(1);
    });

    it.each(["open", "in_progress", "fix_posted"] as const)(
      "joins existing %s issue instead of creating a new one",
      (status) => {
        const activeIssue = makeIssue({
          id: "issue-active-1",
          status,
          report_count: 2,
          severity: "low",
        });

        const result = applyReportToAsset({
          asset: baseAsset,
          existingActiveIssue: activeIssue,
          existingReports: [{ severity: "low" }, { severity: "low" }],
          input: {
            newIssueId: "should-not-be-used",
            reporterId: "reporter-c",
            rawTranscript: "Still dripping",
            translatedText: "Still dripping",
            language: "en",
            title: "Ignored new title",
            category: "plumbing",
            severity: "low",
            now: "2026-12-08T12:00:00.000Z",
          },
        });

        expect(result.mode).toBe("joined");
        expect(result.issue.id).toBe("issue-active-1");
        expect(result.issue.report_count).toBe(3);
        expect(result.newReport.issue_id).toBe("issue-active-1");
        expect(result.newEvents).toEqual([
          {
            issue_id: "issue-active-1",
            actor_role: "reporter",
            action: "joined",
            note: "Still dripping",
            created_at: "2026-12-08T12:00:00.000Z",
          },
        ]);
      },
    );
  });

  describe("Rule 2: Issue severity is the highest severity among all reports", () => {
    it("escalates severity when a higher-severity report joins", () => {
      const existing = makeIssue({ severity: "low", report_count: 1 });
      const existingReports: Pick<IssueReport, "severity">[] = [
        { severity: "low" },
      ];

      const result = applyReportToAsset({
        asset: baseAsset,
        existingActiveIssue: existing,
        existingReports,
        input: {
          newIssueId: "unused",
          reporterId: "reporter-d",
          rawTranscript: "Sparking wire",
          translatedText: "Sparking wire near water",
          language: "en",
          title: "Sparking wire",
          category: "electrical",
          severity: "critical",
        },
      });

      expect(result.issue.severity).toBe("critical");
    });

    it("never downgrades severity when a lower-severity report joins", () => {
      const existing = makeIssue({ severity: "critical", report_count: 1 });
      const result = applyReportToAsset({
        asset: baseAsset,
        existingActiveIssue: existing,
        existingReports: [{ severity: "critical" }],
        input: {
          newIssueId: "unused",
          reporterId: "reporter-e",
          rawTranscript: "Minor drip",
          translatedText: "Minor drip",
          language: "en",
          title: "Minor drip",
          category: "plumbing",
          severity: "low",
        },
      });

      expect(result.issue.severity).toBe("critical");
      expect(highestSeverity(["low", "medium", "low"])).toBe("medium");
    });
  });

  describe("Rule 3 & Rule 6: Staff transitions and verified_closed prohibition", () => {
    it("allows staff to start work and post fix, writing status_events", () => {
      const openIssue = makeIssue({ status: "open" });

      const started = applyStaffAction({
        issue: openIssue,
        targetStatus: "in_progress",
        note: "Inspecting valve",
        now: "2026-12-08T13:00:00.000Z",
      });
      expect(started.issue.status).toBe("in_progress");
      expect(started.newEvent).toEqual({
        issue_id: openIssue.id,
        actor_role: "staff",
        action: "started_work",
        note: "Inspecting valve",
        created_at: "2026-12-08T13:00:00.000Z",
      });

      const fixPosted = applyStaffAction({
        issue: started.issue,
        targetStatus: "fix_posted",
        note: "Replaced pipe elbow",
        now: "2026-12-08T14:00:00.000Z",
      });
      expect(fixPosted.issue.status).toBe("fix_posted");
      expect(fixPosted.newEvent).toEqual({
        issue_id: openIssue.id,
        actor_role: "staff",
        action: "fix_posted",
        note: "Replaced pipe elbow",
        created_at: "2026-12-08T14:00:00.000Z",
      });
    });

    it("forbids staff from ever setting verified_closed", () => {
      const fixPostedIssue = makeIssue({ status: "fix_posted" });

      expect(() =>
        applyStaffAction({
          issue: fixPostedIssue,
          targetStatus: "verified_closed",
        }),
      ).toThrowError(IssueLogicError);

      try {
        applyStaffAction({
          issue: fixPostedIssue,
          targetStatus: "verified_closed",
        });
      } catch (err) {
        expect((err as IssueLogicError).code).toBe("STAFF_CANNOT_VERIFY_CLOSE");
      }
    });
  });

  describe("Rule 4, Rule 5 & Rule 6: Reporter-only verification, reopen, and chronic flagging", () => {
    it("rejects verification by a non-participating reporter", () => {
      const fixPosted = makeIssue({ status: "fix_posted" });

      expect(() =>
        verifyIssueFix({
          asset: baseAsset,
          issue: fixPosted,
          assetIssues: [fixPosted],
          participantReporterIds: ["reporter-a", "reporter-b"],
          reporterId: "stranger-reporter",
          verdict: "works_now",
        }),
      ).toThrowError(IssueLogicError);

      try {
        verifyIssueFix({
          asset: baseAsset,
          issue: fixPosted,
          assetIssues: [fixPosted],
          participantReporterIds: ["reporter-a"],
          reporterId: "stranger-reporter",
          verdict: "still_broken",
        });
      } catch (err) {
        expect((err as IssueLogicError).code).toBe("FORBIDDEN_VERIFIER");
      }
    });

    it("allows a participating reporter to verify works_now -> verified_closed", () => {
      const fixPosted = makeIssue({ status: "fix_posted" });

      const result = verifyIssueFix({
        asset: baseAsset,
        issue: fixPosted,
        assetIssues: [fixPosted],
        participantReporterIds: ["reporter-a", "reporter-b"],
        reporterId: "reporter-b",
        verdict: "works_now",
        note: "Water is cold and no leak",
        now: "2026-12-08T15:00:00.000Z",
      });

      expect(result.issue.id).toBe(fixPosted.id);
      expect(result.issue.status).toBe("verified_closed");
      expect(result.asset.chronic_flag).toBe(false);
      expect(result.newEvents).toEqual([
        {
          issue_id: fixPosted.id,
          actor_role: "reporter",
          action: "verified_closed",
          note: "Water is cold and no leak",
          created_at: "2026-12-08T15:00:00.000Z",
        },
      ]);
    });

    it("reopens the SAME issue on still_broken and increments reopen_count without chronic flag below 3", () => {
      const fixPosted = makeIssue({ status: "fix_posted", reopen_count: 1 });

      const result = verifyIssueFix({
        asset: baseAsset,
        issue: fixPosted,
        assetIssues: [fixPosted],
        participantReporterIds: ["reporter-a"],
        reporterId: "reporter-a",
        verdict: "still_broken",
        note: "Leaking again",
        now: "2026-12-08T16:00:00.000Z",
      });

      expect(result.issue.id).toBe(fixPosted.id);
      expect(result.issue.status).toBe("open");
      expect(result.issue.reopen_count).toBe(2);
      expect(result.totalAssetReopens).toBe(2);
      expect(result.becameChronic).toBe(false);
      expect(result.asset.chronic_flag).toBe(false);
      expect(result.newEvents).toEqual([
        {
          issue_id: fixPosted.id,
          actor_role: "reporter",
          action: "reopened",
          note: "Leaking again",
          created_at: "2026-12-08T16:00:00.000Z",
        },
      ]);
    });

    it("flags asset as chronic and emits a system status_event when total asset reopen_count reaches 3", () => {
      const priorClosedIssue = makeIssue({
        id: "issue-prior",
        status: "verified_closed",
        reopen_count: 2,
      });
      const currentFixPosted = makeIssue({
        id: "issue-current",
        status: "fix_posted",
        reopen_count: 0,
      });

      const result = verifyIssueFix({
        asset: baseAsset,
        issue: currentFixPosted,
        assetIssues: [priorClosedIssue, currentFixPosted],
        participantReporterIds: ["reporter-a"],
        reporterId: "reporter-a",
        verdict: "still_broken",
        note: "Failed a third time on this asset",
        now: "2026-12-08T17:00:00.000Z",
      });

      expect(result.issue.id).toBe("issue-current");
      expect(result.issue.status).toBe("open");
      expect(result.issue.reopen_count).toBe(1);
      expect(result.totalAssetReopens).toBe(3);
      expect(result.becameChronic).toBe(true);
      expect(result.asset.chronic_flag).toBe(true);
      expect(result.newEvents).toEqual([
        {
          issue_id: "issue-current",
          actor_role: "reporter",
          action: "reopened",
          note: "Failed a third time on this asset",
          created_at: "2026-12-08T17:00:00.000Z",
        },
        {
          issue_id: "issue-current",
          actor_role: "system",
          action: "chronic_flagged",
          note: "Asset reached 3 reopened fixes and was flagged as a chronic failure.",
          created_at: "2026-12-08T17:00:00.000Z",
        },
      ]);
    });

    it("does not emit duplicate chronic_flagged event if asset is already chronic", () => {
      const chronicAsset: Asset = { ...baseAsset, chronic_flag: true };
      const fixPosted = makeIssue({ status: "fix_posted", reopen_count: 3 });

      const result = verifyIssueFix({
        asset: chronicAsset,
        issue: fixPosted,
        assetIssues: [fixPosted],
        participantReporterIds: ["reporter-a"],
        reporterId: "reporter-a",
        verdict: "still_broken",
        note: "Broke a fourth time",
      });

      expect(result.totalAssetReopens).toBe(4);
      expect(result.becameChronic).toBe(false);
      expect(result.newEvents).toHaveLength(1);
      expect(result.newEvents[0]?.action).toBe("reopened");
    });
  });

  describe("Staff queue sorting helper", () => {
    it("sorts by severity desc, then report_count desc, then oldest created_at asc", () => {
      const low = makeIssue({
        id: "low",
        severity: "low",
        report_count: 10,
        created_at: "2026-12-01T00:00:00.000Z",
      });
      const critFew = makeIssue({
        id: "crit-few",
        severity: "critical",
        report_count: 1,
        created_at: "2026-12-01T00:00:00.000Z",
      });
      const critManyNewer = makeIssue({
        id: "crit-many-newer",
        severity: "critical",
        report_count: 3,
        created_at: "2026-12-03T00:00:00.000Z",
      });
      const critManyOlder = makeIssue({
        id: "crit-many-older",
        severity: "critical",
        report_count: 3,
        created_at: "2026-12-02T00:00:00.000Z",
      });

      const sorted = sortIssuesForStaffQueue([
        low,
        critFew,
        critManyNewer,
        critManyOlder,
      ]);

      expect(sorted.map((i) => i.id)).toEqual([
        "crit-many-older",
        "crit-many-newer",
        "crit-few",
        "low",
      ]);
    });
  });
});
