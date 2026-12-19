import type { Diagnostic, LogLine, RunPhase, RunResult, TestResult, WorkerMessage, WorkerRequest } from "@/types";
import { makeResult, skippedResult } from "./exec";

export interface HostPolicy {
  /** time allowed before the worker reports it is executing user code (runtime download / compile) */
  coldMs: number;
  /** time allowed for user code once it is executing */
  runMs: number;
  label: string;
}

/**
 * Owns one Web Worker. A run is protected by two timers: a generous "cold start" timer
 * (WASM download, type-check, remote compile) that is replaced by a strict execution
 * timer the moment the worker reports phase "running". On expiry the worker is
 * terminated, so an infinite loop can never freeze the UI.
 */
export class WorkerHost {
  private worker: Worker | null = null;
  private cancelActive: (() => void) | null = null;
  warm = false;

  constructor(private factory: () => Worker) {}

  cancel(): void {
    this.cancelActive?.();
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
    this.warm = false;
  }

  private kill(): void {
    this.worker?.terminate();
    this.worker = null;
    this.warm = false;
  }

  run(req: WorkerRequest, policy: HostPolicy, onPhase?: (p: RunPhase, detail?: string) => void): Promise<RunResult> {
    this.cancelActive?.();
    return new Promise<RunResult>((resolve) => {
      let worker: Worker;
      try {
        worker = this.worker ?? (this.worker = this.factory());
      } catch (e) {
        resolve({ status: "unavailable", logs: [], diagnostics: [{ severity: "error", message: "Could not start Web Worker: " + String(e) }], tests: req.tests.map((t) => skippedResult(req, t)), totalMs: 0 });
        return;
      }
      const started = performance.now();
      const logs: LogLine[] = [];
      const diagnostics: Diagnostic[] = [];
      const tests: (TestResult | undefined)[] = new Array(req.tests.length).fill(undefined);
      let executing = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let settled = false;

      const fill = (): TestResult[] => {
        let marked = false;
        return req.tests.map((t, i) => {
          const r = tests[i];
          if (r) return r;
          if (!marked) {
            marked = true;
            return skippedResult(req, t);
          }
          return skippedResult(req, t);
        });
      };

      const finish = (r: Omit<RunResult, "totalMs" | "logs" | "diagnostics" | "tests"> & Partial<RunResult>) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        worker.onmessage = null;
        worker.onerror = null;
        this.cancelActive = null;
        onPhase?.("idle");
        resolve({
          logs: [...logs, ...(r.logs ?? [])],
          diagnostics: [...diagnostics, ...(r.diagnostics ?? [])],
          tests: r.tests && r.tests.length ? r.tests : fill(),
          totalMs: Math.round(performance.now() - started),
          status: r.status,
          note: r.note,
          backend: r.backend,
        });
      };

      const arm = (ms: number, executingNow: boolean) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          this.kill();
          if (executingNow) {
            // mark the first unfinished test as the one that hung
            const idx = tests.findIndex((x) => !x);
            if (idx >= 0) tests[idx] = makeResult(req, req.tests[idx], { ms: policy.runMs, status: "timeout", error: `Timed out after ${policy.runMs} ms` });
            finish({
              status: "timeout",
              diagnostics: [
                {
                  severity: "error",
                  message: `Execution stopped after ${policy.runMs} ms (${policy.label}).`,
                  source: "timeout guard",
                  guidance: {
                    title: "Time limit exceeded",
                    body: "The worker was terminated so the page stays responsive. This is usually an infinite loop (a condition that never becomes false) or an algorithm whose cost grows too fast for the input size.",
                    fixes: ["Check that every loop variable moves toward the loop's end condition", "Add a base case to recursive calls", "Look for repeated work: memoize it, or use a hash map/set instead of nested loops"],
                  },
                },
              ],
            });
          } else {
            finish({
              status: "unavailable",
              diagnostics: [{ severity: "error", message: `${policy.label} did not become ready within ${Math.round(policy.coldMs / 1000)} s.`, source: "cold-start guard", guidance: { title: "Runtime did not start", body: "The runtime or remote compiler took longer than the configured cold-start timeout (adjust it in Settings).", fixes: ["Check your network connection and retry", "Increase the cold-start timeout in Settings"] } }],
            });
          }
        }, ms);
      };

      this.cancelActive = () => {
        this.kill();
        finish({ status: "runtime-error", diagnostics: [{ severity: "info", message: "Run cancelled." }] });
      };

      worker.onmessage = (ev: MessageEvent<WorkerMessage>) => {
        const m = ev.data;
        switch (m.type) {
          case "phase":
            onPhase?.(m.phase, m.detail);
            if (m.phase === "running" && !executing) {
              executing = true;
              this.warm = true;
              arm(policy.runMs, true);
            }
            break;
          case "log":
            logs.push(m.line);
            break;
          case "test":
            tests[m.index] = m.result;
            break;
          case "diagnostics":
            diagnostics.push(...m.diagnostics);
            break;
          case "result":
            this.warm = true;
            finish({ ...m.result, status: m.result.status, logs: m.result.logs, diagnostics: m.result.diagnostics, tests: m.result.tests });
            break;
          case "fatal":
            this.kill();
            finish({ status: "runtime-error", diagnostics: [{ severity: "error", message: m.message, source: "worker" }] });
            break;
        }
      };
      worker.onerror = (ev) => {
        this.kill();
        finish({ status: "runtime-error", diagnostics: [{ severity: "error", message: ev.message || "Worker crashed", source: "worker" }] });
      };

      arm(policy.coldMs, false);
      onPhase?.("loading-runtime");
      worker.postMessage({ type: "run", payload: req });
    });
  }
}
