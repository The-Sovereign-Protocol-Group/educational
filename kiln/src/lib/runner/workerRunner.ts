import type {
  ConsoleEntry,
  RunEvent,
  RunOutcome,
  RunRequest,
  RunnerAdapter,
  TestCase,
  TestResult,
} from "@/lib/types";
import { prepareSource } from "./transpile";

const WORKER_URL = "/runner-worker.js?v=2";

function skipped(t: TestCase, why = "not run"): TestResult {
  return {
    id: t.id,
    name: t.name,
    input: t.input,
    expected: "",
    actual: `(${why})`,
    status: "skipped",
    hidden: !!t.hidden,
    perf: !!t.perf,
    budgetMs: t.budgetMs,
    ms: 0,
  };
}

/** Runs JavaScript / TypeScript in a throwaway Web Worker with a hard timeout. */
export class WorkerRunner implements RunnerAdapter {
  id = "browser-js";
  label = "JavaScript / TypeScript (Web Worker)";
  languages = ["javascript", "typescript"] as const;
  private active = new Set<() => void>();

  cancel(): void {
    [...this.active].forEach((abort) => abort());
  }

  run(req: RunRequest, onEvent?: (e: RunEvent) => void): Promise<RunOutcome> {
    const prepared = prepareSource(req.code, req.language);
    if (!prepared.ok) {
      return Promise.resolve({
        results: req.tests.map((t) => skipped(t, "fix the syntax error first")),
        console: [],
        fatal: { ...prepared.error, kind: "syntax" },
        timedOut: false,
        totalMs: 0,
      });
    }

    if (req.signal?.aborted) {
      return Promise.resolve({ results: req.tests.map((t) => skipped(t, "cancelled")), console: [], timedOut: false, totalMs: 0 });
    }

    return new Promise<RunOutcome>((resolve) => {
      const worker = new Worker(WORKER_URL);
      const abort = () => {
        fatal = { name: "Cancelled", message: "The run was cancelled.", frames: [], kind: "runtime" };
        finish();
      };
      this.active.add(abort);
      req.signal?.addEventListener("abort", abort, { once: true });

      const results: TestResult[] = [];
      const logs: ConsoleEntry[] = [];
      let currentId: string | null = null;
      let fatal: RunOutcome["fatal"];
      let timedOut = false;
      let finished = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let startedAt = performance.now();

      const finish = () => {
        if (finished) return;
        finished = true;
        if (timer) clearTimeout(timer);
        worker.terminate();
        this.active.delete(abort);
        req.signal?.removeEventListener("abort", abort);
        const seen = new Set(results.map((r) => r.id));
        for (const t of req.tests) if (!seen.has(t.id)) results.push(skipped(t));
        resolve({
          results,
          console: logs,
          fatal,
          timedOut,
          totalMs: performance.now() - startedAt,
        });
      };

      worker.onmessage = (ev: MessageEvent) => {
        const msg = ev.data as
          | { type: "ready" }
          | { type: "log"; entry: ConsoleEntry }
          | { type: "start"; testId: string }
          | { type: "result"; result: TestResult }
          | { type: "fatal"; kind: "syntax" | "runtime"; error: NonNullable<RunOutcome["fatal"]> }
          | { type: "done" };
        switch (msg.type) {
          case "ready":
            startedAt = performance.now();
            timer = setTimeout(() => {
              timedOut = true;
              const t = req.tests.find((x) => x.id === currentId);
              if (t) {
                const r = skipped(t);
                r.status = "timeout";
                r.actual = `(timed out after ${req.timeoutMs}ms)`;
                r.ms = req.timeoutMs;
                results.push(r);
                onEvent?.({ type: "result", result: r });
              }
              fatal = {
                name: "TimeoutError",
                message: `Execution stopped after ${req.timeoutMs}ms. Look for an infinite loop or a recursion that never reaches its base case.`,
                frames: [],
                kind: "timeout",
              };
              finish();
            }, req.timeoutMs);
            break;
          case "log":
            logs.push(msg.entry);
            onEvent?.({ type: "log", entry: msg.entry });
            break;
          case "start":
            currentId = msg.testId;
            onEvent?.({ type: "start", testId: msg.testId });
            break;
          case "result":
            results.push(msg.result);
            currentId = null;
            onEvent?.({ type: "result", result: msg.result });
            break;
          case "fatal":
            fatal = { ...msg.error, kind: msg.kind };
            break;
          case "done":
            finish();
            break;
        }
      };

      worker.onerror = (ev) => {
        ev.preventDefault();
        fatal = {
          name: "WorkerError",
          message: ev.message || "The sandbox failed to start.",
          frames: [],
          kind: "runtime",
        };
        finish();
      };

      worker.postMessage({
        code: prepared.js,
        tests: req.tests,
        perTestMs: Math.min(1500, req.timeoutMs),
      });
    });
  }
}
