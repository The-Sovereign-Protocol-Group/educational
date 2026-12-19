import type { AssessmentRecord, ModuleProgress, SubmissionRecord, Tier } from "@/lib/types";

export function getClientId(req: Request): string | null {
  const id = req.headers.get("x-client-id");
  return id && /^[A-Za-z0-9-]{8,64}$/.test(id) ? id : null;
}

export function asArray(body: unknown): unknown[] {
  return (Array.isArray(body) ? body : [body]).slice(0, 200);
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const str = (v: unknown, max = 64): string | null =>
  typeof v === "string" && v.length > 0 && v.length <= max ? v : null;
const int = (v: unknown, min = 0, max = 1_000_000_000): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? Math.round(v) : null;
const ts = (v: unknown) => int(v, 0, 8_640_000_000_000_000);

export function parseProgress(v: unknown): ModuleProgress | null {
  if (!isObj(v)) return null;
  const moduleId = str(v.moduleId);
  const bestPassed = int(v.bestPassed, 0, 1000);
  const bestTotal = int(v.bestTotal, 0, 1000);
  const hintsUsed = int(v.hintsUsed, 0, 3);
  const updatedAt = ts(v.updatedAt);
  if (!moduleId || bestPassed === null || bestTotal === null || hintsUsed === null || updatedAt === null) return null;
  return {
    moduleId,
    lessonCompleted: v.lessonCompleted === true,
    challengeCompleted: v.challengeCompleted === true,
    bestPassed,
    bestTotal,
    hintsUsed,
    updatedAt,
  };
}

export function parseSubmission(v: unknown): SubmissionRecord | null {
  if (!isObj(v)) return null;
  const id = str(v.id);
  const moduleId = str(v.moduleId);
  const passedCount = int(v.passedCount, 0, 1000);
  const totalCount = int(v.totalCount, 0, 1000);
  const durationMs = int(v.durationMs, 0, 10_000_000);
  const createdAt = ts(v.createdAt);
  const code = typeof v.code === "string" && v.code.length <= 40_000 ? v.code : null;
  const language = v.language === "javascript" || v.language === "typescript" ? v.language : null;
  const kind = v.kind === "run" || v.kind === "submit" ? v.kind : null;
  if (!id || !moduleId || passedCount === null || totalCount === null || durationMs === null) return null;
  if (createdAt === null || code === null || !language || !kind) return null;
  return { id, moduleId, passedCount, totalCount, durationMs, createdAt, code, language, kind, passed: v.passed === true };
}

const TIERS: Tier[] = ["basic", "intermediate", "advanced"];

export function parseAssessment(v: unknown): AssessmentRecord | null {
  if (!isObj(v)) return null;
  const id = str(v.id);
  const score = int(v.score, 0, 100);
  const correctness = int(v.correctness, 0, 100);
  const edgeCases = int(v.edgeCases, 0, 100);
  const speed = int(v.speed, 0, 100);
  const durationMs = int(v.durationMs, 0, 100_000_000);
  const createdAt = ts(v.createdAt);
  const recommendedModuleId = str(v.recommendedModuleId);
  const level = TIERS.find((t) => t === v.level);
  if (!id || score === null || correctness === null || edgeCases === null || speed === null) return null;
  if (durationMs === null || createdAt === null || !recommendedModuleId || !level) return null;
  if (!Array.isArray(v.breakdown) || v.breakdown.length > 50) return null;
  const breakdown = [];
  for (const b of v.breakdown) {
    if (!isObj(b)) return null;
    const topic = str(b.topic, 80);
    const tier = TIERS.find((t) => t === b.tier);
    const moduleId = str(b.moduleId);
    const s = int(b.score, 0, 100);
    if (!topic || !tier || !moduleId || s === null) return null;
    breakdown.push({ topic, tier, moduleId, score: s });
  }
  return { id, score, correctness, edgeCases, speed, durationMs, createdAt, recommendedModuleId, level, breakdown };
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}
