import type { Diagnostic, LogLine, TestResult, WorkerMessage, WorkerRequest } from "@/types";
import { makeResult, skippedResult, truncate } from "../exec";
import { buildRustProgram, lintRust, parseRustc, RUST_GUIDES } from "../rustTools";

const ctx = self as unknown as { postMessage(m: WorkerMessage): void; onmessage: ((e: MessageEvent) => void) | null };
const post = (m: WorkerMessage) => ctx.postMessage(m);

interface PlaygroundResponse {
  success: boolean;
  stdout: string;
  stderr: string;
}

const PLAYGROUND = "https://play.rust-lang.org/execute";

async function call(url: string, code: string): Promise<PlaygroundResponse> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 40000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ channel: "stable", mode: "debug", edition: "2021", crateType: "bin", tests: false, backtrace: false, code }),
      signal: ctl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Partial<PlaygroundResponse>;
    if (typeof data.stdout !== "string" || typeof data.stderr !== "string") throw new Error("unexpected response shape");
    return { success: !!data.success, stdout: data.stdout, stderr: data.stderr };
  } finally {
    clearTimeout(timer);
  }
}

function offline(req: WorkerRequest, reason: string) {
  const diagnostics: Diagnostic[] = lintRust(req.code, req.fn);
  diagnostics.unshift({
    severity: "warning",
    message: "Rust compiler unreachable — tests were NOT executed.",
    source: "Rust adapter",
    guidance: {
      title: "Offline mode",
      body: `Neither the Worker proxy nor the Rust Playground could be reached (${reason}). The notes below come from a small static checker, not rustc, so treat them as hints.`,
      fixes: ["Deploy the Cloudflare Worker (npm run deploy) to proxy rustc for your users", "Or check your connection and press Run again", "Settings → Rust lets you point to another Playground-compatible endpoint"],
    },
  });
  post({ type: "result", result: { status: "offline", diagnostics, tests: req.tests.map((t) => skippedResult(req, t, "compiler offline")), note: reason } });
}

async function run(req: WorkerRequest) {
  post({ type: "phase", phase: "compiling", detail: "Compiling with rustc (remote sandbox)…" });

  if (/\bfn\s+main\s*\(/.test(req.code)) {
    post({
      type: "result",
      result: {
        status: "compile-error",
        diagnostics: [{ severity: "error", message: "the name `main` is defined multiple times — remove your fn main; the grader appends its own", code: "E0428", source: "grader pre-check", guidance: RUST_GUIDES.E0428 }],
        tests: req.tests.map((t) => skippedResult(req, t, "compile error")),
      },
    });
    return;
  }

  const program = buildRustProgram(req);
  let resp: PlaygroundResponse | null = null;
  let backend = "";
  const reasons: string[] = [];
  try {
    resp = await call(req.rustEndpointAbs, program);
    backend = "Worker proxy";
  } catch (e) {
    reasons.push(`proxy: ${(e as Error).message}`);
  }
  if (!resp && req.config.rustDirect) {
    try {
      resp = await call(PLAYGROUND, program);
      backend = "play.rust-lang.org";
    } catch (e) {
      reasons.push(`playground: ${(e as Error).message}`);
    }
  }
  if (!resp) {
    offline(req, reasons.join("; ") || "network disabled");
    return;
  }

  const diagnostics = parseRustc(resp.stderr);
  const hasError = diagnostics.some((d) => d.severity === "error");
  if (!resp.success || hasError) {
    if (!hasError) {
      const tail = resp.stderr.split("\n").filter((l) => l.trim() && !/^\s*(Compiling|Finished|Running)/.test(l)).slice(-6).join("\n");
      diagnostics.push({ severity: "error", message: truncate(tail || "compilation failed", 600), source: "rustc" });
    }
    post({ type: "result", result: { status: "compile-error", diagnostics, backend, tests: req.tests.map((t) => skippedResult(req, t, "compile error")) } });
    return;
  }

  post({ type: "phase", phase: "running" });
  const logs: LogLine[] = [];
  const found = new Map<number, TestResult>();
  for (const line of resp.stdout.split("\n")) {
    if (!line.startsWith("@@LT\t")) {
      if (line.length) logs.push({ stream: "stdout", text: line });
      continue;
    }
    const [, idx, us, kind, ...rest] = line.split("\t");
    const i = Number(idx);
    const t = req.tests[i];
    if (!t) continue;
    const ms = Number(us) / 1000;
    if (kind === "panic") {
      found.set(i, makeResult(req, t, { error: "thread panicked (see console for the message)", ms }));
      continue;
    }
    const raw = rest.join("\t");
    let actual: unknown = raw;
    try {
      actual = JSON.parse(raw);
    } catch {
      /* keep raw debug text */
    }
    found.set(i, makeResult(req, t, { actual, actualText: raw, ms }));
  }
  for (const l of resp.stderr.split("\n")) {
    if (!l.trim() || /^\s*(Compiling|Finished|Running)/.test(l)) continue;
    if (/^(warning|error)|^\s*(-->|\||=|\d+ \|)/.test(l)) continue;
    logs.push({ stream: "stderr", text: l });
  }
  const tests = req.tests.map((t, i) => found.get(i) ?? skippedResult(req, t, "no output from program"));
  post({ type: "result", result: { status: "ok", diagnostics, logs, tests, backend } });
}

ctx.onmessage = (e: MessageEvent<{ type: "run"; payload: WorkerRequest }>) => {
  if (e.data.type !== "run") return;
  run(e.data.payload).catch((err: unknown) => post({ type: "fatal", message: String((err as Error)?.message ?? err) }));
};
