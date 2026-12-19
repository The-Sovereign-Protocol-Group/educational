-- Lattice Academy — Cloudflare D1 schema (optional sync; the app works fully offline without it)
-- Apply with:  wrangler d1 execute lattice --file=./schema.sql

CREATE TABLE IF NOT EXISTS progress (
  sync_id    TEXT PRIMARY KEY,            -- anonymous sync code, e.g. LT-AB12CD (no accounts, no emails)
  data       TEXT NOT NULL,               -- JSON progress document (attempts, read lessons, drafts, hints)
  updated_at INTEGER NOT NULL             -- unix ms
);

CREATE TABLE IF NOT EXISTS attempts (
  id           TEXT PRIMARY KEY,
  sync_id      TEXT NOT NULL,
  challenge_id TEXT NOT NULL,
  lang         TEXT NOT NULL CHECK (lang IN ('js','ts','py','rs')),
  passed       INTEGER NOT NULL,          -- 0/1
  pass_count   INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  score        INTEGER NOT NULL,
  ms           INTEGER NOT NULL,
  created_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_attempts_sync ON attempts (sync_id, created_at DESC);

CREATE TABLE IF NOT EXISTS shared_solutions (
  id           TEXT PRIMARY KEY,          -- public id, prefixed "d-"
  challenge_id TEXT NOT NULL,
  lang         TEXT NOT NULL CHECK (lang IN ('js','ts','py','rs')),
  code         TEXT NOT NULL,
  score        INTEGER,
  created_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,                -- "<ip-hash>:<minute>"
  hits   INTEGER NOT NULL
);
