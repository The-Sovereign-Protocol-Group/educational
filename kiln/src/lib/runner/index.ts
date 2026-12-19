import type { Language, RunEvent, RunOutcome, RunRequest, RunnerAdapter } from "@/lib/types";
import { WorkerRunner } from "./workerRunner";

/**
 * Runner registry. Add a runtime (e.g. a Pyodide adapter) by implementing
 * `RunnerAdapter` and calling `registerRunner` — the UI only talks to `runCode`.
 */
const runners: RunnerAdapter[] = [];

export function registerRunner(adapter: RunnerAdapter): void {
  const i = runners.findIndex((r) => r.id === adapter.id);
  if (i >= 0) runners[i] = adapter;
  else runners.push(adapter);
}

export function runnerFor(language: Language | string): RunnerAdapter {
  const found = runners.find((r) => (r.languages as readonly string[]).includes(language));
  if (!found) throw new Error(`No runner registered for "${language}"`);
  return found;
}

export function listLanguages(): string[] {
  return Array.from(new Set(runners.flatMap((r) => [...(r.languages as readonly string[])])));
}

export function runCode(req: RunRequest, onEvent?: (e: RunEvent) => void): Promise<RunOutcome> {
  return runnerFor(req.language).run(req, onEvent);
}

export function cancelAll(): void {
  runners.forEach((r) => r.cancel?.());
}

registerRunner(new WorkerRunner());
