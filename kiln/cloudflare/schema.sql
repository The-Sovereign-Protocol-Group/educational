-- Cloudflare D1 (SQLite) schema for Kiln academy.
-- Apply with:  wrangler d1 execute kiln-db --file=cloudflare/schema.sql [--remote]
-- Identity is an anonymous, device-generated UUID (client_id). Swap in your auth
-- provider's user id by sending it as the x-client-id header.

CREATE TABLE IF NOT EXISTS progress (
  client_id           TEXT    NOT NULL,
  module_id           TEXT    NOT NULL,
  lesson_completed    INTEGER NOT NULL DEFAULT 0 CHECK (lesson_completed IN (0, 1)),
  challenge_completed INTEGER NOT NULL DEFAULT 0 CHECK (challenge_completed IN (0, 1)),
  best_passed         INTEGER NOT NULL DEFAULT 0,
  best_total          INTEGER NOT NULL DEFAULT 0,
  hints_used          INTEGER NOT NULL DEFAULT 0 CHECK (hints_used BETWEEN 0 AND 3),
  updated_at          INTEGER NOT NULL,
  PRIMARY KEY (client_id, module_id)
);

CREATE TABLE IF NOT EXISTS submissions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id    TEXT    NOT NULL,
  client_ref   TEXT    NOT NULL,           -- id minted on the device; makes pushes idempotent
  module_id    TEXT    NOT NULL,
  language     TEXT    NOT NULL CHECK (language IN ('javascript', 'typescript')),
  kind         TEXT    NOT NULL CHECK (kind IN ('run', 'submit')),
  passed       INTEGER NOT NULL CHECK (passed IN (0, 1)),
  passed_count INTEGER NOT NULL,
  total_count  INTEGER NOT NULL,
  duration_ms  INTEGER NOT NULL,
  code         TEXT    NOT NULL,
  created_at   INTEGER NOT NULL,
  UNIQUE (client_id, client_ref)
);
CREATE INDEX IF NOT EXISTS submissions_client_idx ON submissions (client_id, created_at DESC);

CREATE TABLE IF NOT EXISTS assessments (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id             TEXT    NOT NULL,
  client_ref            TEXT    NOT NULL,
  score                 INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  correctness           INTEGER NOT NULL,
  edge_cases            INTEGER NOT NULL,
  speed                 INTEGER NOT NULL,
  duration_ms           INTEGER NOT NULL,
  level                 TEXT    NOT NULL CHECK (level IN ('basic', 'intermediate', 'advanced')),
  breakdown             TEXT    NOT NULL,  -- JSON: [{ topic, tier, moduleId, score }]
  recommended_module_id TEXT    NOT NULL,
  created_at            INTEGER NOT NULL,
  UNIQUE (client_id, client_ref)
);
CREATE INDEX IF NOT EXISTS assessments_client_idx ON assessments (client_id, created_at DESC);
