"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookOpen, Check, CircleDot, Clock, Code2, Flag, Gauge, Loader2, RotateCcw, ShieldCheck, Target, Zap } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChallengeWorkspace, type SubmissionSummary } from "@/components/ChallengeWorkspace";
import { TierBadge } from "@/components/ui/TierBadge";
import { ASSESSMENT_MINUTES, assessmentItems, getModule } from "@/lib/curriculum";
import { formatClock, formatMs, timeAgo } from "@/lib/format";
import { useNow } from "@/lib/hooks";
import { runCode } from "@/lib/runner";
import { getState, recordAssessment, useStore } from "@/lib/store";
import { scoreItem, summarize, toRecord, type AssessmentSummary, type ItemScore } from "@/lib/scoring";
import type { AssessmentRecord, Language } from "@/lib/types";

const LIMIT_S = ASSESSMENT_MINUTES * 60;
const spring = { type: "spring", stiffness: 240, damping: 28 } as const;

type Stage = "intro" | "running" | "scoring" | "results";
interface Report {
  scores: ItemScore[];
  summary: AssessmentSummary;
  durationMs: number;
}

const band = (v: number) => (v >= 80 ? "emerald" : v >= 50 ? "amber" : "rose");
const BAR: Record<string, string> = { emerald: "bg-emerald-400", amber: "bg-amber-300", rose: "bg-rose-400" };
const TXT: Record<string, string> = { emerald: "text-emerald-300", amber: "text-amber-200", rose: "text-rose-300" };

