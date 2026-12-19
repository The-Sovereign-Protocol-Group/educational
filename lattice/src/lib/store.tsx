import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Lang, Module, RunConfig, Tier } from "@/types";
import { api } from "./api";

export interface Settings {
  runMs: number;
  coldMs: number;
  rustEndpoint: string;
  rustDirect: boolean;
  apiBase: string;
}

export interface Attempt {
  passed: boolean;
  best: number;
  runs: number;
  submits: number;
  lastAt: number;
}

export interface HistoryEntry {
  id: string;
  challengeId: string;
  lang: Lang;
  at: number;
  passed: boolean;
  passCount: number;
  total: number;
  ms: number;
  score: number;
}

export interface AssessmentItem {
  challengeId: string;
  topic: string;
  tier: Tier;
  score: number;
  passed: boolean;
  visibleRatio: number;
  hiddenRatio: number;
  maxMs: number;
  hints: number;
  attempted: boolean;
}

export interface AssessmentRecord {
  id: string;
  at: number;
  lang: Lang;
  durationMs: number;
  usedMs: number;
  items: AssessmentItem[];
  placement: Tier;
  recommendedModule: string;
}

export interface Progress {
  version: 1;
  syncId: string | null;
  read: Record<string, number>;
  attempts: Record<string, Attempt>;
  drafts: Record<string, string>;
  hints: Record<string, number>;
  history: HistoryEntry[];
  assessments: AssessmentRecord[];
  settings: Settings;
  lastLang: Lang;
  lastLesson: string;
}

export const DEFAULT_SETTINGS: Settings = { runMs: 2000, coldMs: 90000, rustEndpoint: "/api/rust/execute", rustDirect: true, apiBase: "" };

const EMPTY: Progress = {
  version: 1,
  syncId: null,
  read: {},
  attempts: {},
  drafts: {},
  hints: {},
  history: [],
  assessments: [],
  settings: DEFAULT_SETTINGS,
  lastLang: "js",
  lastLesson: "js-basic",
};

const KEY = "lattice.progress.v1";

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<Progress>;
    return { ...EMPTY, ...p, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) } };
  } catch {
    return EMPTY;
  }
}

export const attemptKey = (challengeId: string, lang: Lang) => `${challengeId}:${lang}`;

export function moduleProgress(p: Progress, m: Module): { value: number; labsPassed: number; read: boolean } {
  const labsPassed = m.labs.filter((id) => p.attempts[attemptKey(id, m.lang)]?.passed).length;
  const read = !!p.read[m.id];
  return { value: (labsPassed + (read ? 1 : 0)) / (m.labs.length + 1), labsPassed, read };
}

function mergeProgress(local: Progress, remote: Partial<Progress>): Progress {
  const attempts = { ...local.attempts };
  for (const [k, r] of Object.entries(remote.attempts ?? {})) {
    const l = attempts[k];
    attempts[k] = l ? { passed: l.passed || r.passed, best: Math.max(l.best, r.best), runs: Math.max(l.runs, r.runs), submits: Math.max(l.submits, r.submits), lastAt: Math.max(l.lastAt, r.lastAt) } : r;
  }
  const read = { ...(remote.read ?? {}), ...local.read };
  const hist = new Map<string, HistoryEntry>();
  [...(remote.history ?? []), ...local.history].forEach((h) => hist.set(h.id, h));
  const asm = new Map<string, AssessmentRecord>();
  [...(remote.assessments ?? []), ...local.assessments].forEach((a) => asm.set(a.id, a));
  const hints = { ...local.hints };
  for (const [k, v] of Object.entries(remote.hints ?? {})) hints[k] = Math.max(hints[k] ?? 0, v);
  return {
    ...local,
    attempts,
    read,
    hints,
    drafts: { ...(remote.drafts ?? {}), ...local.drafts },
    history: [...hist.values()].sort((a, b) => b.at - a.at).slice(0, 120),
    assessments: [...asm.values()].sort((a, b) => b.at - a.at).slice(0, 20),
  };
}

export type SyncStatus = "local" | "syncing" | "synced" | "error";

