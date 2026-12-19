/**
 * Cloudflare Worker API for Kiln academy, backed by D1.
 * Same contract as the Next.js route handlers in src/app/api:
 *   GET  /api/state         -> { progress, submissions, assessments }
 *   PUT  /api/progress      -> merge-upsert one or many progress rows
 *   POST /api/submissions   -> append submission history (idempotent by id)
 *   POST /api/assessments   -> append skill-test attempts (idempotent by id)
 *   GET  /api/health
 * Static assets (the built front end) are served by the [assets] binding in wrangler.toml.
 */
import { asArray, getClientId, parseAssessment, parseProgress, parseSubmission } from "../src/server/validate";

interface D1Result<T> {
  results: T[];
}
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}
interface Env {
  DB: D1Database;
  ASSETS?: { fetch(req: Request): Promise<Response> };
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function body(req: Request): Promise<unknown | null> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

type Row = Record<string, string | number>;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Not found", { status: 404 });
    }
    if (url.pathname === "/api/health") {
      try {
        await env.DB.prepare("SELECT 1").all();
        return json({ ok: true });
      } catch {
        return json({ ok: false }, 500);
      }
    }

    const clientId = getClientId(req);
    if (!clientId) return json({ error: "Missing or invalid x-client-id" }, 400);

    try {
      if (url.pathname === "/api/state" && req.method === "GET") {
        const [p, s, a] = await Promise.all([
          env.DB.prepare("SELECT * FROM progress WHERE client_id = ?").bind(clientId).all<Row>(),
          env.DB.prepare("SELECT * FROM submissions WHERE client_id = ? ORDER BY created_at DESC LIMIT 50").bind(clientId).all<Row>(),
          env.DB.prepare("SELECT * FROM assessments WHERE client_id = ? ORDER BY created_at DESC LIMIT 10").bind(clientId).all<Row>(),
        ]);
        return json({
          progress: p.results.map((r) => ({
            moduleId: r.module_id,
            lessonCompleted: r.lesson_completed === 1,
            challengeCompleted: r.challenge_completed === 1,
            bestPassed: r.best_passed,
            bestTotal: r.best_total,
            hintsUsed: r.hints_used,
            updatedAt: r.updated_at,
          })),
          submissions: s.results.map((r) => ({
            id: r.client_ref,
            moduleId: r.module_id,
            language: r.language,
            kind: r.kind,
            passed: r.passed === 1,
            passedCount: r.passed_count,
            totalCount: r.total_count,
            durationMs: r.duration_ms,
            code: r.code,
            createdAt: r.created_at,
          })),
          assessments: a.results.map((r) => ({
            id: r.client_ref,
            score: r.score,
            correctness: r.correctness,
            edgeCases: r.edge_cases,
            speed: r.speed,
            durationMs: r.duration_ms,
            level: r.level,
            breakdown: JSON.parse(String(r.breakdown)),
            recommendedModuleId: r.recommended_module_id,
            createdAt: r.created_at,
          })),
        });
      }

      if (url.pathname === "/api/progress" && req.method === "PUT") {
        const rows = asArray(await body(req)).map(parseProgress);
        if (!rows.length || rows.some((r) => r === null)) return json({ error: "Invalid progress payload" }, 422);
        const stmt = env.DB.prepare(
          `INSERT INTO progress (client_id, module_id, lesson_completed, challenge_completed, best_passed, best_total, hints_used, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (client_id, module_id) DO UPDATE SET
             lesson_completed    = MAX(lesson_completed, excluded.lesson_completed),
             challenge_completed = MAX(challenge_completed, excluded.challenge_completed),
             best_passed         = MAX(best_passed, excluded.best_passed),
             best_total          = MAX(best_total, excluded.best_total),
             hints_used          = MAX(hints_used, excluded.hints_used),
             updated_at          = MAX(updated_at, excluded.updated_at)`,
        );
        await env.DB.batch(
          rows.flatMap((r) =>
            r ? [stmt.bind(clientId, r.moduleId, +r.lessonCompleted, +r.challengeCompleted, r.bestPassed, r.bestTotal, r.hintsUsed, r.updatedAt)] : [],
          ),
        );
        return json({ ok: true, saved: rows.length });
      }

      if (url.pathname === "/api/submissions" && req.method === "POST") {
        const rows = asArray(await body(req)).map(parseSubmission);
        if (!rows.length || rows.some((r) => r === null)) return json({ error: "Invalid submission payload" }, 422);
        const stmt = env.DB.prepare(
          `INSERT OR IGNORE INTO submissions
           (client_id, client_ref, module_id, language, kind, passed, passed_count, total_count, duration_ms, code, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        await env.DB.batch(
          rows.flatMap((r) =>
            r ? [stmt.bind(clientId, r.id, r.moduleId, r.language, r.kind, +r.passed, r.passedCount, r.totalCount, r.durationMs, r.code, r.createdAt)] : [],
          ),
        );
        return json({ ok: true, saved: rows.length }, 201);
      }

      if (url.pathname === "/api/assessments" && req.method === "POST") {
        const rows = asArray(await body(req)).map(parseAssessment);
        if (!rows.length || rows.some((r) => r === null)) return json({ error: "Invalid assessment payload" }, 422);
        const stmt = env.DB.prepare(
          `INSERT OR IGNORE INTO assessments
           (client_id, client_ref, score, correctness, edge_cases, speed, duration_ms, level, breakdown, recommended_module_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        await env.DB.batch(
          rows.flatMap((r) =>
            r
              ? [stmt.bind(clientId, r.id, r.score, r.correctness, r.edgeCases, r.speed, r.durationMs, r.level, JSON.stringify(r.breakdown), r.recommendedModuleId, r.createdAt)]
              : [],
          ),
        );
        return json({ ok: true, saved: rows.length }, 201);
      }

      return json({ error: "Not found" }, 404);
    } catch {
      return json({ error: "Database unavailable" }, 503);
    }
  },
};
