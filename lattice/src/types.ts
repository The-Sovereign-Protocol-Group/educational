export type Lang = "js" | "ts" | "py" | "rs";
export const LANGS: Lang[] = ["js", "ts", "py", "rs"];
export type Tier = "basic" | "intermediate" | "advanced";
export const TIERS: Tier[] = ["basic", "intermediate", "advanced"];

export interface LangMeta {
  label: string;
  short: string;
  color: string;
  ext: string;
  phase: 1 | 2 | 3;
  indent: string;
  runtime: string;
}

export const LANG_META: Record<Lang, LangMeta> = {
  js: { label: "JavaScript", short: "JS", color: "#f0db4f", ext: "js", phase: 1, indent: "  ", runtime: "Web Worker · native V8" },
  ts: { label: "TypeScript", short: "TS", color: "#5b9bf0", ext: "ts", phase: 1, indent: "  ", runtime: "Web Worker · tsc type-check + transpile" },
  py: { label: "Python", short: "PY", color: "#4fd1c5", ext: "py", phase: 2, indent: "    ", runtime: "Web Worker · Pyodide (WebAssembly)" },
  rs: { label: "Rust", short: "RS", color: "#f08a5d", ext: "rs", phase: 3, indent: "    ", runtime: "Web Worker · remote rustc sandbox" },
};

export const TIER_META: Record<Tier, { label: string; blurb: string; color: string }> = {
  basic: { label: "Basic", blurb: "Zero prior experience", color: "#34d399" },
  intermediate: { label: "Intermediate", blurb: "Project & lab ready", color: "#fbbf24" },
  advanced: { label: "Advanced", blurb: "University CS & systems", color: "#fb7185" },
};

export type ValType = "int" | "str" | "bool" | "int[]" | "str[]" | "int[][]";

export interface Param {
  name: string;
  type: ValType;
}

export interface TestCase {
  id: string;
  label: string;
  args: unknown[];
  expected: unknown;
  hidden?: boolean;
}

export interface Example {
  input: string;
  output: string;
  note?: string;
}

export interface Challenge {
  id: string;
  title: string;
  tier: Tier;
  topic: string;
  minutes: number;
  summary: string;
  statement: string[];
  constraints: string[];
  examples: Example[];
  edgeNotes: string[];
  idioms: Record<Lang, string>;
  hints: { nudge: string; clue: string };
  fn: string;
  params: Param[];
  returns: ValType;
  solutions: Record<Lang, string>;
  tests: TestCase[];
  budgetMs: number;
  bigO: { time: string; space: string };
}

export interface Section {
  title: string;
  body: string;
  code?: string;
  note: string;
}

export interface Module {
  id: string;
  lang: Lang;
  tier: Tier;
  title: string;
  blurb: string;
  minutes: number;
  prereqs: string[];
  concepts: string[];
  outcomes: string[];
  sections: Section[];
  pitfalls: string[];
  quiz: { q: string; a: string }[];
  labs: string[];
}

/* ---------- Execution engine types ---------- */

export type RunPhase = "idle" | "loading-runtime" | "compiling" | "running";
export type RunMode = "run" | "submit";

export interface Diagnostic {
  severity: "error" | "warning" | "info";
  message: string;
  line?: number;
  col?: number;
  code?: string;
  source?: string;
  guidance?: { title: string; body: string; fixes: string[] };
}

export interface LogLine {
  stream: "stdout" | "stderr" | "info";
  text: string;
}

export type TestStatus = "pass" | "fail" | "error" | "timeout" | "skipped";

export interface TestResult {
  id: string;
  label: string;
  hidden: boolean;
  status: TestStatus;
  input: string;
  expected: string;
  actual: string;
  ms: number;
  error?: string;
}

export type RunStatus = "ok" | "compile-error" | "runtime-error" | "timeout" | "offline" | "unavailable";

export interface RunResult {
  status: RunStatus;
  logs: LogLine[];
  diagnostics: Diagnostic[];
  tests: TestResult[];
  totalMs: number;
  note?: string;
  backend?: string;
}

export interface RunTimeouts {
  runMs: number;
  coldMs: number;
}

export interface RunConfig {
  timeouts: RunTimeouts;
  rustEndpoint: string;
  rustDirect: boolean;
}

/** Plain-data payload handed to a worker (must be structured-cloneable). */
export interface WorkerRequest {
  lang: Lang;
  code: string;
  fn: string;
  params: Param[];
  returns: ValType;
  tests: TestCase[];
  config: RunConfig;
  /** absolute URL resolved on the main thread (blob workers cannot resolve relative URLs) */
  rustEndpointAbs: string;
}

export type WorkerMessage =
  | { type: "phase"; phase: RunPhase; detail?: string }
  | { type: "log"; line: LogLine }
  | { type: "test"; index: number; result: TestResult }
  | { type: "diagnostics"; diagnostics: Diagnostic[] }
  | { type: "result"; result: Partial<RunResult> & { status: RunStatus } }
  | { type: "fatal"; message: string };

export interface RunRequest {
  lang: Lang;
  code: string;
  challenge: Challenge;
  mode: RunMode;
  config: RunConfig;
}
