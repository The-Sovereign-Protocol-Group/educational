"use client";

import { useSyncExternalStore } from "react";
import { getState, mergeRemote, onMutation, type Mutation } from "@/lib/store";
import type { AssessmentRecord, ModuleProgress, SubmissionRecord } from "@/lib/types";

export type SyncStatus = "local" | "syncing" | "synced" | "offline";

let status: SyncStatus = "local";
const listeners = new Set<() => void>();
let started = false;
let inflight = 0;

function setStatus(next: SyncStatus) {
  if (status === next) return;
  status = next;
  listeners.forEach((l) => l());
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => status,
    () => "local" as SyncStatus,
  );
}

async function call(path: string, method: string, body?: unknown): Promise<Response> {
  const res = await fetch(path, {
    method,
    headers: { "content-type": "application/json", "x-client-id": getState().clientId },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return res;
}

async function track<T>(job: () => Promise<T>): Promise<T | undefined> {
  inflight++;
  setStatus("syncing");
  try {
    const out = await job();
    inflight--;
    if (inflight === 0) setStatus("synced");
    return out;
  } catch {
    inflight--;
    setStatus("offline");
    return undefined;
  }
}

function push(m: Mutation) {
  const path = m.kind === "progress" ? "/api/progress" : m.kind === "submission" ? "/api/submissions" : "/api/assessments";
  return track(() => call(path, m.kind === "progress" ? "PUT" : "POST", m.value));
}

/** Pull server state, merge, then push anything the server is missing. */
export async function syncAll(): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    setStatus("offline");
    return;
  }
  await track(async () => {
    const res = await call("/api/state", "GET");
    const remote = (await res.json()) as {
      progress: ModuleProgress[];
      submissions: SubmissionRecord[];
      assessments: AssessmentRecord[];
    };
    mergeRemote(remote);
    const local = getState();
    const have = {
      sub: new Set(remote.submissions.map((s) => s.id)),
      ass: new Set(remote.assessments.map((a) => a.id)),
    };
    const progress = Object.values(local.progress);
    const subs = local.submissions.filter((s) => !have.sub.has(s.id));
    const asses = local.assessments.filter((a) => !have.ass.has(a.id));
    if (progress.length) await call("/api/progress", "PUT", progress);
    if (subs.length) await call("/api/submissions", "POST", subs);
    if (asses.length) await call("/api/assessments", "POST", asses);
  });
}

export function startSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  onMutation((m) => {
    void push(m);
  });
  window.addEventListener("online", () => void syncAll());
  window.addEventListener("offline", () => setStatus("offline"));
  void syncAll();
}

export function retrySync(): Promise<void> {
  return syncAll();
}
