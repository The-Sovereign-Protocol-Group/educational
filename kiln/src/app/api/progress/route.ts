import { sql } from "drizzle-orm";
import { db } from "@/db";
import { progress } from "@/db/schema";
import { asArray, getClientId, json, parseProgress } from "@/server/validate";

export const dynamic = "force-dynamic";

/** Idempotent merge-upsert: completion flags only ever turn on, scores only ever go up. */
export async function PUT(req: Request) {
  const clientId = getClientId(req);
  if (!clientId) return json({ error: "Missing or invalid x-client-id" }, 400);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const rows = asArray(body).map(parseProgress);
  if (rows.length === 0 || rows.some((r) => r === null)) return json({ error: "Invalid progress payload" }, 422);
  try {
    for (const r of rows) {
      if (!r) continue;
      await db
        .insert(progress)
        .values({ clientId, ...r })
        .onConflictDoUpdate({
          target: [progress.clientId, progress.moduleId],
          set: {
            lessonCompleted: sql`${progress.lessonCompleted} OR excluded.lesson_completed`,
            challengeCompleted: sql`${progress.challengeCompleted} OR excluded.challenge_completed`,
            bestPassed: sql`GREATEST(${progress.bestPassed}, excluded.best_passed)`,
            bestTotal: sql`GREATEST(${progress.bestTotal}, excluded.best_total)`,
            hintsUsed: sql`GREATEST(${progress.hintsUsed}, excluded.hints_used)`,
            updatedAt: sql`GREATEST(${progress.updatedAt}, excluded.updated_at)`,
          },
        });
    }
    return json({ ok: true, saved: rows.length });
  } catch {
    return json({ error: "Database unavailable" }, 503);
  }
}
