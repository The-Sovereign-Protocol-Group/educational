import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, ChevronRight, CircleSlash, Clock, Terminal, WifiOff, XCircle, Play } from "lucide-react";
import type { Diagnostic, Lang, RunMode, RunPhase, RunResult, TestResult } from "@/types";
import type { Evaluation } from "@/lib/scoring";
import { EmptyState, Spinner } from "./ui";

interface Props {
  result: RunResult | null;
  running: boolean;
  phase: RunPhase;
  detail?: string;
  lang: Lang;
  mode: RunMode | null;
  evaluation: Evaluation | null;
  onJump: (line: number) => void;
}

type Tab = "tests" | "console" | "problems";

export function Diff({ expected, actual }: { expected: string; actual: string }) {
  let p = 0;
  while (p < expected.length && p < actual.length && expected[p] === actual[p]) p++;
  let s = 0;
  while (s < expected.length - p && s < actual.length - p && expected[expected.length - 1 - s] === actual[actual.length - 1 - s]) s++;
  const part = (str: string, cls: string) => (
    <>
      {str.slice(0, p)}
      <mark className={"rounded-sm px-px text-ink-50 " + cls}>{str.slice(p, str.length - s)}</mark>
      {str.slice(str.length - s)}
    </>
  );
  return (
    <div className="space-y-1 font-mono text-[12px] leading-relaxed">
      <div className="flex gap-2"><span className="w-16 shrink-0 text-ink-400">expected</span><span className="break-all text-ink-100">{part(expected, "bg-emerald-500/30")}</span></div>
      <div className="flex gap-2"><span className="w-16 shrink-0 text-ink-400">actual</span><span className="break-all text-ink-100">{part(actual, "bg-rose-500/35")}</span></div>
    </div>
  );
}

const STATUS = {
  pass: { icon: CheckCircle2, cls: "text-emerald-400", label: "pass" },
  fail: { icon: XCircle, cls: "text-rose-400", label: "fail" },
  error: { icon: XCircle, cls: "text-rose-400", label: "error" },
  timeout: { icon: Clock, cls: "text-amber-300", label: "timeout" },
  skipped: { icon: CircleSlash, cls: "text-ink-400", label: "skipped" },
} as const;

function TestRow({ t, index }: { t: TestResult; index: number }) {
  const [open, setOpen] = useState(t.status !== "pass" && t.status !== "skipped" && !t.hidden);
  useEffect(() => setOpen(t.status !== "pass" && t.status !== "skipped" && !t.hidden), [t.status, t.hidden]);
  const S = STATUS[t.status];
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 380, damping: 30, delay: Math.min(index * 0.035, 0.3) }} className={"rounded-lg border " + (t.status === "pass" ? "border-emerald-500/20 bg-emerald-500/[0.04]" : t.status === "skipped" ? "border-ink-700 bg-ink-900" : "border-rose-500/25 bg-rose-500/[0.05]")}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2.5 px-3 py-2 text-left">
        <S.icon className={"size-4 shrink-0 " + S.cls} aria-label={S.label} />
        <span className="min-w-0 flex-1 truncate text-[13px] text-ink-50">{t.label}</span>
        <span className="font-mono text-[11px] tabular-nums text-ink-300">{t.status === "skipped" ? "—" : t.ms.toFixed(t.ms < 10 ? 2 : 0) + " ms"}</span>
        <ChevronRight className={"size-3.5 text-ink-400 transition-transform " + (open ? "rotate-90" : "")} />
      </button>
      {open && (
        <div className="space-y-2 border-t border-ink-700/70 px-3 py-2.5 text-[12px]">
          {t.hidden ? (
            <p className="text-ink-300">Hidden edge-case test — input and expected output stay private so you must reason about the edge, not memorize it.</p>
          ) : (
            <div className="flex gap-2 font-mono"><span className="w-16 shrink-0 text-ink-400">input</span><span className="break-all text-ink-100">{t.input}</span></div>
          )}
          {t.error ? (
            <p className={"font-mono " + (t.status === "skipped" ? "text-ink-300" : "text-rose-300")}>{t.status === "skipped" ? `Not executed: ${t.error}` : t.error}</p>
          ) : t.status === "skipped" ? (
            <p className="text-ink-300">Not executed.</p>
          ) : t.hidden ? (
            t.status === "pass" ? null : <p className="font-mono text-rose-300">Output did not match the hidden expectation.</p>
          ) : t.status === "pass" ? (
            <div className="flex gap-2 font-mono"><span className="w-16 shrink-0 text-ink-400">output</span><span className="break-all text-emerald-200">{t.actual}</span></div>
          ) : (
            <Diff expected={t.expected} actual={t.actual} />
          )}
        </div>
      )}
    </motion.li>
  );
}

