"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  FileText,
  ListChecks,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Send,
  Timer,
  TriangleAlert,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { HintDrawer } from "@/components/HintDrawer";
import { ResultsPanel, type RunStatus } from "@/components/ResultsPanel";
import { Rich } from "@/components/ui/Rich";
import { SplitPane } from "@/components/ui/SplitPane";
import { TierBadge } from "@/components/ui/TierBadge";
import { Toast, type ToastState } from "@/components/ui/Toast";
import { formatMs } from "@/lib/format";
import { useMediaQuery, useModKey } from "@/lib/hooks";
import { runCode } from "@/lib/runner";
import { clearDraft, getState, recordChallengeScore, recordSubmission, saveDraft, updateProgress, useStore } from "@/lib/store";
import type {
  Challenge,
  ConsoleEntry,
  Language,
  RunOutcome,
  TestCase,
  TestResult,
  Tier,
} from "@/lib/types";

export type WorkspaceChallenge = Omit<Challenge, "hints" | "plan"> & { hints?: Challenge["hints"]; plan?: string[] };

export interface SubmissionSummary {
  results: TestResult[];
  console: ConsoleEntry[];
  fatal?: RunOutcome["fatal"];
  totalMs: number;
  language: Language;
  code: string;
}

interface Props {
  challenge: WorkspaceChallenge;
  moduleId: string;
  tier: Tier;
  mode: "practice" | "assessment";
  lessonHref?: string;
  nextHref?: string;
  nextLabel?: string;
  initialCode?: Partial<Record<Language, string>>;
  onCodeChange?: (language: Language, code: string) => void;
  submission?: SubmissionSummary | null;
  onSubmitted?: (s: SubmissionSummary) => void;
}

type Template = "starter" | "guided" | "scratch";
type MobileTab = "problem" | "code" | "results";

function buildTemplate(ch: WorkspaceChallenge, lang: Language, kind: Template): string {
  const base = lang === "typescript" ? ch.starter.ts : ch.starter.js;
  if (kind === "starter") return base;
  if (kind === "guided") {
    if (!ch.plan?.length) return base;
    return `// Plan\n${ch.plan.map((p, i) => `//  ${i + 1}. ${p}`).join("\n")}\n\n${base}`;
  }
  const example = ch.examples[0]?.input ?? "";
  const lines = example.split("\n");
  const last = lines.pop() ?? "";
  const pre = lines.length ? lines.join("\n") + "\n" : "";
  return `${base}\n// Scratchpad: edit the call below, then Run\n${pre}console.log(${last});\n`;
}

