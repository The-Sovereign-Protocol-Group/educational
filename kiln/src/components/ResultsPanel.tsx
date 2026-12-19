"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Clock,
  Loader2,
  Lock,
  MinusCircle,
  Play,
  Terminal,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { diffStrings, formatFrame, formatMs } from "@/lib/format";
import type { ConsoleEntry, RunOutcome, TestCase, TestResult } from "@/lib/types";

export type RunStatus = "idle" | "running" | "done";

interface Props {
  tab: "tests" | "console";
  onTab: (t: "tests" | "console") => void;
  plan: TestCase[];
  results: TestResult[];
  consoleEntries: ConsoleEntry[];
  status: RunStatus;
  kind: "run" | "submit" | null;
  fatal?: RunOutcome["fatal"];
  totalMs: number;
  hiddenCount: number;
  banner?: ReactNode;
  modKey: string;
  onSubmit?: () => void;
  onJumpToLine?: (line: number) => void;
  canSubmit: boolean;
}

const spring = { type: "spring", stiffness: 520, damping: 32 } as const;

function Diff({ expected, actual }: { expected: string; actual: string }) {
  const d = diffStrings(actual, expected);
  return (
    <div className="grid gap-1.5 font-mono text-[12.5px] leading-relaxed">
      <div className="flex gap-3">
        <span className="w-16 shrink-0 text-ink-400">expected</span>
        <code className="min-w-0 break-all text-ink-100">
          {d.b[0]}
          <mark className="rounded-sm bg-emerald-400/20 text-emerald-200">{d.b[1]}</mark>
          {d.b[2]}
        </code>
      </div>
      <div className="flex gap-3">
        <span className="w-16 shrink-0 text-ink-400">actual</span>
        <code className="min-w-0 break-all text-ink-100">
          {d.a[0]}
          <mark className="rounded-sm bg-rose-400/25 text-rose-200">{d.a[1]}</mark>
          {d.a[2]}
        </code>
      </div>
    </div>
  );
}