function DiagCard({ d, onJump }: { d: Diagnostic; onJump: (l: number) => void }) {
  const tone = d.severity === "error" ? "border-rose-500/30 bg-rose-500/[0.06] text-rose-200" : d.severity === "warning" ? "border-amber-400/30 bg-amber-400/[0.06] text-amber-100" : "border-sky-400/25 bg-sky-400/[0.05] text-sky-100";
  return (
    <li className={"rounded-lg border px-3 py-2.5 " + tone}>
      <div className="flex items-start gap-2">
        {d.severity === "error" ? <XCircle className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
        <div className="min-w-0 flex-1">
          <p className="break-words font-mono text-[12.5px] leading-relaxed">{d.message}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-300">
            {d.code && <span className="rounded bg-ink-800 px-1.5 py-px">{d.code}</span>}
            {d.line && (
              <button onClick={() => onJump(d.line!)} className="rounded bg-ink-800 px-1.5 py-px text-ink-100 underline-offset-2 hover:underline">
                line {d.line}{d.col ? `:${d.col}` : ""} ↗
              </button>
            )}
            {d.source && !d.source.includes("\n") && <span>{d.source}</span>}
          </div>
          {d.source?.includes("\n") && <pre className="mt-2 max-h-40 overflow-auto rounded bg-ink-950/80 p-2 text-[11.5px] leading-snug text-ink-200">{d.source}</pre>}
          {d.guidance && (
            <div className="mt-2.5 rounded-md border border-amber-400/25 bg-ink-950/60 p-2.5 text-ink-100">
              <p className="text-[12px] font-semibold text-amber-200">💡 {d.guidance.title}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-ink-200">{d.guidance.body}</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[12px] text-ink-200">{d.guidance.fixes.map((f, i) => <li key={i}>{f}</li>)}</ul>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

const PHASE_TEXT: Record<RunPhase, string> = {
  idle: "Ready",
  "loading-runtime": "Starting the isolated worker and runtime…",
  compiling: "Compiling…",
  running: "Executing tests inside the worker…",
};

export function OutputPanel({ result, running, phase, detail, lang, mode, evaluation, onJump }: Props) {
  const [tab, setTab] = useState<Tab>("tests");
  const problems = useMemo(() => result?.diagnostics.filter((d) => d.severity !== "info" || true) ?? [], [result]);
  const errCount = problems.filter((d) => d.severity === "error").length;

  useEffect(() => {
    if (!result) return;
    const anyExec = result.tests.some((t) => t.status !== "skipped");
    setTab(!anyExec && problems.length ? "problems" : "tests");
  }, [result, problems.length]);

  const passed = result?.tests.filter((t) => t.status === "pass").length ?? 0;
  const total = result?.tests.length ?? 0;
  const tabs: { id: Tab; label: string; count?: number; tone?: string }[] = [
    { id: "tests", label: "Tests", count: result ? passed : undefined },
    { id: "console", label: "Console", count: result?.logs.length },
    { id: "problems", label: "Problems", count: problems.length, tone: errCount ? "bg-rose-500/20 text-rose-200" : undefined },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col bg-ink-900">
      <div role="tablist" aria-label="Output" className="flex shrink-0 items-center gap-1 border-b border-ink-700 px-2 pt-1.5">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={"relative flex items-center gap-1.5 rounded-t-md px-3 py-1.5 text-[12px] font-semibold " + (tab === t.id ? "text-ink-50" : "text-ink-300 hover:text-ink-100")}>
            {t.label}
            {t.count !== undefined && <span className={"rounded px-1 font-mono text-[10px] tabular-nums " + (t.tone ?? "bg-ink-700 text-ink-200")}>{t.count}</span>}
            {tab === t.id && <motion.span layoutId="out-tab" className="absolute inset-x-1 -bottom-px h-0.5 rounded bg-indigo-400" />}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-3 pr-2 font-mono text-[11px] tabular-nums text-ink-300">
          {running && (
            <span className="flex items-center gap-1.5 text-indigo-300"><Spinner className="size-3" />{phase}</span>
          )}
          {!running && result && (
            <>
              {mode && <span className="hidden sm:inline">{mode === "submit" ? "submit · all tests" : "run · visible tests"}</span>}
              <span>{result.totalMs} ms</span>
            </>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3" role="tabpanel" aria-live="polite">
        {running && (
          <div className="mb-3 rounded-lg border border-indigo-400/25 bg-indigo-400/[0.06] p-3">
            <div className="flex items-center gap-2 text-[13px] text-indigo-100"><Spinner />{detail ?? PHASE_TEXT[phase]}</div>
            {lang === "py" && phase === "loading-runtime" && <p className="mt-1.5 text-[12px] text-indigo-200/70">First Python run downloads the Pyodide WebAssembly runtime (~10 MB). It is cached afterwards — the cold-start timeout is configurable in Settings.</p>}
            {lang === "rs" && <p className="mt-1.5 text-[12px] text-indigo-200/70">Sending your crate to the sandboxed compiler. If it cannot be reached you will get offline compiler guidance instead.</p>}
            {lang === "ts" && phase === "compiling" && <p className="mt-1.5 text-[12px] text-indigo-200/70">The first type-check loads the TypeScript compiler and its lib files inside the worker.</p>}
            <div className="skeleton mt-3 h-2 rounded" />
          </div>
        )}

        {!result && !running && (
          <EmptyState icon={<Terminal className="size-5" />} title="No output yet">
            Press <kbd className="kbd">Ctrl/⌘</kbd> + <kbd className="kbd">Enter</kbd> to run the visible tests, or <kbd className="kbd">⇧</kbd> to submit against hidden edge cases too.
          </EmptyState>
        )}

        {result && (
          <AnimatePresence mode="wait">
            <motion.div key={result.totalMs + "-" + result.tests.length + tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
              {result.status === "offline" && (
                <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/[0.07] p-3 text-[13px] text-amber-100">
                  <WifiOff className="mt-0.5 size-4 shrink-0" />
                  <div><b>Rust compiler unreachable.</b> Tests were not executed, so nothing below is a pass or a fail. Static guidance is in the Problems tab.</div>
                </div>
              )}
              {result.status === "timeout" && (
                <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/[0.07] p-3 text-[13px] text-amber-100">
                  <Clock className="mt-0.5 size-4 shrink-0" />
                  <div><b>Worker terminated by the timeout guard.</b> The page stayed responsive. See Problems for how to fix runaway loops.</div>
                </div>
              )}
              {tab === "tests" && (
                <>
                  {total > 0 && result.tests.some((t) => t.status !== "skipped") && (
                    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-ink-700 bg-ink-850 px-3 py-2">
                      <span className={"font-mono text-sm font-bold tabular-nums " + (passed === total ? "text-emerald-400" : "text-rose-300")}>{passed}/{total} passed</span>
                      <div className="h-1.5 min-w-24 flex-1 overflow-hidden rounded-full bg-ink-700"><motion.div className={passed === total ? "h-full bg-emerald-400" : "h-full bg-rose-400"} initial={{ width: 0 }} animate={{ width: `${(passed / total) * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} /></div>
                      {evaluation && mode === "submit" && (
                        <span className="font-mono text-xs tabular-nums text-ink-200">score <b className="text-ink-50">{evaluation.score}</b> · edge {evaluation.hiddenPass}/{evaluation.hiddenTotal} · speed {Math.round(evaluation.speed * 100)}%</span>
                      )}
                      {evaluation?.typeErrors ? <span className="rounded bg-rose-500/15 px-1.5 font-mono text-[11px] text-rose-200">{evaluation.typeErrors} type error{evaluation.typeErrors > 1 ? "s" : ""} block a pass</span> : null}
                      {evaluation?.passed && mode === "submit" && <span className="flex items-center gap-1 text-xs font-semibold text-emerald-300"><CheckCircle2 className="size-3.5" /> Accepted</span>}
                    </div>
                  )}
                  <ul className="space-y-1.5">{result.tests.map((t, i) => <TestRow key={t.id + result.totalMs} t={t} index={i} />)}</ul>
                </>
              )}
              {tab === "console" &&
                (result.logs.length ? (
                  <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed">
                    {result.logs.map((l, i) => (
                      <div key={i} className={l.stream === "stderr" ? "text-rose-300" : l.stream === "info" ? "text-ink-400" : "text-ink-100"}>
                        <span className="mr-2 select-none text-ink-500">›</span>{l.text}
                      </div>
                    ))}
                  </pre>
                ) : (
                  <EmptyState icon={<Terminal className="size-5" />} title="Console is empty">Anything you print (console.log, print, println!) shows up here.</EmptyState>
                ))}
              {tab === "problems" &&
                (problems.length ? (
                  <ul className="space-y-2">{problems.map((d, i) => <DiagCard key={i} d={d} onJump={onJump} />)}</ul>
                ) : (
                  <EmptyState icon={<CheckCircle2 className="size-5 text-emerald-400" />} title="No problems detected">Compiler and runtime diagnostics appear here with plain-language guidance.</EmptyState>
                ))}
            </motion.div>
          </AnimatePresence>
        )}
        {!result && running && <div className="flex items-center gap-2 text-xs text-ink-400"><Play className="size-3" /> A strict timeout protects the page from infinite loops.</div>}
      </div>
    </div>
  );
}
