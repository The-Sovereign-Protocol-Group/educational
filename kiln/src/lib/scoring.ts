import { assessmentItems, getModule, modules, isModuleDone } from "@/lib/curriculum";
import type { AssessmentItem, AssessmentRecord, ModuleProgress, TestResult, Tier, TopicScore } from "@/lib/types";

export interface ItemScore {
  itemId: string;
  title: string;
  tier: Tier;
  topic: string;
  moduleId: string;
  correctness: number;
  edge: number;
  speed: number;
  score: number;
  passed: number;
  total: number;
  ms: number;
  attempted: boolean;
}

const TIER_WEIGHT: Record<Tier, number> = { basic: 1, intermediate: 1.5, advanced: 2 };

const frac = (rs: TestResult[]) => (rs.length ? rs.filter((r) => r.status === "pass").length / rs.length : 0);

function speedFor(r: TestResult): number {
  if (r.status !== "pass") return 0;
  const budget = r.budgetMs ?? 200;
  const ratio = r.ms / budget;
  if (ratio <= 0.5) return 1;
  if (ratio <= 1) return 1 - (ratio - 0.5); // 1 → 0.5
  return 0.3; // correct, but over budget
}

export function scoreItem(item: AssessmentItem, results: TestResult[] | null, totalMs: number, attempted: boolean): ItemScore {
  const base = {
    itemId: item.id,
    title: item.challenge.title,
    tier: item.tier,
    topic: item.topic,
    moduleId: item.moduleId,
  };
  if (!results || !attempted) {
    return { ...base, correctness: 0, edge: 0, speed: 0, score: 0, passed: 0, total: item.challenge.tests.length, ms: 0, attempted: false };
  }
  const visible = results.filter((r) => !r.hidden);
  const hiddenCore = results.filter((r) => r.hidden && !r.perf);
  const perf = results.filter((r) => r.perf);
  const correctness = frac(visible);
  const edge = frac(hiddenCore);
  const speed = perf.length ? perf.reduce((s, r) => s + speedFor(r), 0) / perf.length : totalMs <= 250 ? 1 : 0.5;
  return {
    ...base,
    correctness,
    edge,
    speed,
    score: 0.5 * correctness + 0.3 * edge + 0.2 * speed,
    passed: results.filter((r) => r.status === "pass").length,
    total: results.length,
    ms: totalMs,
    attempted: true,
  };
}

export interface AssessmentSummary {
  score: number;
  correctness: number;
  edgeCases: number;
  speed: number;
  level: Tier;
  breakdown: TopicScore[];
  recommendedModuleId: string;
  reason: string;
}

function weighted(items: ItemScore[], pick: (i: ItemScore) => number): number {
  const total = items.reduce((s, i) => s + TIER_WEIGHT[i.tier], 0);
  return total ? (items.reduce((s, i) => s + TIER_WEIGHT[i.tier] * pick(i), 0) / total) * 100 : 0;
}

export function summarize(items: ItemScore[], progress: Record<string, ModuleProgress>): AssessmentSummary {
  const tierAvg = (t: Tier) => {
    const xs = items.filter((i) => i.tier === t);
    return xs.length ? xs.reduce((s, i) => s + i.score, 0) / xs.length : 0;
  };
  let level: Tier = "basic";
  if (tierAvg("basic") >= 0.6) level = "intermediate";
  if (level === "intermediate" && tierAvg("intermediate") >= 0.6) level = "advanced";

  const order: Tier[] = ["basic", "intermediate", "advanced"];
  let weak: ItemScore | undefined;
  for (const t of order) {
    const cands = items.filter((i) => i.tier === t && i.score < 0.75).sort((a, b) => a.score - b.score);
    if (cands.length) {
      weak = cands[0];
      break;
    }
  }
  if (!weak) weak = [...items].filter((i) => i.score < 0.95).sort((a, b) => a.score - b.score)[0];

  let recommendedModuleId: string;
  let reason: string;
  if (weak) {
    recommendedModuleId = weak.moduleId;
    const why = !weak.attempted
      ? "wasn't attempted"
      : weak.edge < weak.correctness - 0.2
        ? "passed the examples but missed hidden edge cases"
        : weak.speed < 0.6 && weak.correctness >= 0.8
          ? "was correct but too slow on large inputs"
          : "needs more practice";
    reason = `${weak.topic} ${why} (${Math.round(weak.score * 100)}%).`;
  } else {
    const next = modules.find((m) => !isModuleDone(progress[m.id])) ?? modules[modules.length - 1];
    recommendedModuleId = next.id;
    reason = "You cleared every topic. Keep momentum with the next unfinished module.";
  }

  return {
    score: Math.round(weighted(items, (i) => i.score)),
    correctness: Math.round(weighted(items, (i) => i.correctness)),
    edgeCases: Math.round(weighted(items, (i) => i.edge)),
    speed: Math.round(weighted(items, (i) => i.speed)),
    level,
    breakdown: items.map((i) => ({ topic: i.topic, tier: i.tier, moduleId: i.moduleId, score: Math.round(i.score * 100) })),
    recommendedModuleId,
    reason,
  };
}

export function toRecord(s: AssessmentSummary, durationMs: number): Omit<AssessmentRecord, "id" | "createdAt"> {
  return {
    score: s.score,
    correctness: s.correctness,
    edgeCases: s.edgeCases,
    speed: s.speed,
    durationMs: Math.round(durationMs),
    breakdown: s.breakdown,
    recommendedModuleId: s.recommendedModuleId,
    level: s.level,
  };
}

export const moduleTitle = (id: string) => getModule(id)?.title ?? id;
export { assessmentItems };