function StatusIcon({ status, pending }: { status: TestResult["status"] | "pending" | "running"; pending?: boolean }) {
  if (pending || status === "pending") return <CircleDashed className="size-4 text-ink-500" aria-label="Pending" />;
  if (status === "running") return <Loader2 className="size-4 animate-spin text-accent" aria-label="Running" />;
  const common = { initial: { scale: 0.4, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: spring } as const;
  if (status === "pass")
    return (
      <motion.span {...common} className="inline-flex">
        <CheckCircle2 className="size-4 text-emerald-400" aria-label="Passed" />
      </motion.span>
    );
  if (status === "fail" || status === "error")
    return (
      <motion.span {...common} className="inline-flex">
        <XCircle className="size-4 text-rose-400" aria-label={status === "fail" ? "Failed" : "Error"} />
      </motion.span>
    );
  if (status === "timeout")
    return (
      <motion.span {...common} className="inline-flex">
        <AlertTriangle className="size-4 text-amber-300" aria-label="Timed out" />
      </motion.span>
    );
  return <MinusCircle className="size-4 text-ink-500" aria-label="Skipped" />;
}

function Row({ t, r, current, index }: { t: TestCase; r?: TestResult; current: boolean; index: number }) {
  const failing = !!r && r.status !== "pass" && r.status !== "skipped";
  const [open, setOpen] = useState<boolean | null>(null);
  const expanded = open ?? (failing && !t.hidden);
  const status = r ? r.status : current ? "running" : "pending";
  const canExpand = !!r && r.status !== "skipped";
  const overBudget = !!r && r.perf && r.status === "pass" && r.budgetMs !== undefined && r.ms > r.budgetMs;

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring, delay: Math.min(index, 8) * 0.025 }}
      className={`rounded-lg border ${
        r?.status === "pass"
          ? "border-ink-700 bg-ink-850"
          : failing
            ? "border-rose-400/25 bg-rose-400/[0.04]"
            : "border-ink-700/70 bg-ink-850/60"
      }`}
    >
      <button
        className="flex w-full items-center gap-2.5 px-3 py-2 text-left disabled:cursor-default"
        onClick={() => canExpand && setOpen(!expanded)}
        aria-expanded={canExpand ? expanded : undefined}
        disabled={!canExpand}
      >
        <StatusIcon status={status} />
        <span className={`min-w-0 flex-1 truncate text-[13px] ${r ? "text-ink-100" : "text-ink-400"}`}>
          {t.hidden && <Lock className="mr-1.5 mb-0.5 inline size-3 text-ink-400" aria-label="Hidden test" />}
          {t.name}
        </span>
        {t.perf && <span className="rounded border border-ink-600 px-1.5 text-[10px] tracking-wide text-ink-300 uppercase">speed</span>}
        {r && r.status !== "skipped" && (
          <span className={`tnum shrink-0 text-xs ${overBudget ? "text-amber-300" : "text-ink-400"}`}>{formatMs(r.ms)}</span>
        )}
        {canExpand && (
          <ChevronRight className={`size-3.5 shrink-0 text-ink-500 transition-transform ${expanded ? "rotate-90" : ""}`} aria-hidden />
        )}
      </button>
      <AnimatePresence initial={false}>
        {expanded && r && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 450, damping: 42 }}
            className="overflow-hidden"
          >
            <div className="space-y-2.5 border-t border-ink-700/70 px-3 py-2.5">
              {t.hidden ? (
                <p className="text-[12.5px] leading-relaxed text-ink-300">
                  {r.status === "pass"
                    ? "Hidden edge case passed."
                    : r.status === "timeout"
                      ? "This hidden test did not finish in time. Check loops, recursion depth and algorithmic complexity."
                      : "This hidden edge case failed. The input and expected output stay hidden, but the title above names the scenario, so re-read the edge-case notes."}
                </p>
              ) : (
                <>
                  <div className="flex gap-3 font-mono text-[12.5px] leading-relaxed">
                    <span className="w-16 shrink-0 text-ink-400">input</span>
                    <code className="min-w-0 break-all whitespace-pre-wrap text-ink-100">{t.input}</code>
                  </div>
                  {r.status === "pass" ? (
                    <div className="flex gap-3 font-mono text-[12.5px]">
                      <span className="w-16 shrink-0 text-ink-400">output</span>
                      <code className="min-w-0 break-all text-emerald-300">{r.actual}</code>
                    </div>
                  ) : r.expected ? (
                    <Diff expected={r.expected} actual={r.actual} />
                  ) : (
                    <div className="flex gap-3 font-mono text-[12.5px]">
                      <span className="w-16 shrink-0 text-ink-400">result</span>
                      <code className="min-w-0 break-all text-amber-200">{r.actual}</code>
                    </div>
                  )}
                </>
              )}
              {r.perf && r.budgetMs !== undefined && (
                <p className={`flex items-center gap-1.5 text-xs ${overBudget ? "text-amber-300" : "text-ink-300"}`}>
                  <Clock className="size-3" aria-hidden />
                  <span className="tnum">
                    {formatMs(r.ms)} of {r.budgetMs} ms budget
                  </span>
                  {overBudget && <span>: correct but slow. Look for a better algorithm or data structure.</span>}
                </p>
              )}
              {r.error && (
                <div className="rounded-md border border-rose-400/20 bg-ink-950 p-2.5 font-mono text-[12px] leading-relaxed">
                  <div className="text-rose-300">
                    {r.error.name}: {r.error.message}
                  </div>
                  {r.error.frames.map((f, i) => (
                    <div key={i} className="text-ink-400">
                      {"  "}
                      {formatFrame(f)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export function ResultsPanel(p: Props) {
  const passed = p.results.filter((r) => r.status === "pass").length;
  const total = p.plan.length;
  const byId = new Map(p.results.map((r) => [r.id, r]));
  const firstPending = p.plan.find((t) => !byId.has(t.id));
  const allPass = p.status === "done" && total > 0 && passed === total && !p.fatal;
  const logCount = p.consoleEntries.length;

  return (
    <div className="flex h-full min-h-0 flex-col bg-ink-900">
      <div className="flex shrink-0 items-center gap-1 border-b border-ink-700 px-2" role="tablist" aria-label="Output">
        {(
          [
            ["tests", "Tests", total > 0 && p.status !== "idle" ? `${passed}/${total}` : null],
            ["console", "Console", logCount ? String(logCount) : null],
          ] as const
        ).map(([id, label, badge]) => (
          <button
            key={id}
            role="tab"
            aria-selected={p.tab === id}
            onClick={() => p.onTab(id)}
            className={`relative flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium transition-colors ${
              p.tab === id ? "text-ink-50" : "text-ink-400 hover:text-ink-200"
            }`}
          >
            {id === "console" && <Terminal className="size-3.5" aria-hidden />}
            {label}
            {badge && (
              <span
                className={`tnum rounded-full px-1.5 text-[11px] ${
                  id === "tests" && p.status === "done"
                    ? allPass
                      ? "bg-emerald-400/15 text-emerald-300"
                      : "bg-rose-400/15 text-rose-300"
                    : "bg-ink-700 text-ink-200"
                }`}
              >
                {badge}
              </span>
            )}
            {p.tab === id && (
              <motion.span layoutId="results-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" transition={spring} />
            )}
          </button>
        ))}
        <div className="tnum ml-auto flex items-center gap-2 pr-2 text-xs text-ink-400" aria-live="polite">
          {p.status === "running" && (
            <span className="flex items-center gap-1.5 text-accent">
              <Loader2 className="size-3.5 animate-spin" aria-hidden /> Running {p.kind === "submit" ? "all tests" : "visible tests"}…
            </span>
          )}
          {p.status === "done" && (
            <>
              <Clock className="size-3" aria-hidden /> {formatMs(p.totalMs)}
            </>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {p.banner}

        {p.fatal && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            role="alert"
            className="mb-3 rounded-lg border border-rose-400/30 bg-rose-400/[0.06] p-3"
          >
            <div className="flex items-center gap-2 text-[13px] font-semibold text-rose-200">
              <XCircle className="size-4" aria-hidden />
              {p.fatal.kind === "syntax" ? "Syntax error" : p.fatal.kind === "timeout" ? "Time limit exceeded" : "Runtime error"}
            </div>
            <pre className="mt-2 overflow-x-auto font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap text-rose-100">
              {p.fatal.name}: {p.fatal.message}
            </pre>
            {p.fatal.frames.length > 0 && (
              <div className="mt-1.5 font-mono text-[12px] text-ink-300">
                {p.fatal.frames.map((f, i) => (
                  <button
                    key={i}
                    onClick={() => p.onJumpToLine?.(f.line)}
                    className="block rounded px-1 text-left hover:bg-ink-800 hover:text-accent"
                    title="Jump to this line"
                  >
                    {"  "}
                    {formatFrame(f)}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {p.tab === "tests" ? (
          p.status === "idle" ? (
            <EmptyState
              title="Nothing has run yet"
              body={
                <>
                  <kbd className="kbd">{p.modKey}</kbd> <kbd className="kbd">↵</kbd> runs the visible tests. <kbd className="kbd">{p.modKey}</kbd>{" "}
                  <kbd className="kbd">⇧</kbd> <kbd className="kbd">↵</kbd> submits and adds {p.hiddenCount} hidden edge-case tests plus speed checks.
                </>
              }
            />
          ) : (
            <>
              <ul className="space-y-1.5">
                {p.plan.map((t, i) => (
                  <Row key={t.id} t={t} r={byId.get(t.id)} current={p.status === "running" && firstPending?.id === t.id} index={i} />
                ))}
              </ul>
              {p.status === "done" && p.kind === "run" && allPass && p.canSubmit && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={spring}
                  className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-300/25 bg-amber-300/[0.06] p-3 text-[13px] text-amber-100"
                >
                  <span className="min-w-0 flex-1">
                    Visible tests pass. {p.hiddenCount} hidden edge-case and speed tests are waiting on submit.
                  </span>
                  <button
                    onClick={p.onSubmit}
                    className="inline-flex items-center gap-1.5 rounded-md bg-amber-300 px-3 py-1.5 text-[13px] font-semibold text-ink-950 transition hover:bg-amber-200 active:scale-[0.98]"
                  >
                    <Play className="size-3.5 fill-current" aria-hidden /> Submit
                  </button>
                </motion.div>
              )}
            </>
          )
        ) : p.consoleEntries.length === 0 ? (
          <EmptyState
            title="Console is quiet"
            body={
              <>
                Anything you pass to <code className="text-ink-100">console.log</code> shows up here, in order, with errors in rose and warnings in amber.
              </>
            }
          />
        ) : (
          <ul className="font-mono text-[12.5px] leading-relaxed" aria-label="Console output">
            {p.consoleEntries.map((e) => (
              <li
                key={e.id}
                className={`flex gap-2.5 border-b border-ink-800 py-1 whitespace-pre-wrap ${
                  e.level === "error" ? "text-rose-300" : e.level === "warn" ? "text-amber-200" : e.level === "debug" ? "text-ink-400" : "text-ink-100"
                }`}
              >
                <span className="tnum w-6 shrink-0 text-right text-ink-500 select-none">{e.id}</span>
                <span className="min-w-0 break-all">{e.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: ReactNode }) {
  return (
    <div className="grid h-full min-h-40 place-items-center px-6 py-8 text-center">
      <div className="max-w-sm">
        <div className="mx-auto mb-3 grid size-9 place-items-center rounded-full border border-ink-700 bg-ink-850">
          <Terminal className="size-4 text-ink-400" aria-hidden />
        </div>
        <p className="text-sm font-medium text-ink-100">{title}</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-400">{body}</p>
      </div>
    </div>
  );
}
