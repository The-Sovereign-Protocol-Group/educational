import type { Challenge, Lang, RunResult } from "@/types";

export interface Evaluation {
  passed: boolean;
  passCount: number;
  total: number;
  visiblePass: number;
  visibleTotal: number;
  hiddenPass: number;
  hiddenTotal: number;
  typeErrors: number;
  maxMs: number;
  speed: number;
  score: number;
  executed: boolean;
}

/** Speed budgets are scaled per runtime: Pyodide and debug-build Rust are legitimately slower than V8. */
const BUDGET_SCALE: Record<Lang, number> = { js: 1, ts: 1, py: 6, rs: 3 };

export function evaluate(result: RunResult, c: Challenge, lang: Lang, hintsUsed: number): Evaluation {
  const vis = result.tests.filter((t) => !t.hidden);
  const hid = result.tests.filter((t) => t.hidden);
  const visiblePass = vis.filter((t) => t.status === "pass").length;
  const hiddenPass = hid.filter((t) => t.status === "pass").length;
  const passCount = visiblePass + hiddenPass;
  const total = result.tests.length;
  const typeErrors = result.diagnostics.filter((d) => d.severity === "error" && d.code?.startsWith("TS")).length;
  const executed = result.tests.some((t) => t.status !== "skipped");
  const maxMs = Math.max(0, ...result.tests.map((t) => t.ms));
  const budget = c.budgetMs * BUDGET_SCALE[lang];
  const speed = maxMs <= budget ? 1 : Math.max(0, 1 - (maxMs - budget) / (budget * 3));
  const cRatio = vis.length ? visiblePass / vis.length : 1;
  const eRatio = hid.length ? hiddenPass / hid.length : 1;
  const raw = 60 * cRatio + 25 * eRatio + 15 * speed * cRatio * eRatio - Math.min(9, hintsUsed * 3) - Math.min(10, typeErrors * 2);
  const score = executed ? Math.max(0, Math.min(100, Math.round(raw))) : 0;
  return {
    passed: executed && passCount === total && typeErrors === 0,
    passCount,
    total,
    visiblePass,
    visibleTotal: vis.length,
    hiddenPass,
    hiddenTotal: hid.length,
    typeErrors,
    maxMs,
    speed,
    score,
    executed,
  };
}
