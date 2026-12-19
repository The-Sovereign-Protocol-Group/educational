import type { Lang, RunPhase, RunRequest, RunResult, WorkerRequest } from "@/types";
import { fnName } from "@/curriculum/helpers";
import { WorkerHost, type HostPolicy } from "./host";
import JsWorker from "./workers/js.worker?worker&inline";
import TsWorker from "./workers/ts.worker?worker&inline";
import PyWorker from "./workers/py.worker?worker&inline";
import RustWorker from "./workers/rust.worker?worker&inline";

export type PhaseListener = (phase: RunPhase, detail?: string) => void;

/** Unified adapter boundary: the UI only ever talks to this interface. */
export interface LanguageRunner {
  readonly lang: Lang;
  readonly label: string;
  /** one-line description of how code executes (shown in the UI) */
  readonly engine: string;
  isWarm(): boolean;
  /** lazy-load heavy runtimes ahead of the first run (no-op for native adapters) */
  warmup(): void;
  cancel(): void;
  run(req: RunRequest, onPhase?: PhaseListener): Promise<RunResult>;
}

interface Spec {
  lang: Lang;
  label: string;
  engine: string;
  factory: () => Worker;
  policy: (cfg: RunRequest["config"]) => HostPolicy;
}

class WorkerRunner implements LanguageRunner {
  private host: WorkerHost;
  constructor(private spec: Spec) {
    this.host = new WorkerHost(spec.factory);
  }
  get lang() {
    return this.spec.lang;
  }
  get label() {
    return this.spec.label;
  }
  get engine() {
    return this.spec.engine;
  }
  isWarm() {
    return this.host.warm;
  }
  warmup() {
    /* heavy runtimes load on first run so idle tabs cost nothing */
  }
  cancel() {
    this.host.cancel();
  }
  run(req: RunRequest, onPhase?: PhaseListener): Promise<RunResult> {
    const c = req.challenge;
    const wreq: WorkerRequest = {
      lang: req.lang,
      code: req.code,
      fn: fnName(c, req.lang),
      params: c.params,
      returns: c.returns,
      tests: req.mode === "submit" ? c.tests : c.tests.filter((t) => !t.hidden),
      config: req.config,
      rustEndpointAbs: new URL(req.config.rustEndpoint, location.href).href,
    };
    return this.host.run(wreq, this.spec.policy(req.config), onPhase);
  }
}

const SPECS: Record<Lang, Spec> = {
  js: {
    lang: "js",
    label: "JavaScript",
    engine: "Dedicated Web Worker · native V8",
    factory: () => new JsWorker(),
    policy: (c) => ({ coldMs: 10000, runMs: c.timeouts.runMs, label: "JavaScript worker" }),
  },
  ts: {
    lang: "ts",
    label: "TypeScript",
    engine: "Web Worker · tsc strict type-check → type-strip → V8",
    factory: () => new TsWorker(),
    policy: (c) => ({ coldMs: Math.min(c.timeouts.coldMs, 45000), runMs: c.timeouts.runMs, label: "TypeScript worker" }),
  },
  py: {
    lang: "py",
    label: "Python",
    engine: "Web Worker · Pyodide (CPython on WebAssembly), lazy-loaded",
    factory: () => new PyWorker(),
    policy: (c) => ({ coldMs: c.timeouts.coldMs, runMs: c.timeouts.runMs * 3, label: "Python worker" }),
  },
  rs: {
    lang: "rs",
    label: "Rust",
    engine: "Web Worker · Worker proxy → Rust Playground → offline guidance",
    factory: () => new RustWorker(),
    policy: (c) => ({ coldMs: Math.max(20000, Math.min(c.timeouts.coldMs, 60000)), runMs: 30000, label: "Rust compiler sandbox" }),
  },
};

const cache: Partial<Record<Lang, LanguageRunner>> = {};

export function getRunner(lang: Lang): LanguageRunner {
  return (cache[lang] ??= new WorkerRunner(SPECS[lang]));
}
