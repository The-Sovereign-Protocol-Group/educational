import { db } from "@/db";
import { assessments } from "@/db/schema";
import { asArray, getClientId, json, parseAssessment } from "@/server/validate";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const clientId = getClientId(req);
  if (!clientId) return json({ error: "Missing or invalid x-client-id" }, 400);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const rows = asArray(body).map(parseAssessment);
  if (rows.length === 0 || rows.some((r) => r === null)) return json({ error: "Invalid assessment payload" }, 422);
  try {
    for (const r of rows) {
      if (!r) continue;
      const { id, ...rest } = r;
      await db
        .insert(assessments)
        .values({ clientId, clientRef: id, ...rest })
        .onConflictDoNothing();
    }
    return json({ ok: true, saved: rows.length }, 201);
  } catch {
    return json({ error: "Database unavailable" }, 503);
  }
}
