"use client";

import { useSyncExternalStore } from "react";
import type {
  AssessmentRecord,
  ModuleProgress,
  PersistedState,
  SubmissionRecord,
} from "@/lib/types";

const KEY = "codeacademy:v1";
const MAX_SUBMISSIONS = 60;
const MAX_ASSESSMENTS = 12;

const EMPTY: PersistedState = {
  clientId: "",
  progress: {},
  submissions: [],
  assessments: [],
  drafts: {},
};

export type Mutation =
  | { kind: "progress"; value: ModuleProgress }
  | { kind: "submission"; value: SubmissionRecord }
  | { kind: "assessment"; value: AssessmentRecord };

let state: PersistedState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();
const mutationListeners = new Set<(m: Mutation) => void>();

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function load(): void {
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      state = {
        clientId: parsed.clientId || uid(),
        progress: parsed.progress ?? {},
        submissions: parsed.submissions ?? [],
        assessments: parsed.assessments ?? [],
        drafts: parsed.drafts ?? {},
      };
      return;
    }
  } catch {
    /* corrupted storage: start fresh */
  }
  state = { ...EMPTY, clientId: uid() };
  persist();
}

function persist(): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

function commit(next: PersistedState): void {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

export function getState(): PersistedState {
  if (typeof window === "undefined") return EMPTY;
  if (!loaded) load();
  return state;
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useStore(): PersistedState {
  return useSyncExternalStore(subscribe, getState, () => EMPTY);
}

export function onMutation(cb: (m: Mutation) => void): () => void {
  mutationListeners.add(cb);
  return () => mutationListeners.delete(cb);
}

const blank = (moduleId: string): ModuleProgress => ({
  moduleId,
  lessonCompleted: false,
  challengeCompleted: false,
  bestPassed: 0,
  bestTotal: 0,
  hintsUsed: 0,
  updatedAt: 0,
});

export function updateProgress(moduleId: string, patch: Partial<Omit<ModuleProgress, "moduleId" | "updatedAt">>): void {
  const cur = getState();
  const prev = cur.progress[moduleId] ?? blank(moduleId);
  const next: ModuleProgress = { ...prev, ...patch, moduleId, updatedAt: Date.now() };
  commit({ ...cur, progress: { ...cur.progress, [moduleId]: next } });
  mutationListeners.forEach((l) => l({ kind: "progress", value: next }));
}

/** Record the best-so-far challenge score (never lowers it). */
export function recordChallengeScore(moduleId: string, passed: number, total: number, completed: boolean): void {
  const prev = getState().progress[moduleId] ?? blank(moduleId);
  const better = passed / Math.max(total, 1) > prev.bestPassed / Math.max(prev.bestTotal, 1);
  updateProgress(moduleId, {
    bestPassed: better || prev.bestTotal === 0 ? passed : prev.bestPassed,
    bestTotal: better || prev.bestTotal === 0 ? total : prev.bestTotal,
    challengeCompleted: prev.challengeCompleted || completed,
  });
}

export function recordSubmission(input: Omit<SubmissionRecord, "id" | "createdAt">): SubmissionRecord {
  const rec: SubmissionRecord = { ...input, id: uid(), createdAt: Date.now() };
  const cur = getState();
  commit({ ...cur, submissions: [rec, ...cur.submissions].slice(0, MAX_SUBMISSIONS) });
  mutationListeners.forEach((l) => l({ kind: "submission", value: rec }));
  return rec;
}

export function recordAssessment(input: Omit<AssessmentRecord, "id" | "createdAt">): AssessmentRecord {
  const rec: AssessmentRecord = { ...input, id: uid(), createdAt: Date.now() };
  const cur = getState();
  commit({ ...cur, assessments: [rec, ...cur.assessments].slice(0, MAX_ASSESSMENTS) });
  mutationListeners.forEach((l) => l({ kind: "assessment", value: rec }));
  return rec;
}

export function saveDraft(key: string, code: string): void {
  const cur = getState();
  if (cur.drafts[key] === code) return;
  commit({ ...cur, drafts: { ...cur.drafts, [key]: code } });
}

export function clearDraft(key: string): void {
  const cur = getState();
  if (!(key in cur.drafts)) return;
  const drafts = { ...cur.drafts };
  delete drafts[key];
  commit({ ...cur, drafts });
}

/** Union-merge server state into local state. Flags only turn on, scores only rise. */
export function mergeRemote(remote: {
  progress: ModuleProgress[];
  submissions: SubmissionRecord[];
  assessments: AssessmentRecord[];
}): void {
  const cur = getState();
  const progress = { ...cur.progress };
  for (const r of remote.progress) {
    const l = progress[r.moduleId];
    progress[r.moduleId] = l
      ? {
          moduleId: r.moduleId,
          lessonCompleted: l.lessonCompleted || r.lessonCompleted,
          challengeCompleted: l.challengeCompleted || r.challengeCompleted,
          bestPassed: Math.max(l.bestPassed, r.bestPassed),
          bestTotal: Math.max(l.bestTotal, r.bestTotal),
          hintsUsed: Math.max(l.hintsUsed, r.hintsUsed),
          updatedAt: Math.max(l.updatedAt, r.updatedAt),
        }
      : r;
  }
  const mergeById = <T extends { id: string; createdAt: number }>(a: T[], b: T[], cap: number): T[] => {
    const map = new Map<string, T>();
    [...b, ...a].forEach((x) => map.set(x.id, x));
    return [...map.values()].sort((x, y) => y.createdAt - x.createdAt).slice(0, cap);
  };
  commit({
    ...cur,
    progress,
    submissions: mergeById(cur.submissions, remote.submissions, MAX_SUBMISSIONS),
    assessments: mergeById(cur.assessments, remote.assessments, MAX_ASSESSMENTS),
  });
}
