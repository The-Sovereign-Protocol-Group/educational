export type Tier = "basic" | "intermediate" | "advanced";
export type Language = "javascript" | "typescript";

export interface TestCase {
  id: string;
  /** Human label. For hidden tests this is the only thing the learner sees. */
  name: string;
  /** JS expression evaluated in the learner's scope. Also shown as the test input. */
  input: string;
  /** JS expression evaluated in the learner's scope that yields the expected value. */
  expected: string;
  hidden?: boolean;
  /** Large-input test used for execution-speed scoring. */
  perf?: boolean;
  /** Time budget (ms) for perf tests. */
  budgetMs?: number;
}

export interface Hint {
  title: string;
  body: string;
  code?: string;
}

export interface Example {
  input: string;
  output: string;
  note?: string;
}

export interface Challenge {
  id: string;
  title: string;
  fnName: string;
  prompt: string[];
  constraints: string[];
  examples: Example[];
  edgeNotes: string[];
  plan: string[];
  starter: { js: string; ts: string };
  solution: string;
  tests: TestCase[];
  hints: [Hint, Hint, Hint];
  timeoutMs?: number;
}

export type LessonBlock =
  | { type: "text"; title?: string; body: string[] }
  | { type: "mental"; title: string; body: string }
  | { type: "snippet"; title: string; caption?: string; code: string }
  | { type: "tip"; body: string }
  | { type: "warn"; body: string };

export interface CurriculumModule {
  id: string;
  tier: Tier;
  order: number;
  title: string;
  summary: string;
  topics: string[];
  minutes: number;
  prerequisites: string[];
  lesson: LessonBlock[];
  challenge: Challenge;
}

export interface AssessmentItem {
  id: string;
  tier: Tier;
  topic: string;
  /** Lesson to recommend when this item is weak. */
  moduleId: string;
  challenge: Omit<Challenge, "hints" | "plan" | "solution"> & { solution: string };
}

/* ---------- Runner contracts ---------- */

export interface StackFrame {
  fn: string;
  line: number;
  col: number;
}

export interface RunError {
  name: string;
  message: string;
  frames: StackFrame[];
  /** 1-based line in the learner's source, when known. */
  line?: number;
}

export type ConsoleLevel = "log" | "info" | "warn" | "error" | "debug";

export interface ConsoleEntry {
  id: number;
  level: ConsoleLevel;
  text: string;
}

export type TestStatus = "pass" | "fail" | "error" | "timeout" | "skipped";

export interface TestResult {
  id: string;
  name: string;
  input: string;
  expected: string;
  actual: string;
  status: TestStatus;
  hidden: boolean;
  perf: boolean;
  budgetMs?: number;
  ms: number;
  error?: RunError;
}

export interface RunRequest {
  code: string;
  language: Language;
  tests: TestCase[];
  timeoutMs: number;
  /** Abort this run (and only this run). Resolves with a "Cancelled" fatal. */
  signal?: AbortSignal;
}

export type RunEvent =
  | { type: "log"; entry: ConsoleEntry }
  | { type: "start"; testId: string }
  | { type: "result"; result: TestResult };

export interface RunOutcome {
  results: TestResult[];
  console: ConsoleEntry[];
  /** Top-level failure (syntax error, uncaught exception, timeout with no test running). */
  fatal?: RunError & { kind: "syntax" | "runtime" | "timeout" };
  timedOut: boolean;
  totalMs: number;
}

/** Plug additional runtimes (e.g. Python via Pyodide) in by implementing this. */
export interface RunnerAdapter {
  id: string;
  label: string;
  languages: readonly Language[] | readonly string[];
  run(req: RunRequest, onEvent?: (e: RunEvent) => void): Promise<RunOutcome>;
  /** Abort in-flight execution if supported. */
  cancel?(): void;
}

/* ---------- Persistence ---------- */

export interface ModuleProgress {
  moduleId: string;
  lessonCompleted: boolean;
  challengeCompleted: boolean;
  bestPassed: number;
  bestTotal: number;
  hintsUsed: number;
  updatedAt: number;
}

export interface SubmissionRecord {
  id: string;
  moduleId: string;
  language: Language;
  kind: "run" | "submit";
  passed: boolean;
  passedCount: number;
  totalCount: number;
  durationMs: number;
  code: string;
  createdAt: number;
}

export interface TopicScore {
  topic: string;
  tier: Tier;
  moduleId: string;
  score: number;
}

export interface AssessmentRecord {
  id: string;
  score: number;
  correctness: number;
  edgeCases: number;
  speed: number;
  durationMs: number;
  breakdown: TopicScore[];
  recommendedModuleId: string;
  level: Tier;
  createdAt: number;
}

export interface PersistedState {
  clientId: string;
  progress: Record<string, ModuleProgress>;
  submissions: SubmissionRecord[];
  assessments: AssessmentRecord[];
  drafts: Record<string, string>;
}
