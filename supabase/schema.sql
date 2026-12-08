-- Campus Loop database schema
-- Access exclusively from server code using the Supabase service role key.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text NOT NULL,
  zone_type text NOT NULL CHECK (zone_type IN ('hostel', 'lab', 'workshop')),
  chronic_flag boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL CHECK (
    category IN ('electrical', 'plumbing', 'structural', 'equipment', 'hygiene', 'other')
  ),
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'critical')),
  status text NOT NULL CHECK (
    status IN ('open', 'in_progress', 'fix_posted', 'verified_closed')
  ),
  report_count integer NOT NULL DEFAULT 1 CHECK (report_count >= 1),
  reopen_count integer NOT NULL DEFAULT 0 CHECK (reopen_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS issue_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  reporter_id text NOT NULL,
  raw_transcript text NOT NULL,
  translated_text text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  severity text NOT NULL DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'critical')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS status_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  actor_role text NOT NULL CHECK (actor_role IN ('reporter', 'staff', 'system')),
  action text NOT NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for common queries and single-active-issue invariant per asset
CREATE INDEX IF NOT EXISTS idx_issues_asset_id ON issues(asset_id);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_issues_one_active_per_asset
  ON issues(asset_id)
  WHERE status <> 'verified_closed';
CREATE INDEX IF NOT EXISTS idx_issue_reports_issue_id ON issue_reports(issue_id);
CREATE INDEX IF NOT EXISTS idx_issue_reports_reporter ON issue_reports(issue_id, reporter_id);
CREATE INDEX IF NOT EXISTS idx_status_events_issue_id ON status_events(issue_id, created_at);

-- Enable Row Level Security with no public policies (service role only)
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_events ENABLE ROW LEVEL SECURITY;

-- Defense-in-depth: revoke direct table privileges from public/anon/authenticated roles
REVOKE ALL ON TABLE assets, issues, issue_reports, status_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE assets, issues, issue_reports, status_events TO service_role;
