import type { CurriculumModule, ModuleProgress, Tier } from "../types";
import { advancedModules } from "./advanced";
import { basicModules } from "./basic";
import { intermediateModules } from "./intermediate";

export { assessmentItems, ASSESSMENT_MINUTES } from "./assessment";

export const modules: CurriculumModule[] = [...basicModules, ...intermediateModules, ...advancedModules];

export const tiers: { id: Tier; label: string; blurb: string; level: 1 | 2 | 3 }[] = [
  { id: "basic", label: "Basic", blurb: "Think in values, loops and data", level: 1 },
  { id: "intermediate", label: "Intermediate", blurb: "Compose, transform and wait", level: 2 },
  { id: "advanced", label: "Advanced", blurb: "Scale, search and coordinate", level: 3 },
];

export function getModule(id: string): CurriculumModule | undefined {
  return modules.find((m) => m.id === id);
}

export function modulesByTier(tier: Tier): CurriculumModule[] {
  return modules.filter((m) => m.tier === tier);
}

export function isModuleDone(p: ModuleProgress | undefined): boolean {
  return !!p && p.lessonCompleted && p.challengeCompleted;
}

export function moduleCompletion(p: ModuleProgress | undefined): number {
  if (!p) return 0;
  return ((p.lessonCompleted ? 1 : 0) + (p.challengeCompleted ? 1 : 0)) / 2;
}

/** The first module (in curriculum order) that isn't fully complete. */
export function nextModule(progress: Record<string, ModuleProgress>): CurriculumModule | undefined {
  return modules.find((m) => !isModuleDone(progress[m.id]));
}

export function neighbours(id: string): { prev?: CurriculumModule; next?: CurriculumModule } {
  const i = modules.findIndex((m) => m.id === id);
  return { prev: modules[i - 1], next: modules[i + 1] };
}