interface Store {
  p: Progress;
  config: RunConfig;
  setDraft(key: string, code: string): void;
  clearDraft(key: string): void;
  setRead(moduleId: string, on: boolean): void;
  setHint(challengeId: string, level: number): void;
  noteRun(key: string): void;
  submit(entry: HistoryEntry): void;
  addAssessment(a: AssessmentRecord): void;
  setSettings(patch: Partial<Settings>): void;
  setLastLang(l: Lang): void;
  setLastLesson(id: string): void;
  exportJson(): string;
  importJson(text: string): { ok: boolean; message: string };
  resetAll(): void;
  sync: { status: SyncStatus; message: string; lastAt: number | null };
  enableSync(): Promise<void>;
  joinSync(id: string): Promise<void>;
  syncNow(): Promise<void>;
  leaveSync(): void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = (): Store => {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider missing");
  return s;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [p, setP] = useState<Progress>(load);
  const [sync, setSync] = useState<Store["sync"]>({ status: "local", message: "Saved in this browser only", lastAt: null });
  const pRef = useRef(p);
  pRef.current = p;

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(p));
      } catch {
        /* storage full or unavailable */
      }
    }, 350);
    return () => clearTimeout(t);
  }, [p]);

  const upd = useCallback((f: (x: Progress) => Progress) => setP((x) => f(x)), []);

  const base = p.settings.apiBase;

  const push = useCallback(async () => {
    const cur = pRef.current;
    if (!cur.syncId) return;
    setSync((s) => ({ ...s, status: "syncing", message: "Syncing…" }));
    try {
      const remote = await api<{ data: Partial<Progress> | null }>(base, `/api/progress/${cur.syncId}`);
      const merged = remote.data ? mergeProgress(pRef.current, remote.data) : pRef.current;
      const { settings: _s, ...doc } = merged;
      void _s;
      await api(base, `/api/progress/${cur.syncId}`, { method: "PUT", body: JSON.stringify({ data: doc }) });
      setP(merged);
      setSync({ status: "synced", message: "Synced with your sync code", lastAt: Date.now() });
    } catch (e) {
      setSync({ status: "error", message: `${(e as Error).message} — progress is safe in this browser`, lastAt: null });
    }
  }, [base]);

  const store = useMemo<Store>(
    () => ({
      p,
      config: { timeouts: { runMs: p.settings.runMs, coldMs: p.settings.coldMs }, rustEndpoint: p.settings.rustEndpoint, rustDirect: p.settings.rustDirect },
      setDraft: (key, code) => upd((x) => ({ ...x, drafts: { ...x.drafts, [key]: code } })),
      clearDraft: (key) =>
        upd((x) => {
          const d = { ...x.drafts };
          delete d[key];
          return { ...x, drafts: d };
        }),
      setRead: (id, on) =>
        upd((x) => {
          const r = { ...x.read };
          if (on) r[id] = Date.now();
          else delete r[id];
          return { ...x, read: r };
        }),
      setHint: (cid, level) => upd((x) => ({ ...x, hints: { ...x.hints, [cid]: Math.max(x.hints[cid] ?? 0, level) } })),
      noteRun: (key) =>
        upd((x) => {
          const a = x.attempts[key] ?? { passed: false, best: 0, runs: 0, submits: 0, lastAt: 0 };
          return { ...x, attempts: { ...x.attempts, [key]: { ...a, runs: a.runs + 1, lastAt: Date.now() } } };
        }),
      submit: (e) =>
        upd((x) => {
          const key = attemptKey(e.challengeId, e.lang);
          const a = x.attempts[key] ?? { passed: false, best: 0, runs: 0, submits: 0, lastAt: 0 };
          return {
            ...x,
            attempts: { ...x.attempts, [key]: { passed: a.passed || e.passed, best: Math.max(a.best, e.score), runs: a.runs, submits: a.submits + 1, lastAt: e.at } },
            history: [e, ...x.history].slice(0, 120),
          };
        }),
      addAssessment: (a) => upd((x) => ({ ...x, assessments: [a, ...x.assessments].slice(0, 20) })),
      setSettings: (patch) => upd((x) => ({ ...x, settings: { ...x.settings, ...patch } })),
      setLastLang: (l) => upd((x) => (x.lastLang === l ? x : { ...x, lastLang: l })),
      setLastLesson: (id) => upd((x) => (x.lastLesson === id ? x : { ...x, lastLesson: id })),
      exportJson: () => JSON.stringify(p, null, 2),
      importJson: (text) => {
        try {
          const incoming = JSON.parse(text) as Partial<Progress>;
          if (incoming.version !== 1 || typeof incoming.attempts !== "object") return { ok: false, message: "This file is not a Lattice progress export." };
          setP((x) => mergeProgress(x, incoming));
          return { ok: true, message: "Progress merged into this browser." };
        } catch {
          return { ok: false, message: "Could not parse that file as JSON." };
        }
      },
      resetAll: () => {
        localStorage.removeItem(KEY);
        setP(EMPTY);
        setSync({ status: "local", message: "Saved in this browser only", lastAt: null });
      },
      sync,
      enableSync: async () => {
        const id = "LT-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[b % 31]).join("");
        upd((x) => ({ ...x, syncId: id }));
        pRef.current = { ...pRef.current, syncId: id };
        await push();
      },
      joinSync: async (id) => {
        const clean = id.trim().toUpperCase();
        upd((x) => ({ ...x, syncId: clean }));
        pRef.current = { ...pRef.current, syncId: clean };
        await push();
      },
      syncNow: push,
      leaveSync: () => {
        upd((x) => ({ ...x, syncId: null }));
        setSync({ status: "local", message: "Saved in this browser only", lastAt: null });
      },
    }),
    [p, sync, upd, push],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
