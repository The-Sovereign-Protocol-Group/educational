import type { Diagnostic, LogLine, TestCase, TestResult, TestStatus, WorkerMessage, WorkerRequest } from "@/types";
import { deepEqual, fmtValue } from "@/curriculum/helpers";

export type Post = (m: WorkerMessage) => void;

export const truncate = (s: string, n = 240) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export function describeInput(params: { name: string }[], args: unknown[]): string {
  return truncate(params.map((p, i) => `${p.name} = ${fmtValue(args[i])}`).join(", "));
}

export function makeResult(
  req: Pick<WorkerRequest, "params">,
  t: TestCase,
  r: { actual?: unknown; actualText?: string; error?: string; ms: number; status?: TestStatus },
): TestResult {
  let status: TestStatus;
  if (r.status) status = r.status;
  else if (r.error) status = "error";
  else status = deepEqual(r.actual, t.expected) ? "pass" : "fail";
  return {
    id: t.id,
    label: t.label,
    hidden: !!t.hidden,
    status,
    input: describeInput(req.params, t.args),
    expected: truncate(fmtValue(t.expected)),
    actual: r.error ? "" : truncate(r.actualText ?? fmtValue(r.actual)),
    ms: Math.round(r.ms * 100) / 100,
    error: r.error,
  };
}

export function skippedResult(req: Pick<WorkerRequest, "params">, t: TestCase, error?: string): TestResult {
  return makeResult(req, t, { ms: 0, status: "skipped", error });
}

/** Console-style formatting for arbitrary values. */
export function inspect(v: unknown, depth = 0): string {
  if (typeof v === "string") return depth === 0 ? v : JSON.stringify(v);
  if (v === undefined) return "undefined";
  if (v === null) return "null";
  if (typeof v === "bigint") return v.toString() + "n";
  if (typeof v === "function") return `[Function ${v.name || "anonymous"}]`;
  if (typeof v === "symbol") return v.toString();
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (depth > 3) return "…";
  if (v instanceof Map) return `Map(${v.size}) {` + [...v].map(([k, x]) => `${inspect(k, depth + 1)} => ${inspect(x, depth + 1)}`).join(", ") + "}";
  if (v instanceof Set) return `Set(${v.size}) {` + [...v].map((x) => inspect(x, depth + 1)).join(", ") + "}";
  if (Array.isArray(v)) return "[" + v.map((x) => inspect(x, depth + 1)).join(", ") + "]";
  if (ArrayBuffer.isView(v)) return `${v.constructor.name}(${(v as unknown as { length: number }).length}) [` + Array.from(v as unknown as ArrayLike<number>).slice(0, 20).join(", ") + "]";
  if (typeof v === "object") {
    const entries = Object.entries(v as object).map(([k, x]) => `${k}: ${inspect(x, depth + 1)}`);
    return "{ " + entries.join(", ") + " }";
  }
  return String(v);
}

const MAX_LOG_LINES = 300;

export function makeConsole(post: Post) {
  let n = 0;
  const timers = new Map<string, number>();
  const emit = (stream: LogLine["stream"]) => (...args: unknown[]) => {
    n++;
    if (n <= MAX_LOG_LINES) post({ type: "log", line: { stream, text: truncate(args.map((a) => inspect(a)).join(" "), 2000) } });
    else if (n === MAX_LOG_LINES + 1) post({ type: "log", line: { stream: "info", text: `… output truncated after ${MAX_LOG_LINES} lines` } });
  };
  const log = emit("stdout");
  return {
    log,
    info: log,
    debug: log,
    table: log,
    dir: log,
    warn: emit("stderr"),
    error: emit("stderr"),
    time: (label = "default") => void timers.set(label, performance.now()),
    timeEnd: (label = "default") => {
      const t0 = timers.get(label);
      if (t0 !== undefined) log(`${label}: ${(performance.now() - t0).toFixed(3)} ms`);
    },
    assert: (cond: unknown, ...a: unknown[]) => {
      if (!cond) emit("stderr")("Assertion failed:", ...a);
    },
  };
}

export function stripExports(code: string): string {
  return code.replace(/^(\s*)export\s+(default\s+)?/gm, "$1");
}

function lineFromStack(stack: string | undefined): number | undefined {
  if (!stack) return undefined;
  const m = /user\.js:(\d+):(\d+)/.exec(stack);
  if (!m) return undefined;
  const line = Number(m[1]) - 2; // new Function adds a two-line header
  return line > 0 ? line : undefined;
}

/** Evaluate plain JavaScript and run the challenge tests against the named function. */
export async function runJsTests(js: string, req: WorkerRequest, post: Post, opts: { mapLines: boolean }): Promise<void> {
  post({ type: "phase", phase: "running" });
  const con = makeConsole(post);
  let factory: (c: unknown) => unknown;
  try {
    factory = new Function("console", `"use strict";${js}\n;return typeof ${req.fn} === "function" ? ${req.fn} : undefined;\n//# sourceURL=user.js`) as (c: unknown) => unknown;
  } catch (e) {
    const err = e as Error;
    post({
      type: "result",
      result: {
        status: "compile-error",
        diagnostics: [{ severity: "error", message: `${err.name}: ${err.message}`, source: "JavaScript parser", guidance: { title: "Syntax error", body: "The parser could not understand the code. Look for a missing bracket, quote or comma just before the point where things stop making sense.", fixes: ["Check that every ( [ { has a matching closer", "Check string quotes are closed", "Make sure keywords are spelled correctly (function, const, return)"] } }],
      },
    });
    return;
  }

  let fn: unknown;
  try {
    fn = factory(con);
  } catch (e) {
    const err = e as Error;
    post({
      type: "result",
      result: {
        status: "runtime-error",
        diagnostics: [{ severity: "error", message: `${err.name}: ${err.message}`, line: opts.mapLines ? lineFromStack(err.stack) : undefined, source: "top-level code" }],
      },
    });
    return;
  }
  if (typeof fn !== "function") {
    post({
      type: "result",
      result: {
        status: "runtime-error",
        diagnostics: [{ severity: "error", message: `Function "${req.fn}" was not found. Define it exactly as: function ${req.fn}(${req.params.map((p) => p.name).join(", ")}) { … }`, source: "grader" }],
      },
    });
    return;
  }

  const callable = fn as (...a: unknown[]) => unknown;
  const diagnostics: Diagnostic[] = [];
  for (let i = 0; i < req.tests.length; i++) {
    const t = req.tests[i];
    const args = structuredClone(t.args);
    const t0 = performance.now();
    try {
      let r = callable(...args);
      if (r && typeof (r as Promise<unknown>).then === "function") r = await r;
      const ms = performance.now() - t0;
      post({ type: "test", index: i, result: makeResult(req, t, { actual: r === undefined ? null : r, ms }) });
    } catch (e) {
      const err = e as Error;
      const ms = performance.now() - t0;
      const line = opts.mapLines ? lineFromStack(err.stack) : undefined;
      let message = `${err.name}: ${err.message}`;
      if (err instanceof RangeError && /call stack/i.test(err.message)) message += " — recursion too deep; try an explicit stack or iteration";
      post({ type: "test", index: i, result: makeResult(req, t, { error: message, ms }) });
      if (!diagnostics.length && !t.hidden) diagnostics.push({ severity: "error", message, line, source: `test: ${t.label}` });
    }
  }
  post({ type: "result", result: { status: "ok", diagnostics } });
}