export function ChallengeWorkspace({
  challenge,
  moduleId,
  tier,
  mode,
  lessonHref,
  nextHref,
  nextLabel,
  initialCode,
  onCodeChange,
  submission,
  onSubmitted,
}: Props) {
  const practice = mode === "practice";
  const modKey = useModKey();
  const wide = useMediaQuery("(min-width: 1024px)");
  const store = useStore();

  const [ready, setReady] = useState(false);
  const [language, setLanguage] = useState<Language>(submission?.language ?? "javascript");
  const [codes, setCodes] = useState<Record<Language, string>>({
    javascript: challenge.starter.js,
    typescript: challenge.starter.ts,
  });
  const [status, setStatus] = useState<RunStatus>(submission ? "done" : "idle");
  const [kind, setKind] = useState<"run" | "submit" | null>(submission ? "submit" : null);
  const [plan, setPlan] = useState<TestCase[]>(submission ? challenge.tests : []);
  const [results, setResults] = useState<TestResult[]>(submission?.results ?? []);
  const [logs, setLogs] = useState<ConsoleEntry[]>(submission?.console ?? []);
  const [fatal, setFatal] = useState<RunOutcome["fatal"]>(submission?.fatal);
  const [totalMs, setTotalMs] = useState(submission?.totalMs ?? 0);
  const [errorLine, setErrorLine] = useState<number | undefined>();
  const [tab, setTab] = useState<"tests" | "console">("tests");
  const [mobileTab, setMobileTab] = useState<MobileTab>("problem");
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [toast, setToast] = useState<ToastState | null>(null);
  const runToken = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const editorWrap = useRef<HTMLDivElement>(null);

  const locked = !practice && !!submission;
  const code = codes[language];
  const hiddenCount = challenge.tests.filter((t) => t.hidden).length;
  const visibleTests = useMemo(() => challenge.tests.filter((t) => !t.hidden), [challenge.tests]);
  const timeoutMs = challenge.timeoutMs ?? 2000;
  const hintsRevealed = store.progress[moduleId]?.hintsUsed ?? 0;
  const ext = language === "typescript" ? "ts" : "js";

  /* ---- load drafts once on the client ---- */
  useEffect(() => {
    const st = getState();
    const lang: Language = practice
      ? st.drafts[`${moduleId}:lang`] === "typescript"
        ? "typescript"
        : "javascript"
      : (submission?.language ?? "javascript");
    const pick = (l: Language) =>
      (practice ? st.drafts[`${moduleId}:${l}`] : undefined) ??
      initialCode?.[l] ??
      (l === "typescript" ? challenge.starter.ts : challenge.starter.js);
    setLanguage(lang);
    setCodes({ javascript: pick("javascript"), typescript: pick("typescript") });
    setReady(true);
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- autosave drafts (practice) ---- */
  useEffect(() => {
    if (!ready || !practice) return;
    const t = setTimeout(() => {
      saveDraft(`${moduleId}:javascript`, codes.javascript);
      saveDraft(`${moduleId}:typescript`, codes.typescript);
      saveDraft(`${moduleId}:lang`, language);
    }, 350);
    return () => clearTimeout(t);
  }, [codes, language, ready, practice, moduleId]);

  const notify = useCallback((message: string, action?: ToastState["action"]) => {
    setToast({ id: Date.now(), message, action });
  }, []);

  const setCode = useCallback(
    (value: string) => {
      setCodes((c) => ({ ...c, [language]: value }));
      setErrorLine(undefined);
      onCodeChange?.(language, value);
    },
    [language, onCodeChange],
  );

  const switchLanguage = (next: Language) => {
    if (next === language || locked) return;
    setLanguage(next);
    setErrorLine(undefined);
  };

  const applyTemplate = (t: Template) => {
    const prev = code;
    const next = buildTemplate(challenge, language, t);
    if (next === prev) return;
    setCode(next);
    notify(t === "starter" ? "Reset to starter" : t === "guided" ? "Guided plan template applied" : "Scratchpad template applied", {
      label: "Undo",
      run: () => setCode(prev),
    });
    if (practice && t === "starter") clearDraft(`${moduleId}:${language}`);
  };

  const jumpToLine = (line: number) => {
    const ta = editorWrap.current?.querySelector("textarea");
    if (!ta) return;
    setErrorLine(line);
    const idx = code.split("\n").slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0);
    ta.focus();
    ta.setSelectionRange(idx, idx);
    const scroller = ta.closest(".overflow-auto");
    if (scroller) scroller.scrollTop = Math.max(0, (line - 1) * 22 - 80);
  };

  const run = async (k: "run" | "submit") => {
    if (status === "running" || locked) return;
    const tests = k === "submit" ? challenge.tests : visibleTests;
    const token = ++runToken.current;
    const ac = new AbortController();
    abortRef.current = ac;
    setKind(k);
    setPlan(tests);
    setResults([]);
    setLogs([]);
    setFatal(undefined);
    setErrorLine(undefined);
    setStatus("running");
    setTab("tests");
    if (!wide) setMobileTab("results");

    const outcome = await runCode(
      { code, language, tests, timeoutMs, signal: ac.signal },
      (e) => {
        if (token !== runToken.current) return;
        if (e.type === "result") setResults((r) => [...r, e.result]);
        else if (e.type === "log") setLogs((l) => [...l, e.entry]);
      },
    );
    if (token !== runToken.current) return;

    setResults(outcome.results);
    setLogs(outcome.console);
    setFatal(outcome.fatal);
    setTotalMs(outcome.totalMs);
    setStatus("done");
    const bad = outcome.results.find((r) => r.error?.line && !r.hidden);
    setErrorLine(outcome.fatal?.line ?? bad?.error?.line);

    const passedCount = outcome.results.filter((r) => r.status === "pass").length;
    const allPass = passedCount === tests.length && !outcome.fatal;
    if (practice) {
      recordSubmission({
        moduleId,
        language,
        kind: k,
        passed: allPass,
        passedCount,
        totalCount: tests.length,
        durationMs: Math.round(outcome.totalMs),
        code,
      });
      if (k === "submit") {
        recordChallengeScore(moduleId, passedCount, tests.length, allPass);
        if (allPass) notify("Challenge passed. Progress saved.");
      }
    } else if (k === "submit") {
      onSubmitted?.({ results: outcome.results, console: outcome.console, fatal: outcome.fatal, totalMs: outcome.totalMs, language, code });
    }
  };

  // Window-level shortcuts so Run/Submit work even when focus is outside the editor.
  // The editor handles its own key and calls preventDefault, so we skip those events.
  const runRef = useRef(run);
  runRef.current = run;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        void runRef.current(e.shiftKey ? "submit" : "run");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ---- derived banner ---- */
  const passedCount = results.filter((r) => r.status === "pass").length;
  const allPass = status === "done" && kind === "submit" && plan.length > 0 && passedCount === plan.length && !fatal;
  const firstMiss = results.find((r) => r.status !== "pass" && r.status !== "skipped");
  const banner =
    status === "done" && kind === "submit" ? (
      allPass ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
          className="relative mb-3 overflow-hidden rounded-xl border border-emerald-400/30 bg-emerald-400/[0.07] p-3.5"
        >
          <motion.span
            aria-hidden
            initial={{ scale: 0.2, opacity: 0.5 }}
            animate={{ scale: 3.2, opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="absolute top-5 left-6 size-10 rounded-full bg-emerald-400/30"
          />
          <div className="relative flex flex-wrap items-center gap-3">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 18, delay: 0.1 }}>
              <CheckCircle2 className="size-6 text-emerald-400" aria-hidden />
            </motion.span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-emerald-100">{practice ? "Challenge passed" : "Answer locked in"}</p>
              <p className="tnum text-xs text-emerald-200/80">
                {passedCount}/{plan.length} tests incl. {hiddenCount} hidden · {formatMs(totalMs)}
              </p>
            </div>
            {practice && nextHref && (
              <Link
                href={nextHref}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400 px-3 py-1.5 text-[13px] font-semibold text-ink-950 transition hover:bg-emerald-300 active:scale-[0.98]"
              >
                {nextLabel ?? "Next"} <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            )}
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: [0, -4, 4, -2, 0] }}
          transition={{ duration: 0.4 }}
          className="mb-3 rounded-xl border border-rose-400/25 bg-rose-400/[0.05] p-3.5"
        >
          <p className="flex items-center gap-2 text-sm font-semibold text-rose-100">
            <TriangleAlert className="size-4" aria-hidden />
            <span className="tnum">
              {passedCount}/{plan.length}
            </span>{" "}
            tests passing
            {locked || !practice ? " · answer locked" : ""}
          </p>
          {firstMiss && !fatal && (
            <p className="mt-1 text-[13px] text-rose-200/80">
              First miss: <span className="font-medium text-rose-100">{firstMiss.name}</span>
            </p>
          )}
        </motion.div>
      )
    ) : null;

  /* ---- panes ---- */
  const problem = (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl space-y-5 px-5 py-5">
        <header>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <TierBadge tier={tier} />
            <span className="rounded-full border border-ink-600 px-2 py-0.5 text-[11px] text-ink-300">
              {practice ? "Challenge" : "Skill test"}
            </span>
            <span className="tnum text-[11px] text-ink-400">{challenge.tests.length} tests · {hiddenCount} hidden</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-ink-50">{challenge.title}</h1>
        </header>

        <div className="space-y-3 text-[14px] leading-relaxed text-ink-200">
          {challenge.prompt.map((p, i) => (
            <p key={i}>
              <Rich text={p} />
            </p>
          ))}
        </div>

        <Section title="Constraints">
          <ul className="space-y-1.5 text-[13.5px] text-ink-200">
            {challenge.constraints.map((c, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-2 size-1 shrink-0 rounded-full bg-ink-500" aria-hidden />
                <span>
                  <Rich text={c} />
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Examples">
          <div className="space-y-2.5">
            {challenge.examples.map((ex, i) => (
              <div key={i} className="overflow-hidden rounded-lg border border-ink-700 bg-ink-950 font-mono text-[12.5px]">
                <div className="flex gap-3 border-b border-ink-800 px-3 py-2">
                  <span className="w-12 shrink-0 text-ink-500">input</span>
                  <code className="min-w-0 whitespace-pre-wrap break-all text-ink-100">{ex.input}</code>
                </div>
                <div className="flex gap-3 px-3 py-2">
                  <span className="w-12 shrink-0 text-ink-500">output</span>
                  <code className="min-w-0 break-all text-emerald-300">{ex.output}</code>
                </div>
                {ex.note && <div className="border-t border-ink-800 px-3 py-1.5 font-sans text-xs text-ink-400">{ex.note}</div>}
              </div>
            ))}
          </div>
        </Section>

        <Section title="Edge-case notes">
          <ul className="space-y-1.5 rounded-lg border border-amber-300/15 bg-amber-300/[0.04] p-3 text-[13.5px] text-amber-50/90">
            {challenge.edgeNotes.map((n, i) => (
              <li key={i} className="flex gap-2">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-amber-300" aria-hidden />
                <span>
                  <Rich text={n} />
                </span>
              </li>
            ))}
          </ul>
        </Section>

        {practice && challenge.hints ? (
          <HintDrawer hints={challenge.hints} revealed={hintsRevealed} onReveal={(n) => updateProgress(moduleId, { hintsUsed: n })} />
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl border border-ink-700 bg-ink-850 p-3 text-[13px] text-ink-300">
            <Lock className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden />
            Hints are disabled during the skill test so the result reflects what you can do unaided.
          </div>
        )}

        {practice && lessonHref && (
          <Link href={lessonHref} className="inline-flex items-center gap-2 text-[13px] text-ink-300 hover:text-accent">
            <BookOpen className="size-4" aria-hidden /> Re-read the lesson
          </Link>
        )}
      </div>
    </div>
  );

  const editorPane = (
    <div className="flex h-full min-h-0 flex-col" ref={editorWrap}>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-ink-700 bg-ink-850 px-2.5 py-1.5">
        <span className="flex items-center gap-1.5 rounded-md bg-ink-800 px-2 py-1 font-mono text-xs text-ink-200">
          <Code2 className="size-3.5 text-ink-400" aria-hidden />
          solution.{ext}
        </span>
        <div role="radiogroup" aria-label="Language" className="flex rounded-md border border-ink-700 bg-ink-900 p-0.5">
          {(["javascript", "typescript"] as const).map((l) => (
            <button
              key={l}
              role="radio"
              aria-checked={language === l}
              disabled={locked}
              onClick={() => switchLanguage(l)}
              className={`relative rounded px-2 py-0.5 text-xs font-medium transition-colors ${language === l ? "text-ink-50" : "text-ink-400 hover:text-ink-200"}`}
            >
              {language === l && (
                <motion.span layoutId={`lang-pill-${mode}`} className="absolute inset-0 rounded bg-ink-700" transition={{ type: "spring", stiffness: 500, damping: 36 }} />
              )}
              <span className="relative">{l === "javascript" ? "JS" : "TS"}</span>
            </button>
          ))}
        </div>
        <label className="relative inline-flex items-center">
          <Wand2 className="pointer-events-none absolute left-2 size-3.5 text-ink-400" aria-hidden />
          <select
            aria-label="Apply a code template"
            disabled={locked}
            value=""
            onChange={(e) => applyTemplate(e.target.value as Template)}
            className="h-7 cursor-pointer appearance-none rounded-md border border-ink-700 bg-ink-900 pr-2 pl-7 text-xs text-ink-200 hover:border-ink-500 disabled:opacity-50"
          >
            <option value="" disabled>
              Templates
            </option>
            <option value="starter">Starter (blank signature)</option>
            <option value="guided">Guided plan</option>
            <option value="scratch">Scratchpad with example call</option>
          </select>
        </label>
        <button
          onClick={() => applyTemplate("starter")}
          disabled={locked}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-ink-700 px-2 text-xs text-ink-200 transition hover:border-ink-500 hover:bg-ink-800 active:scale-[0.97] disabled:opacity-50"
          title="Reset to starter code"
        >
          <RotateCcw className="size-3.5" aria-hidden /> Reset
        </button>

        <div className="ml-auto flex items-center gap-2">
          {locked ? (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-ink-600 px-2 py-1 text-xs text-ink-300">
              <Lock className="size-3.5" aria-hidden /> Submitted
            </span>
          ) : (
            <>
              <button
                onClick={() => run("run")}
                disabled={status === "running"}
                className="inline-flex h-8 items-center gap-2 rounded-md border border-ink-600 bg-ink-800 px-3 text-[13px] font-medium text-ink-50 transition hover:bg-ink-700 active:scale-[0.97] disabled:opacity-60"
              >
                {status === "running" && kind === "run" ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Play className="size-3.5 fill-current" aria-hidden />}
                Run
                <span className="hidden gap-0.5 xl:inline-flex">
                  <kbd className="kbd">{modKey}</kbd>
                  <kbd className="kbd">↵</kbd>
                </span>
              </button>
              <button
                onClick={() => run("submit")}
                disabled={status === "running"}
                className="inline-flex h-8 items-center gap-2 rounded-md bg-accent px-3 text-[13px] font-semibold text-ink-950 transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60"
              >
                {status === "running" && kind === "submit" ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Send className="size-3.5" aria-hidden />}
                {practice ? "Submit" : "Lock answer"}
                <span className="hidden gap-0.5 xl:inline-flex">
                  <kbd className="kbd !border-ink-950/30 !bg-ink-950/10 !text-ink-950/80">{modKey}</kbd>
                  <kbd className="kbd !border-ink-950/30 !bg-ink-950/10 !text-ink-950/80">⇧↵</kbd>
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {ready ? (
          <CodeEditor
            key={`${language}`}
            value={code}
            onChange={setCode}
            language={language}
            onRun={() => run("run")}
            onSubmit={() => run("submit")}
            readOnly={locked}
            errorLine={errorLine}
            ariaLabel={`Solution code (${language})`}
            className="h-full"
            onCursor={(line, col) => setCursor({ line, col })}
          />
        ) : (
          <div className="grid h-full place-items-center bg-ink-900 text-sm text-ink-400">
            <Loader2 className="size-4 animate-spin" aria-label="Loading editor" />
          </div>
        )}
      </div>

      <div className="tnum flex shrink-0 items-center gap-3 border-t border-ink-700 bg-ink-850 px-3 py-1 text-[11px] text-ink-400">
        <span>
          Ln {cursor.line}, Col {cursor.col}
        </span>
        <span className="hidden sm:inline">{language === "typescript" ? "TypeScript (types stripped at run time)" : "JavaScript"}</span>
        <span className="ml-auto flex items-center gap-1">
          <Timer className="size-3" aria-hidden /> {timeoutMs} ms limit
        </span>
        <span className="hidden md:inline">
          <kbd className="kbd">Esc</kbd> <kbd className="kbd">Tab</kbd> leaves editor
        </span>
      </div>
    </div>
  );

  const resultsPane = (
    <ResultsPanel
      tab={tab}
      onTab={setTab}
      plan={plan}
      results={results}
      consoleEntries={logs}
      status={status}
      kind={kind}
      fatal={fatal}
      totalMs={totalMs}
      hiddenCount={hiddenCount}
      banner={banner}
      modKey={modKey}
      canSubmit={!locked}
      onSubmit={() => run("submit")}
      onJumpToLine={jumpToLine}
    />
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      {wide ? (
        <SplitPane
          direction="horizontal"
          label="Resize problem and editor panes"
          initial={0.4}
          min={0.25}
          max={0.65}
          className="h-full"
          first={problem}
          second={
            <SplitPane
              direction="vertical"
              label="Resize editor and results panes"
              initial={0.58}
              min={0.25}
              max={0.8}
              className="h-full"
              first={editorPane}
              second={resultsPane}
            />
          }
        />
      ) : (
        <>
          <div role="tablist" aria-label="Workspace panes" className="grid shrink-0 grid-cols-3 border-b border-ink-700 bg-ink-850">
            {(
              [
                ["problem", "Problem", FileText],
                ["code", "Code", Code2],
                ["results", "Results", ListChecks],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                role="tab"
                aria-selected={mobileTab === id}
                onClick={() => setMobileTab(id)}
                className={`relative flex items-center justify-center gap-1.5 py-2.5 text-[13px] font-medium ${mobileTab === id ? "text-ink-50" : "text-ink-400"}`}
              >
                <Icon className="size-4" aria-hidden />
                {label}
                {id === "results" && status === "done" && (
                  <span className={`size-1.5 rounded-full ${passedCount === plan.length && !fatal ? "bg-emerald-400" : "bg-rose-400"}`} />
                )}
                {mobileTab === id && <motion.span layoutId="mobile-tab" className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-accent" />}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1">{mobileTab === "problem" ? problem : mobileTab === "code" ? editorPane : resultsPane}</div>
        </>
      )}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-ink-400 uppercase">{title}</h2>
      {children}
    </section>
  );
}
