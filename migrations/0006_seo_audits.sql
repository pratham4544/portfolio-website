CREATE TABLE IF NOT EXISTS seo_audits (
  id TEXT PRIMARY KEY,
  audit_type TEXT NOT NULL DEFAULT 'on_page',
  trigger_source TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'running',
  total_pages INTEGER NOT NULL DEFAULT 0,
  healthy_pages INTEGER NOT NULL DEFAULT 0,
  issue_count INTEGER NOT NULL DEFAULT 0,
  seo_score REAL,
  summary_json TEXT NOT NULL DEFAULT '{}',
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_seo_audits_created_at ON seo_audits(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_seo_audits_status ON seo_audits(status);

CREATE TABLE IF NOT EXISTS seo_audit_results (
  audit_id TEXT NOT NULL,
  page_path TEXT NOT NULL,
  seo_score REAL NOT NULL DEFAULT 100,
  issue_count INTEGER NOT NULL DEFAULT 0,
  details_json TEXT NOT NULL DEFAULT '{}',
  PRIMARY KEY (audit_id, page_path),
  FOREIGN KEY (audit_id) REFERENCES seo_audits(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_seo_audit_results_page ON seo_audit_results(page_path);

CREATE TABLE IF NOT EXISTS seo_issues (
  id TEXT PRIMARY KEY,
  issue_key TEXT NOT NULL UNIQUE,
  page_path TEXT NOT NULL,
  severity TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  recommendation TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  first_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TEXT,
  last_audit_id TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_seo_issues_status_severity ON seo_issues(status, severity);
CREATE INDEX IF NOT EXISTS idx_seo_issues_page ON seo_issues(page_path);
