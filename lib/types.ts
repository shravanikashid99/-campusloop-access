export type ZoneType = "hostel" | "lab" | "workshop";

export type Category =
  | "electrical"
  | "plumbing"
  | "structural"
  | "equipment"
  | "hygiene"
  | "other";

export type Severity = "low" | "medium" | "critical";

export type IssueStatus =
  | "open"
  | "in_progress"
  | "fix_posted"
  | "verified_closed";

export type ActorRole = "reporter" | "staff" | "system";

export interface Asset {
  id: string;
  name: string;
  location: string;
  zone_type: ZoneType;
  chronic_flag: boolean;
}

export interface Issue {
  id: string;
  asset_id: string;
  title: string;
  category: Category;
  severity: Severity;
  status: IssueStatus;
  report_count: number;
  reopen_count: number;
  created_at: string;
  updated_at: string;
}

export interface IssueReport {
  id?: string;
  issue_id: string;
  reporter_id: string;
  raw_transcript: string;
  translated_text: string;
  language: string;
  severity: Severity;
  created_at: string;
}

export interface StatusEvent {
  id?: string;
  issue_id: string;
  actor_role: ActorRole;
  action: string;
  note: string;
  created_at: string;
}