export function AssessmentView() {
  const store = useStore();
  const [stage, setStage] = useState<Stage>("intro");
  const [startedAt, setStartedAt] = useState(0);
  const [active, setActive] = useState(0);
  const [codes, setCodes] = useState<Record<string, Partial<Record<Language, string>>>>({});
  const [langs, setLangs] = useState<Record<string, Language>>({});
  const [subs, setSubs] = useState<Record<string, SubmissionSummary>>({});
  const [confirm, setConfirm] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const finishing = useRef(false);
  const now = useNow(stage === "running", 500);

  const remaining = Math.max(0, LIMIT_S - (now - startedAt) / 1000);
  const submittedCount = Object.keys(subs).length;

  const start = () => {
    finishing.current = false;
    setCodes({});
    setLangs({});
    setSubs({});
    setActive(0);
    setReport(null);
    setStartedAt(Date.now());
    setStage("running");
  };

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    setConfirm(false);
    setStage("scoring");
    const elapsed = Math.min(LIMIT_S * 1000, Date.now() - startedAt);

    const scores: ItemScore[] = [];
    for (const item of assessmentItems) {
      let sub: SubmissionSummary | undefined = subs[item.id];
      if (!sub) {
        const lang = langs[item.id] ?? "javascript";
        const code = codes[item.id]?.[lang];
        const starter = lang === "typescript" ? item.challenge.starter.ts : item.challenge.starter.js;
        if (code && code !== starter) {
          const out = await runCode({ code, language: lang, tests: item.challenge.tests, timeoutMs: item.challenge.timeoutMs ?? 2000 });
          sub = { results: out.results, console: out.console, fatal: out.fatal, totalMs: out.totalMs, language: lang, code };
        }
      }
      scores.push(scoreItem(item, sub?.results ?? null, sub?.totalMs ?? 0, !!sub));
    }
    const summary = summarize(scores, getState().progress);
    recordAssessment(toRecord(summary, elapsed));
    setReport({ scores, summary, durationMs: elapsed });
    setStage("results");
  }, [codes, langs, startedAt, subs]);

  useEffect(() => {
    if (stage === "running" && remaining <= 0) void finish();
  }, [stage, remaining, finish]);

  useEffect(() => {
    if (stage !== "running") return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [stage]);

  /* ---------------- intro ---------------- */
  if (stage === "intro") return <Intro onStart={start} last={store.assessments[0]} history={store.assessments} />;

  /* ---------------- scoring ---------------- */
  if (stage === "scoring" || !report && stage === "results") {
    return (
      <div className="grid h-full place-items-center">
        <div className="text-center" role="status">
          <Loader2 className="mx-auto size-6 animate-spin text-accent" aria-hidden />
          <p className="mt-3 text-sm font-medium text-ink-100">Scoring your answers…</p>
          <p className="mt-1 text-[13px] text-ink-400">Running any unsubmitted work against every hidden test.</p>
        </div>
      </div>
    );
  }

  if (stage === "results" && report) return <Results report={report} onRetake={start} />;

  /* ---------------- running ---------------- */
  const item = assessmentItems[active];
  const low = remaining < 300;
  const critical = remaining < 60;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-ink-700 bg-ink-900 px-3 py-2 sm:px-4">
        <div role="tablist" aria-label="Skill test challenges" className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {assessmentItems.map((it, i) => {
            const done = !!subs[it.id];
            return (
              <button
                key={it.id}
                role="tab"
                aria-selected={active === i}
                onClick={() => setActive(i)}
                className={`relative flex h-8 shrink-0 items-center gap-2 rounded-md border px-2.5 text-[13px] font-medium transition-colors ${
                  active === i ? "border-ink-500 text-ink-50" : "border-ink-700 text-ink-300 hover:border-ink-500 hover:text-ink-100"
                }`}
              >
                {active === i && <motion.span layoutId="as-tab" className="absolute inset-0 rounded-md bg-ink-800" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
                <span className="relative tnum flex items-center gap-2">
                  {done ? <Check className="size-3.5 text-emerald-400" aria-label="Submitted" /> : <CircleDot className="size-3.5 text-ink-500" aria-hidden />}
                  {i + 1}
                  <span className="hidden text-ink-400 lg:inline">{it.tier.slice(0, 1).toUpperCase() + it.tier.slice(1, 5)}</span>
                  <span className="hidden xl:inline">{it.challenge.title}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div
          role="timer"
          aria-label={`Time remaining ${formatClock(remaining)}`}
          className={`tnum flex h-8 items-center gap-2 rounded-md border px-3 font-mono text-sm font-medium ${
            critical ? "border-rose-400/40 bg-rose-400/10 text-rose-200" : low ? "border-amber-300/40 bg-amber-300/10 text-amber-100" : "border-ink-700 text-ink-100"
          }`}
        >
          <Clock className="size-3.5" aria-hidden />
          {formatClock(remaining)}
        </div>
        <button
          onClick={() => setConfirm(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-[13px] font-semibold text-ink-950 transition hover:brightness-110 active:scale-[0.97]"
        >
          <Flag className="size-3.5" aria-hidden /> Finish
          <span className="tnum text-ink-950/70">
            {submittedCount}/{assessmentItems.length}
          </span>
        </button>
      </div>
      <div className="min-h-0 flex-1">
        <ChallengeWorkspace
          key={item.id}
          challenge={item.challenge}
          moduleId={`assessment:${item.id}`}
          tier={item.tier}
          mode="assessment"
          initialCode={codes[item.id]}
          onCodeChange={(l, c) => {
            setCodes((s) => ({ ...s, [item.id]: { ...s[item.id], [l]: c } }));
            setLangs((s) => ({ ...s, [item.id]: l }));
          }}
          submission={subs[item.id] ?? null}
          onSubmitted={(s) => {
            setSubs((x) => ({ ...x, [item.id]: s }));
            setLangs((x) => ({ ...x, [item.id]: s.language }));
          }}
        />
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-ink-950/70 p-4 backdrop-blur-sm"
            onKeyDown={(e) => e.key === "Escape" && setConfirm(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="finish-title"
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.97, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="w-full max-w-sm rounded-2xl border border-ink-600 bg-ink-850 p-5 shadow-2xl"
            >
              <h2 id="finish-title" className="text-base font-semibold text-ink-50">
                Finish the skill test?
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-300">
                <span className="tnum font-medium text-ink-100">
                  {submittedCount} of {assessmentItems.length}
                </span>{" "}
                answers are locked in. Any code you wrote but didn&apos;t submit is scored as it stands; untouched challenges score zero.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button autoFocus onClick={() => setConfirm(false)} className="h-9 rounded-md border border-ink-600 px-3.5 text-sm text-ink-100 hover:bg-ink-800">
                  Keep working
                </button>
                <button onClick={() => void finish()} className="h-9 rounded-md bg-accent px-4 text-sm font-semibold text-ink-950 hover:brightness-110">
                  Finish and score
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ================= Intro ================= */

function Intro({ onStart, last, history }: { onStart: () => void; last?: AssessmentRecord; history: AssessmentRecord[] }) {
  return (
    <div className="dot-grid min-h-full">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="rounded-2xl border border-ink-700 bg-ink-900 p-6">
          <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-ink-400 uppercase">
            <Gauge className="size-3.5" aria-hidden /> Placement &amp; skill test
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink-50">Find out exactly where to start</h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink-300">
            Six real coding challenges across Basic, Intermediate and Advanced, against a <span className="tnum text-ink-100">{ASSESSMENT_MINUTES}-minute</span> clock. When time is up you get a per-topic breakdown and the one lesson that will help most.
          </p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Target, t: "Correctness", d: "Do the visible examples pass?" },
              { icon: ShieldCheck, t: "Edge cases", d: "Hidden tests: empty input, duplicates, extremes." },
              { icon: Zap, t: "Speed", d: "Large inputs against a time budget." },
            ].map((x) => (
              <li key={x.t} className="rounded-xl border border-ink-700 bg-ink-850 p-3">
                <x.icon className="size-4 text-accent" aria-hidden />
                <p className="mt-2 text-[13px] font-semibold text-ink-100">{x.t}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-400">{x.d}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 space-y-1.5 text-[13px] text-ink-300">
            <p>• Hints are off. Submit a challenge to lock it in, or leave it and your latest code is scored at the end.</p>
            <p>• Weighted by tier: Basic ×1, Intermediate ×1.5, Advanced ×2. Overall = 50% correctness, 30% edge cases, 20% speed.</p>
            <p>• Work saves nothing until you finish. Don&apos;t close the tab.</p>
          </div>
          <button
            onClick={onStart}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-ink-950 transition hover:brightness-110 active:scale-[0.98]"
          >
            Start the {ASSESSMENT_MINUTES}-minute test <ArrowRight className="size-4" aria-hidden />
          </button>
        </section>

        <section className="space-y-4">
          <div className="rounded-2xl border border-ink-700 bg-ink-900 p-5">
            <h2 className="text-sm font-semibold text-ink-100">What&apos;s on the test</h2>
            <ol className="mt-3 space-y-2">
              {assessmentItems.map((it, i) => (
                <li key={it.id} className="flex items-center gap-3 text-[13px]">
                  <span className="tnum grid size-5 place-items-center rounded-full bg-ink-800 text-[11px] text-ink-300">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-100">{it.topic}</span>
                  <TierBadge tier={it.tier} />
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl border border-ink-700 bg-ink-900 p-5">
            <h2 className="text-sm font-semibold text-ink-100">Past attempts</h2>
            {history.length === 0 ? (
              <p className="mt-2 text-[13px] text-ink-400">No attempts yet. Your first one becomes your baseline.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {history.slice(0, 5).map((h) => (
                  <li key={h.id} className="flex items-center gap-3 text-[13px]">
                    <span className={`tnum w-9 text-right text-base font-semibold ${TXT[band(h.score)]}`}>{h.score}</span>
                    <span className="min-w-0 flex-1 truncate capitalize text-ink-200">{h.level} placement</span>
                    <span className="text-xs text-ink-400">{timeAgo(h.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
            {last && (
              <Link href={`/lesson/${last.recommendedModuleId}`} className="mt-3 inline-flex items-center gap-1.5 text-[13px] text-accent hover:underline">
                Last recommendation: {getModule(last.recommendedModuleId)?.title} <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ================= Results ================= */

function Meter({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Target }) {
  const b = band(value);
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-850 p-3.5">
      <div className="flex items-center gap-2 text-[13px] text-ink-300">
        <Icon className="size-4 text-ink-400" aria-hidden /> {label}
        <span className={`tnum ml-auto text-lg font-semibold ${TXT[b]}`}>{value}</span>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink-700">
        <motion.div className={`h-full rounded-full ${BAR[b]}`} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={spring} />
      </div>
    </div>
  );
}

function Results({ report, onRetake }: { report: Report; onRetake: () => void }) {
  const { summary, scores } = report;
  const rec = getModule(summary.recommendedModuleId);
  const c = 2 * Math.PI * 52;
  const b = band(summary.score);
  const sorted = useMemo(() => summary.breakdown, [summary.breakdown]);

  return (
    <div className="dot-grid min-h-full">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
          className="grid items-center gap-6 rounded-2xl border border-ink-700 bg-ink-900 p-6 sm:grid-cols-[auto_1fr]"
        >
          <div className="relative mx-auto size-36">
            <svg viewBox="0 0 120 120" className="-rotate-90" aria-hidden>
              <circle cx="60" cy="60" r="52" fill="none" strokeWidth="8" className="stroke-ink-700" />
              <motion.circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                className={b === "emerald" ? "stroke-emerald-400" : b === "amber" ? "stroke-amber-300" : "stroke-rose-400"}
                strokeDasharray={c}
                initial={{ strokeDashoffset: c }}
                animate={{ strokeDashoffset: c * (1 - summary.score / 100) }}
                transition={{ type: "spring", stiffness: 60, damping: 18, delay: 0.15 }}
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="tnum text-4xl font-semibold tracking-tight text-ink-50">{summary.score}</p>
                <p className="text-[11px] tracking-wide text-ink-400 uppercase">overall</p>
              </div>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wide text-ink-400 uppercase">Placement</p>
            <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-ink-50">
              Start at <span className="capitalize text-accent">{summary.level}</span>
            </h1>
            <p className="tnum mt-1 text-[13px] text-ink-400">
              Finished in {formatClock(report.durationMs / 1000)} of {ASSESSMENT_MINUTES}:00
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Meter label="Correctness" value={summary.correctness} icon={Target} />
              <Meter label="Edge cases" value={summary.edgeCases} icon={ShieldCheck} />
              <Meter label="Speed" value={summary.speed} icon={Zap} />
            </div>
          </div>
        </motion.section>

        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <section aria-labelledby="topics-h" className="rounded-2xl border border-ink-700 bg-ink-900 p-5">
            <h2 id="topics-h" className="text-sm font-semibold text-ink-100">
              Skill breakdown by topic
            </h2>
            <ul className="mt-4 space-y-3.5">
              {sorted.map((t, i) => {
                const bb = band(t.score);
                return (
                  <li key={t.topic}>
                    <div className="mb-1.5 flex items-center gap-2 text-[13px]">
                      <span className="min-w-0 flex-1 truncate text-ink-100">{t.topic}</span>
                      <TierBadge tier={t.tier} />
                      <span className={`tnum w-9 text-right font-semibold ${TXT[bb]}`}>{t.score}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-ink-700" role="img" aria-label={`${t.topic}: ${t.score} out of 100`}>
                      <motion.div
                        className={`h-full rounded-full ${BAR[bb]}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${t.score}%` }}
                        transition={{ ...spring, delay: 0.1 + i * 0.07 }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-2xl border border-accent/30 bg-accent/[0.05] p-5">
            <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-accent uppercase">
              <BookOpen className="size-3.5" aria-hidden /> Recommended next
            </p>
            {rec && (
              <>
                <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-ink-50">{rec.title}</h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-200">{summary.reason}</p>
                <p className="tnum mt-2 text-xs text-ink-400">
                  ~{rec.minutes} min · {rec.topics.join(" · ")}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/lesson/${rec.id}`}
                    className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-ink-950 transition hover:brightness-110 active:scale-[0.97]"
                  >
                    Open the lesson <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link
                    href={`/playground/${rec.id}`}
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-ink-600 px-3.5 text-sm text-ink-100 hover:bg-ink-800"
                  >
                    <Code2 className="size-4" aria-hidden /> Challenge
                  </Link>
                </div>
              </>
            )}
          </section>
        </div>

        <section className="overflow-hidden rounded-2xl border border-ink-700 bg-ink-900">
          <h2 className="border-b border-ink-700 px-5 py-3 text-sm font-semibold text-ink-100">Per-challenge detail</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="text-xs text-ink-400">
                <tr className="border-b border-ink-800">
                  <th className="px-5 py-2 font-medium">Challenge</th>
                  <th className="px-3 py-2 text-right font-medium">Tests</th>
                  <th className="px-3 py-2 text-right font-medium">Examples</th>
                  <th className="px-3 py-2 text-right font-medium">Edge</th>
                  <th className="px-3 py-2 text-right font-medium">Speed</th>
                  <th className="px-5 py-2 text-right font-medium">Run time</th>
                </tr>
              </thead>
              <tbody className="tnum divide-y divide-ink-800">
                {scores.map((s) => (
                  <tr key={s.itemId}>
                    <td className="px-5 py-2.5 text-ink-100">
                      {s.title} {!s.attempted && <span className="ml-1 text-xs text-ink-500">(not attempted)</span>}
                    </td>
                    <td className="px-3 py-2.5 text-right text-ink-200">
                      {s.passed}/{s.total}
                    </td>
                    {[s.correctness, s.edge, s.speed].map((v, i) => (
                      <td key={i} className={`px-3 py-2.5 text-right ${s.attempted ? TXT[band(v * 100)] : "text-ink-500"}`}>
                        {s.attempted ? Math.round(v * 100) : "–"}
                      </td>
                    ))}
                    <td className="px-5 py-2.5 text-right text-ink-300">{s.attempted ? formatMs(s.ms) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="flex flex-wrap gap-2 pb-4">
          <button
            onClick={onRetake}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-ink-600 px-3.5 text-sm text-ink-100 transition hover:bg-ink-800 active:scale-[0.97]"
          >
            <RotateCcw className="size-4" aria-hidden /> Retake
          </button>
          <Link href="/" className="inline-flex h-9 items-center gap-2 rounded-md border border-ink-600 px-3.5 text-sm text-ink-100 hover:bg-ink-800">
            Back to the skill map
          </Link>
        </div>
      </div>
    </div>
  );
}
