import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, FileText, Link2, Play, RotateCcw, Send, Square, Timer, Check } from "lucide-react";
import type { Lang, RunMode, RunPhase, RunResult } from "@/types";
import { LANG_META } from "@/types";
import { CHALLENGES, CHALLENGE_BY_ID } from "@/curriculum/challenges";
import { moduleFor } from "@/curriculum/modules";
import { makeStarter } from "@/curriculum/helpers";
import { getRunner } from "@/runner";
import { evaluate, type Evaluation } from "@/lib/scoring";
import { attemptKey, useStore } from "@/lib/store";
import { api, encodeShare } from "@/lib/api";
import { downloadText } from "@/lib/download";
import { fmtClock, useMedia, useNow } from "@/lib/hooks";
import { href } from "@/lib/router";
import { CodeEditor, type EditorHandle } from "@/editor/CodeEditor";
import { SplitPane } from "@/components/SplitPane";
import { HintDrawer } from "@/components/HintDrawer";
import { OutputPanel } from "@/components/OutputPanel";
import { Inline, LangSwitch, TierPill, btn, useToast } from "@/components/ui";
import { motion } from "framer-motion";

export interface AssessmentBinding {
  ids: string[];
  hints: Record<string, number>;
  scores: Record<string, { score: number; passed: boolean }>;
  onHint: (id: string, level: number) => void;
  onSelect: (id: string) => void;
  onSubmitted: (id: string, ev: Evaluation) => void;
}

interface Props {
  challengeId: string;
  lang: Lang;
  onChallenge?: (id: string) => void;
  onLang?: (l: Lang) => void;
  assessment?: AssessmentBinding;
}

interface RunView {
  key: string;
  result: RunResult;
  mode: RunMode;
  ev: Evaluation;
}

type MobileTab = "problem" | "code" | "output";

