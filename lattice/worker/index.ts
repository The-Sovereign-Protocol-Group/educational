/**
 * Lattice Academy — Cloudflare Worker backend (optional).
 *
 * The SPA works 100% without this: progress lives in localStorage and Rust falls back to
 * offline compiler guidance. When deployed, the Worker adds:
 *   - GET/PUT  /api/progress/:syncId   anonymous progress sync (D1)
 *   - POST     /api/attempts           skill-test history (D1)
 *   - GET      /api/attempts/:syncId
 *   - POST     /api/share              public shareable solution links (D1)
 *   - GET      /api/share/:id
 *   - POST     /api/rust/execute       sandboxed rustc via a Rust Playground-compatible upstream
 *   - GET      /api/health
 *
 * Deploy:  wrangler d1 create lattice && wrangler d1 execute lattice --file=./schema.sql && wrangler deploy
 */

interface D1Result<T = unknown> {
  results?: T[];
}
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(query: string): D1PreparedStatement;
}
interface Fetcher {
  fetch(request: Request): Promise<Response>;
}
interface Env {
  DB?: D1Database;
  ASSETS?: Fetcher;
  /** override to point at a self-hosted Playground-compatible service */
  RUST_UPSTREAM?: string;
}

const VERSION = "1.0.0";
const SYNC_ID = /^LT-[A-Z0-9]{6,12}$/;
const LANGS = new Set(["js", "ts", "py", "rs"]);
const LIMITS = { progressBytes: 400_000, shareBytes: 60_000, rustBytes: 200_000 };

const CORS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,PUT,POST,OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...CORS } });
}
const fail = (status: number, error: string) => json({ error }, status);

async function body<T>(req: Request, maxBytes: number): Promise<T | Response> {
  const text = await req.text();
  if (text.length > maxBytes) return fail(413, "payload too large");
  try {
    return JSON.parse(text) as T;
  } catch {
    return fail(400, "invalid JSON");
  }
}

async function rateLimit(env: Env, req: Request, scope: string, max: number): Promise<boolean> {
  if (!env.DB) return true;
  const ip = req.headers.get("cf-connecting-ip") ?? "anon";
  const bucket = `${scope}:${ip}:${Math.floor(Date.now() / 60000)}`;
  try {
    await env.DB.prepare("INSERT INTO rate_limits (bucket, hits) VALUES (?1, 1) ON CONFLICT(bucket) DO UPDATE SET hits = hits + 1").bind(bucket).run();
    const row = await env.DB.prepare("SELECT hits FROM rate_limits WHERE bucket = ?1").bind(bucket).first<{ hits: number }>();
    if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM rate_limits WHERE bucket NOT LIKE ?1").bind(`%:${Math.floor(Date.now() / 60000)}`).run();
    return (row?.hits ?? 0) <= max;
  } catch {
    return true; // never block learners because bookkeeping failed
  }
}

function randomId(prefix: string, len = 10): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return prefix + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

