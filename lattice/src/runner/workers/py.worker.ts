import type { Diagnostic, WorkerMessage, WorkerRequest } from "@/types";
import { makeResult, skippedResult, truncate, type Post } from "../exec";

const ctx = self as unknown as {
  postMessage(m: WorkerMessage): void;
  onmessage: ((e: MessageEvent) => void) | null;
  importScripts?: (...u: string[]) => void;
  loadPyodide?: (o: { indexURL: string }) => Promise<Pyodide>;
};
const post: Post = (m) => ctx.postMessage(m);

interface PyFn {
  (...a: unknown[]): string;
}
interface Pyodide {
  runPython(code: string): unknown;
  globals: { get(name: string): PyFn };
  setStdout(o: { batched: (s: string) => void }): void;
  setStderr(o: { batched: (s: string) => void }): void;
}

const PYODIDE_VERSION = "0.26.4";
const BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

const HELPER = `
import json, time
__lt_ns = {}

def __lt_info(exc):
    line = None
    tb = exc.__traceback__
    while tb is not None:
        if tb.tb_frame.f_code.co_filename == "<user>":
            line = tb.tb_lineno
        tb = tb.tb_next
    msg = str(exc)
    if isinstance(exc, SyntaxError):
        line = exc.lineno
        msg = exc.msg
    return {"ok": False, "type": type(exc).__name__, "message": msg, "line": line}

def __lt_load(code):
    global __lt_ns
    __lt_ns = {"__name__": "__main__"}
    try:
        exec(compile(code, "<user>", "exec"), __lt_ns)
        return json.dumps({"ok": True})
    except BaseException as e:
        return json.dumps(__lt_info(e))

def __lt_call(name, args_json):
    fn = __lt_ns.get(name)
    if fn is None:
        return json.dumps({"ok": False, "type": "NameError", "message": "function " + name + " is not defined", "line": None})
    args = json.loads(args_json)
    t0 = time.perf_counter()
    try:
        r = fn(*args)
        ms = (time.perf_counter() - t0) * 1000
        return json.dumps({"ok": True, "value": r, "ms": ms})
    except BaseException as e:
        info = __lt_info(e)
        info["ms"] = (time.perf_counter() - t0) * 1000
        return json.dumps(info)
`;

let pyPromise: Promise<Pyodide> | null = null;

async function loadRuntime(): Promise<Pyodide> {
  if (!pyPromise) {
    pyPromise = (async () => {
      post({ type: "phase", phase: "loading-runtime", detail: `Downloading Pyodide ${PYODIDE_VERSION} (WebAssembly)… first run only` });
      let loader = ctx.loadPyodide;
      if (!loader) {
        try {
          ctx.importScripts!(BASE + "pyodide.js");
          loader = ctx.loadPyodide;
        } catch {
          const mod = (await import(/* @vite-ignore */ BASE + "pyodide.mjs")) as { loadPyodide: typeof loader };
          loader = mod.loadPyodide;
        }
      }
      const py = await loader!({ indexURL: BASE });
      py.runPython(HELPER);
      return py;
    })();
    pyPromise.catch(() => (pyPromise = null));
  }
  return pyPromise;
}

interface CallInfo {
  ok: boolean;
  value?: unknown;
  ms?: number;
  type?: string;
  message?: string;
  line?: number | null;
}