export function Playground({ challengeId, lang, onChallenge, onLang, assessment }: Props) {
  const store = useStore();
  const toast = useToast();
  const challenge = CHALLENGE_BY_ID[challengeId] ?? CHALLENGES[0];
  const key = attemptKey(challenge.id, lang);
  const wide = useMedia("(min-width: 1024px)");
  const editor = useRef<EditorHandle>(null);

  const initial = (k: string) => store.p.drafts[k] ?? makeStarter(challenge, lang);
  const [buf, setBuf] = useState({ key, code: initial(key) });
  if (buf.key !== key) setBuf({ key, code: initial(key) });
  const code = buf.key === key ? buf.code : initial(key);

  const [run, setRun] = useState<RunView | null>(null);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<RunPhase>("idle");
  const [detail, setDetail] = useState<string | undefined>();
  const [mobileTab, setMobileTab] = useState<MobileTab>("code");
  const [confirmReset, setConfirmReset] = useState(false);
  const runId = useRef(0);
  const startedAt = useRef({ id: challenge.id, t: Date.now() });
  if (startedAt.current.id !== challenge.id) startedAt.current = { id: challenge.id, t: Date.now() };
  const now = useNow(1000, !assessment);

  // persist drafts (debounced)
  useEffect(() => {
    if (buf.key !== key) return;
    const t = setTimeout(() => store.setDraft(buf.key, buf.code), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buf]);

  useEffect(() => {
    store.setLastLang(lang);
    setRunning(false);
    setPhase("idle");
    const r = getRunner(lang);
    return () => {
      runId.current++;
      r.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const hintLevel = assessment ? assessment.hints[challenge.id] ?? 0 : store.p.hints[challenge.id] ?? 0;
  const attempt = store.p.attempts[key];
  const view = run && run.key === key ? run : null;

  async function execute(mode: RunMode) {
    if (running) return;
    const id = ++runId.current;
    setRunning(true);
    setPhase("loading-runtime");
    setDetail(undefined);
    store.noteRun(key);
    if (!wide) setMobileTab("output");
    const res = await getRunner(lang).run({ lang, code, challenge, mode, config: store.config }, (ph, d) => {
      if (id === runId.current) {
        setPhase(ph);
        setDetail(d);
      }
    });
    if (id !== runId.current) return;
    const ev = evaluate(res, challenge, lang, hintLevel);
    setRun({ key, result: res, mode, ev });
    setRunning(false);
    setPhase("idle");
    if (mode === "submit" && ev.executed) {
      store.submit({ id: crypto.randomUUID(), challengeId: challenge.id, lang, at: Date.now(), passed: ev.passed, passCount: ev.passCount, total: ev.total, ms: Math.round(ev.maxMs), score: ev.score });
      assessment?.onSubmitted(challenge.id, ev);
      toast(ev.passed ? `Accepted — score ${ev.score}/100. ${ev.hiddenTotal} hidden edge cases cleared.` : `${ev.passCount}/${ev.total} tests passed. ${ev.typeErrors ? "Fix the type errors too. " : ""}Check the failing cases below.`, ev.passed ? "ok" : "warn");
    } else if (mode === "submit") {
      toast("Nothing was executed — see the Problems tab.", "warn");
    }
  }

  function stop() {
    getRunner(lang).cancel();
  }

  function reset() {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    store.clearDraft(key);
    setBuf({ key, code: makeStarter(challenge, lang) });
    setRun(null);
    toast("Reset to the starter template.");
  }

  async function share() {
    const payload = { challengeId: challenge.id, lang, code, score: attempt?.best };
    let url: string;
    let msg: string;
    try {
      const r = await api<{ id: string }>(store.p.settings.apiBase, "/api/share", { method: "POST", body: JSON.stringify(payload) });
      url = `${location.origin}${location.pathname}#/share/${r.id}`;
      msg = "Public solution link copied (stored in D1).";
    } catch {
      url = `${location.origin}${location.pathname}#/share/${encodeShare(payload)}`;
      msg = "Backend offline — copied a self-contained link that carries your code.";
    }
    try {
      await navigator.clipboard.writeText(url);
      toast(msg);
    } catch {
      window.prompt("Copy your share link:", url);
    }
  }

  const markers = useMemo(() => (view?.result.diagnostics ?? []).filter((d) => d.line).map((d) => ({ line: d.line!, severity: d.severity })), [view]);
  const jump = (line: number) => {
    if (!wide) setMobileTab("code");
    setTimeout(() => editor.current?.jumpToLine(line), 30);
  };

  const idx = CHALLENGES.findIndex((c) => c.id === challenge.id);
  const mod = moduleFor(lang, challenge.tier);
  const solved = attempt?.passed;

  /* ------------------------------ panes ------------------------------ */
  const problem = (
    <div className="h-full overflow-auto bg-ink-900 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <TierPill tier={challenge.tier} />
        <span className="rounded-full border border-ink-600 px-2 py-0.5 text-[11px] text-ink-200">{challenge.topic}</span>
        <span className="font-mono text-[11px] tabular-nums text-ink-300">~{challenge.minutes} min</span>
        {solved && <span className="flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300"><Check className="size-3" />Solved in {LANG_META[lang].short} · best {attempt.best}</span>}
      </div>
      <h2 className="mt-3 text-xl font-bold tracking-tight text-ink-50">{challenge.title}</h2>
      <div className="mt-3 space-y-2.5 text-[14px] leading-relaxed text-ink-100">
        {challenge.statement.map((s, i) => <p key={i}><Inline text={s} /></p>)}
      </div>

      <h3 className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-300">Signature · {LANG_META[lang].label}</h3>
      <pre className="mt-1.5 overflow-auto rounded-lg border border-ink-700 bg-ink-950 p-2.5 font-mono text-[12px] text-ink-100">{makeStarter(challenge, lang).split("\n").find((l) => /^(function|def|fn) /.test(l))?.replace(/\s*\{$/, "")}</pre>

      <h3 className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-300">Examples</h3>
      <div className="mt-1.5 space-y-2">
        {challenge.examples.map((e, i) => (
          <div key={i} className="rounded-lg border border-ink-700 bg-ink-950 p-2.5 font-mono text-[12px]">
            <div className="flex gap-2"><span className="w-12 shrink-0 text-ink-400">input</span><span className="break-all text-ink-100">{e.input}</span></div>
            <div className="flex gap-2"><span className="w-12 shrink-0 text-ink-400">output</span><span className="break-all text-emerald-300">{e.output}</span></div>
            {e.note && <div className="mt-1 font-sans text-[12px] text-ink-300">{e.note}</div>}
          </div>
        ))}
      </div>

      <h3 className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-300">Constraints</h3>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] text-ink-100">{challenge.constraints.map((c, i) => <li key={i}><Inline text={c} /></li>)}</ul>

      <h3 className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300/90">Edge-case notes</h3>
      <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] text-ink-100 marker:text-amber-300">{challenge.edgeNotes.map((c, i) => <li key={i}><Inline text={c} /></li>)}</ul>

      <h3 className="mt-5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-300">{LANG_META[lang].label} idiom</h3>
      <p className="mt-1.5 rounded-lg border border-ink-700 bg-ink-850 p-2.5 text-[13px] leading-relaxed text-ink-100" style={{ borderLeft: `3px solid ${LANG_META[lang].color}` }}><Inline text={challenge.idioms[lang]} /></p>

      {hintLevel >= 2 && (
        <p className="mt-3 font-mono text-[12px] text-ink-300">Target complexity · time <span className="text-amber-200">{challenge.bigO.time}</span> · space <span className="text-amber-200">{challenge.bigO.space}</span></p>
      )}

      <div className="mt-5">
        <HintDrawer challenge={challenge} lang={lang} level={hintLevel} onReveal={(l) => (assessment ? assessment.onHint(challenge.id, l) : store.setHint(challenge.id, l))} penaltyNote="Each revealed hint costs 3 points on a submission." />
      </div>

      <a href={href(`/lesson/${mod.id}`)} className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-indigo-300 hover:text-indigo-200">
        Study the {LANG_META[lang].short} {mod.tier} lesson first <ChevronRight className="size-3.5" />
      </a>
    </div>
  );

  const editorPane = (
    <CodeEditor ref={editor} value={code} onChange={(v) => setBuf({ key, code: v })} lang={lang} onRun={() => void execute("run")} onSubmit={() => void execute("submit")} markers={markers} ariaLabel={`${LANG_META[lang].label} solution editor for ${challenge.title}`} />
  );

  const output = <OutputPanel result={view?.result ?? null} running={running} phase={phase} detail={detail} lang={lang} mode={view?.mode ?? null} evaluation={view?.ev ?? null} onJump={jump} />;

  const elapsed = now - startedAt.current.t;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-ink-700 bg-ink-900 px-3 py-2">
        {assessment ? (
          <div className="flex items-center gap-1" role="tablist" aria-label="Assessment problems">
            {assessment.ids.map((id, i) => {
              const r = assessment.scores[id];
              return (
                <button key={id} role="tab" aria-selected={id === challenge.id} onClick={() => assessment.onSelect(id)} title={CHALLENGE_BY_ID[id].title} className={"grid size-7 place-items-center rounded-md border font-mono text-xs font-bold tabular-nums transition-colors " + (id === challenge.id ? "border-indigo-400 bg-indigo-400/15 text-indigo-100" : r?.passed ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : r ? "border-amber-400/40 bg-amber-400/10 text-amber-200" : "border-ink-600 text-ink-300 hover:border-ink-400")}>
                  {i + 1}
                </button>
              );
            })}
            <span className="ml-2 hidden max-w-48 truncate text-[13px] font-semibold text-ink-50 md:inline">{challenge.title}</span>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-1">
            <button className={btn.base + " " + btn.quiet + " !px-1.5"} aria-label="Previous challenge" disabled={idx <= 0} onClick={() => onChallenge?.(CHALLENGES[idx - 1].id)}><ChevronLeft className="size-4" /></button>
            <label className="sr-only" htmlFor="challenge-select">Challenge</label>
            <select id="challenge-select" value={challenge.id} onChange={(e) => onChallenge?.(e.target.value)} className="max-w-[46vw] truncate rounded-lg border border-ink-600 bg-ink-800 py-1.5 pl-2.5 pr-7 text-[13px] font-medium text-ink-50 sm:max-w-64">
              {(["basic", "intermediate", "advanced"] as const).map((t) => (
                <optgroup key={t} label={t[0].toUpperCase() + t.slice(1)}>
                  {CHALLENGES.filter((c) => c.tier === t).map((c) => (
                    <option key={c.id} value={c.id}>{store.p.attempts[attemptKey(c.id, lang)]?.passed ? "✓ " : ""}{c.title}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <button className={btn.base + " " + btn.quiet + " !px-1.5"} aria-label="Next challenge" disabled={idx >= CHALLENGES.length - 1} onClick={() => onChallenge?.(CHALLENGES[idx + 1].id)}><ChevronRight className="size-4" /></button>
          </div>
        )}
        <LangSwitch value={lang} onChange={(l) => onLang?.(l)} disabled={!!assessment} />
        <span className="hidden font-mono text-[11px] text-ink-400 xl:inline">{getRunner(lang).engine}</span>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {!assessment && <span className="mr-1 hidden items-center gap-1 font-mono text-xs tabular-nums text-ink-300 sm:flex" title="Time on this problem"><Timer className="size-3.5" />{fmtClock(elapsed)}</span>}
          <button onClick={reset} className={btn.base + " " + (confirmReset ? "bg-rose-400 text-rose-950" : btn.quiet)} title="Reset to starter template"><RotateCcw className="size-3.5" /><span className="hidden sm:inline">{confirmReset ? "Confirm reset" : "Reset"}</span></button>
          <button onClick={() => { downloadText(`${challenge.id}.${LANG_META[lang].ext}`, code); toast(`Saved ${challenge.id}.${LANG_META[lang].ext}`); }} className={btn.base + " " + btn.quiet} title="Download your code"><Download className="size-3.5" /></button>
          {!assessment && <button onClick={() => void share()} className={btn.base + " " + btn.quiet} title="Copy a shareable solution link"><Link2 className="size-3.5" /><span className="hidden md:inline">Share</span></button>}
          {running ? (
            <button onClick={stop} className={btn.base + " " + btn.ghost}><Square className="size-3.5 fill-current" />Stop</button>
          ) : (
            <button onClick={() => void execute("run")} className={btn.base + " " + btn.ghost} title="Run visible tests (Ctrl/⌘+Enter)"><Play className="size-3.5 fill-current" />Run</button>
          )}
          <button onClick={() => void execute("submit")} disabled={running} className={btn.base + " " + btn.success} title="Submit against all tests (Ctrl/⌘+Shift+Enter)"><Send className="size-3.5" />Submit</button>
        </div>
      </div>

      {/* workspace */}
      <div className="min-h-0 flex-1">
        {wide ? (
          <SplitPane direction="horizontal" storageKey="play-main" initial={0.4} min={0.25} max={0.65} label="Resize problem and workspace panes" first={problem} second={<SplitPane direction="vertical" storageKey="play-right" initial={0.58} min={0.25} max={0.8} label="Resize editor and output panes" first={editorPane} second={output} />} />
        ) : (
          <div className="flex h-full min-h-0 flex-col">
            <div role="tablist" aria-label="Workspace panes" className="grid shrink-0 grid-cols-3 border-b border-ink-700 bg-ink-900">
              {([["problem", "Problem", FileText], ["code", "Code", Play], ["output", "Output", Check]] as const).map(([id, label, Icon]) => (
                <button key={id} role="tab" aria-selected={mobileTab === id} onClick={() => setMobileTab(id)} className={"relative flex items-center justify-center gap-1.5 py-2.5 text-[13px] font-semibold " + (mobileTab === id ? "text-ink-50" : "text-ink-300")}>
                  <Icon className="size-3.5" />{label}
                  {id === "output" && view && <span className={"size-1.5 rounded-full " + (view.ev.passed ? "bg-emerald-400" : "bg-rose-400")} />}
                  {mobileTab === id && <motion.span layoutId="mobile-tab" className="absolute inset-x-3 bottom-0 h-0.5 rounded bg-indigo-400" />}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1">{mobileTab === "problem" ? problem : mobileTab === "code" ? editorPane : output}</div>
          </div>
        )}
      </div>
    </div>
  );
}
