CREATE TABLE IF NOT EXISTS blog_redirects (
  old_slug TEXT PRIMARY KEY,
  new_slug TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS blog_redirects_new_slug ON blog_redirects(new_slug);