const PY_GUIDES: Record<string, { title: string; body: string; fixes: string[] }> = {
  IndentationError: { title: "IndentationError", body: "Python uses indentation to define blocks. Every line in a block must be indented by the same amount.", fixes: ["Use 4 spaces per level", "Never mix tabs and spaces", "Indent the body after a line ending with a colon"] },
  SyntaxError: { title: "SyntaxError", body: "Python could not parse this line.", fixes: ["Check for a missing colon after if/for/def", "Check brackets and quotes are closed", "Look at the line above too — the mistake is often just before the reported line"] },
  NameError: { title: "NameError", body: "A name is used before it is defined, or it is misspelled.", fixes: ["Check spelling and capitalization", "Define the variable or function before the call"] },
  TypeError: { title: "TypeError", body: "An operation was applied to a value of the wrong type.", fixes: ["Print type(x) to inspect the value", "Convert with int(), str() or float()"] },
  IndexError: { title: "IndexError", body: "A list index was outside 0..len-1.", fixes: ["Check for an empty list first", "Use len(xs) - 1 for the last index (or xs[-1])"] },
  KeyError: { title: "KeyError", body: "The dictionary does not contain that key.", fixes: ["Use d.get(key, default)", "Check `key in d` first"] },
  RecursionError: { title: "RecursionError", body: "Python limits the call stack (~1000 frames). Deep recursion fails.", fixes: ["Rewrite with an explicit stack (iterative DFS)", "Use bottom-up dynamic programming"] },
  ZeroDivisionError: { title: "ZeroDivisionError", body: "Division or modulo by zero.", fixes: ["Guard the divisor before dividing"] },
};

function diagFrom(info: CallInfo, source: string): Diagnostic {
  return {
    severity: "error",
    message: `${info.type}: ${info.message}`,
    line: info.line ?? undefined,
    source,
    code: info.type,
    guidance: info.type ? PY_GUIDES[info.type] : undefined,
  };
}

async function run(req: WorkerRequest) {
  const py = await loadRuntime();
  post({ type: "phase", phase: "running" });
  let n = 0;
  const emit = (stream: "stdout" | "stderr") => (text: string) => {
    n++;
    if (n <= 300) post({ type: "log", line: { stream, text: truncate(text, 2000) } });
    else if (n === 301) post({ type: "log", line: { stream: "info", text: "… output truncated after 300 lines" } });
  };
  py.setStdout({ batched: emit("stdout") });
  py.setStderr({ batched: emit("stderr") });

  const load = JSON.parse(py.globals.get("__lt_load")(req.code)) as CallInfo;
  if (!load.ok) {
    const syntax = load.type === "SyntaxError" || load.type === "IndentationError" || load.type === "TabError";
    post({ type: "result", result: { status: syntax ? "compile-error" : "runtime-error", diagnostics: [diagFrom(load, syntax ? "Python parser" : "top-level code")] } });
    return;
  }
  const call = py.globals.get("__lt_call");
  const diagnostics: Diagnostic[] = [];
  for (let i = 0; i < req.tests.length; i++) {
    const t = req.tests[i];
    let info: CallInfo;
    try {
      info = JSON.parse(call(req.fn, JSON.stringify(t.args))) as CallInfo;
    } catch (e) {
      info = { ok: false, type: "ResultError", message: "return value is not JSON-serializable: " + String((e as Error).message), ms: 0 };
    }
    if (info.ok) {
      post({ type: "test", index: i, result: makeResult(req, t, { actual: info.value, ms: info.ms ?? 0 }) });
    } else {
      const d = diagFrom(info, `test: ${t.label}`);
      post({ type: "test", index: i, result: makeResult(req, t, { error: d.message, ms: info.ms ?? 0 }) });
      if (!diagnostics.length && !t.hidden) diagnostics.push(d);
    }
  }
  post({ type: "result", result: { status: "ok", diagnostics } });
}

ctx.onmessage = (e: MessageEvent<{ type: "run"; payload: WorkerRequest }>) => {
  if (e.data.type !== "run") return;
  const req = e.data.payload;
  run(req).catch((err: unknown) => {
    const msg = String((err as Error)?.message ?? err);
    post({
      type: "result",
      result: {
        status: "unavailable",
        diagnostics: [{ severity: "error", message: "Could not start the Python runtime: " + msg, source: "Pyodide loader", guidance: { title: "Runtime unavailable", body: "Pyodide is downloaded once from a CDN and cached by your browser. It looks like the download failed.", fixes: ["Check your network connection and retry", "Corporate firewalls may block cdn.jsdelivr.net", "After one successful load it works offline from cache"] } }],
        tests: req.tests.map((t) => skippedResult(req, t, "runtime unavailable")),
      },
    });
  });
};
