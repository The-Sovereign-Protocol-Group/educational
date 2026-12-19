import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { assessments, progress, submissions } from "@/db/schema";
import type { AssessmentRecord, ModuleProgress, SubmissionRecord } from "@/lib/types";
import { getClientId, json } from "@/server/validate";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const clientId = getClientId(req);
  if (!clientId) return json({ error: "Missing or invalid x-client-id" }, 400);
  try {
    const [p, s, a] = await Promise.all([
      db.select().from(progress).where(eq(progress.clientId, clientId)),
      db.select().from(submissions).where(eq(submissions.clientId, clientId)).orderBy(desc(submissions.createdAt)).limit(50),
      db.select().from(assessments).where(eq(assessments.clientId, clientId)).orderBy(desc(assessments.createdAt)).limit(10),
    ]);
    return json({
      progress: p.map(
        (r): ModuleProgress => ({
          moduleId: r.moduleId,
          lessonCompleted: r.lessonCompleted,
          challengeCompleted: r.challengeCompleted,
          bestPassed: r.bestPassed,
          bestTotal: r.bestTotal,
          hintsUsed: r.hintsUsed,
          updatedAt: r.updatedAt,
        }),
      ),
      submissions: s.map(
        (r): SubmissionRecord => ({
          id: r.clientRef,
          moduleId: r.moduleId,
          language: r.language === "typescript" ? "typescript" : "javascript",
          kind: r.kind === "submit" ? "submit" : "run",
          passed: r.passed,
          passedCount: r.passedCount,
          totalCount: r.totalCount,
          durationMs: r.durationMs,
          code: r.code,
          createdAt: r.createdAt,
        }),
      ),
      assessments: a.map(
        (r): AssessmentRecord => ({
          id: r.clientRef,
          score: r.score,
          correctness: r.correctness,
          edgeCases: r.edgeCases,
          speed: r.speed,
          durationMs: r.durationMs,
          level: r.level as AssessmentRecord["level"],
          breakdown: r.breakdown as AssessmentRecord["breakdown"],
          recommendedModuleId: r.recommendedModuleId,
          createdAt: r.createdAt,
        }),
      ),
    });
  } catch {
    return json({ error: "Database unavailable" }, 503);
  }
}