async function handle(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const parts = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
  const [resource, id] = parts;

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

  if (resource === "health") return json({ ok: true, d1: !!env.DB, version: VERSION });

  /* ---------- Rust compilation proxy ---------- */
  if (resource === "rust" && id === "execute" && req.method === "POST") {
    if (!(await rateLimit(env, req, "rust", 20))) return fail(429, "too many compile requests — wait a minute");
    const b = await body<{ code?: string }>(req, LIMITS.rustBytes);
    if (b instanceof Response) return b;
    if (typeof b.code !== "string" || !b.code.trim()) return fail(400, "code is required");
    if (b.code.length > LIMITS.rustBytes) return fail(413, "code too large");
    // The client only controls `code`; every other knob is pinned server-side.
    const upstream = env.RUST_UPSTREAM ?? "https://play.rust-lang.org/execute";
    try {
      const res = await fetch(upstream, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ channel: "stable", mode: "debug", edition: "2021", crateType: "bin", tests: false, backtrace: false, code: b.code }),
        signal: AbortSignal.timeout(28000),
      });
      const data = (await res.json()) as { success?: boolean; stdout?: string; stderr?: string };
      return json({ success: !!data.success, stdout: String(data.stdout ?? "").slice(0, 200_000), stderr: String(data.stderr ?? "").slice(0, 200_000) });
    } catch {
      return fail(502, "upstream Rust compiler unavailable");
    }
  }

  if (!env.DB) return fail(503, "D1 database is not bound — local-only mode");
  const db = env.DB;

  /* ---------- progress sync ---------- */
  if (resource === "progress" && id) {
    if (!SYNC_ID.test(id)) return fail(400, "invalid sync code");
    if (req.method === "GET") {
      const row = await db.prepare("SELECT data, updated_at FROM progress WHERE sync_id = ?1").bind(id).first<{ data: string; updated_at: number }>();
      return json({ data: row ? JSON.parse(row.data) : null, updatedAt: row?.updated_at ?? null });
    }
    if (req.method === "PUT") {
      if (!(await rateLimit(env, req, "write", 60))) return fail(429, "slow down");
      const b = await body<{ data?: unknown }>(req, LIMITS.progressBytes);
      if (b instanceof Response) return b;
      if (!b.data || typeof b.data !== "object") return fail(400, "data object required");
      const now = Date.now();
      await db.prepare("INSERT INTO progress (sync_id, data, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(sync_id) DO UPDATE SET data = ?2, updated_at = ?3").bind(id, JSON.stringify(b.data), now).run();
      return json({ ok: true, updatedAt: now });
    }
  }

  /* ---------- skill-test history ---------- */
  if (resource === "attempts") {
    if (req.method === "POST") {
      if (!(await rateLimit(env, req, "write", 60))) return fail(429, "slow down");
      const b = await body<{ syncId?: string; challengeId?: string; lang?: string; passed?: boolean; passCount?: number; total?: number; score?: number; ms?: number }>(req, 4000);
      if (b instanceof Response) return b;
      if (!b.syncId || !SYNC_ID.test(b.syncId) || !b.challengeId || !b.lang || !LANGS.has(b.lang)) return fail(400, "invalid attempt");
      await db
        .prepare("INSERT INTO attempts (id, sync_id, challenge_id, lang, passed, pass_count, total, score, ms, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)")
        .bind(randomId("a-", 14), b.syncId, String(b.challengeId).slice(0, 64), b.lang, b.passed ? 1 : 0, (b.passCount ?? 0) | 0, (b.total ?? 0) | 0, (b.score ?? 0) | 0, (b.ms ?? 0) | 0, Date.now())
        .run();
      return json({ ok: true }, 201);
    }
    if (req.method === "GET" && id && SYNC_ID.test(id)) {
      const rows = await db.prepare("SELECT challenge_id, lang, passed, pass_count, total, score, ms, created_at FROM attempts WHERE sync_id = ?1 ORDER BY created_at DESC LIMIT 50").bind(id).all();
      return json({ attempts: rows.results ?? [] });
    }
  }

  /* ---------- public shareable solutions ---------- */
  if (resource === "share") {
    if (req.method === "POST") {
      if (!(await rateLimit(env, req, "share", 20))) return fail(429, "too many shares — wait a minute");
      const b = await body<{ challengeId?: string; lang?: string; code?: string; score?: number }>(req, LIMITS.shareBytes + 500);
      if (b instanceof Response) return b;
      if (!b.challengeId || !b.lang || !LANGS.has(b.lang) || typeof b.code !== "string" || b.code.length > LIMITS.shareBytes) return fail(400, "invalid solution");
      const sid = randomId("d-");
      await db.prepare("INSERT INTO shared_solutions (id, challenge_id, lang, code, score, created_at) VALUES (?1,?2,?3,?4,?5,?6)").bind(sid, String(b.challengeId).slice(0, 64), b.lang, b.code, typeof b.score === "number" ? Math.round(b.score) : null, Date.now()).run();
      return json({ id: sid }, 201);
    }
    if (req.method === "GET" && id) {
      const row = await db.prepare("SELECT challenge_id, lang, code, score FROM shared_solutions WHERE id = ?1").bind(id).first<{ challenge_id: string; lang: string; code: string; score: number | null }>();
      if (!row) return fail(404, "not found");
      return json({ solution: { challengeId: row.challenge_id, lang: row.lang, code: row.code, score: row.score ?? undefined } });
    }
  }

  return fail(404, "unknown route");
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Not found", { status: 404 });
    }
    try {
      return await handle(req, env);
    } catch (e) {
      return fail(500, e instanceof Error ? e.message : "internal error");
    }
  },
};
