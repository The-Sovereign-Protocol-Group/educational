import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Award, ClipboardCheck, Download, Flag, RotateCcw, Timer } from "lucide-react";
import type { Lang, Tier } from "@/types";
import { LANG_META, TIERS, TIER_META } from "@/types";
import { CHALLENGE_BY_ID } from "@/curriculum/challenges";
import { moduleFor } from "@/curriculum/modules";
import type { Evaluation } from "@/lib/scoring";
import { useStore, type AssessmentItem, type AssessmentRecord } from "@/lib/store";
import { fmtClock, useNow } from "@/lib/hooks";
import { downloadText } from "@/lib/download";
import { href } from "@/lib/router";
import { LangSwitch, TierPill, btn, useToast } from "@/components/ui";
import { Playground } from "./Playground";

const PLANS = {
  quick: { label: "Quick placement", ids: ["fizz-buzz", "balanced-brackets", "fib-memo"], minutes: 20, blurb: "One problem per tier. Best for finding your starting point." },
  standard: { label: "Standard assessment", ids: ["fizz-buzz", "is-palindrome", "balanced-brackets", "parse-and-sum", "fib-memo", "shortest-path"], minutes: 40, blurb: "Two problems per tier — a reliable topic breakdown." },
  full: { label: "Full exam", ids: ["fizz-buzz", "sum-even-squares", "is-palindrome", "balanced-brackets", "two-sum", "parse-and-sum", "fib-memo", "shortest-path", "count-islands"], minutes: 60, blurb: "Every problem in the bank. University-style coverage." },
} as const;
type PlanId = keyof typeof PLANS;

interface Session {
  plan: PlanId;
  lang: Lang;
  ids: string[];
  startedAt: number;
  durationMs: number;
  hints: Record<string, number>;
  items: Record<string, AssessmentItem>;
  current: string;
}

const tone = (s: number) => (s >= 80 ? "#34d399" : s >= 50 ? "#fbbf24" : "#fb7185");

function buildRecord(sess: Session, usedMs: number): AssessmentRecord {
  const items: AssessmentItem[] = sess.ids.map((id) => {
    const c = CHALLENGE_BY_ID[id];
    return sess.items[id] ?? { challengeId: id, topic: c.topic, tier: c.tier, score: 0, passed: false, visibleRatio: 0, hiddenRatio: 0, maxMs: 0, hints: sess.hints[id] ?? 0, attempted: false };
  });
  const avg = (t: Tier) => {
    const xs = items.filter((i) => i.tier === t);
    return xs.length ? xs.reduce((n, i) => n + i.score, 0) / xs.length : 100;
  };
  let placement: Tier = "advanced";
  if (avg("basic") < 60) placement = "basic";
  else if (avg("intermediate") < 60) placement = "intermediate";
  const weakest = [...items].sort((a, b) => a.score - b.score || TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier))[0];
  let rec = moduleFor(sess.lang, weakest && weakest.score < 70 ? weakest.tier : placement);
  if (items.every((i) => i.score >= 85)) {
    const order: Lang[] = ["js", "ts", "py", "rs"];
    const next = order[Math.min(order.indexOf(sess.lang) + 1, 3)];
    rec = moduleFor(next, "basic");
    if (sess.lang === "rs") rec = moduleFor("rs", "advanced");
  }
  return { id: crypto.randomUUID(), at: Date.now(), lang: sess.lang, durationMs: sess.durationMs, usedMs, items, placement, recommendedModule: rec.id };
}

function Report({ rec, onRetake }: { rec: AssessmentRecord; onRetake: () => void }) {
  const [recLang, recTier] = rec.recommendedModule.split("-") as [Lang, Tier];
  const target = moduleFor(recLang, recTier);
  const overall = Math.round(rec.items.reduce((n, i) => n + i.score, 0) / Math.max(1, rec.items.length));
  const tierAvg = (t: Tier) => {
    const xs = rec.items.filter((i) => i.tier === t);
    return xs.length ? Math.round(xs.reduce((n, i) => n + i.score, 0) / xs.length) : null;
  };
  const weak = rec.items.filter((i) => i.score < 70).sort((a, b) => a.score - b.score);

  function md() {
    return `# Lattice skill assessment — ${LANG_META[rec.lang].label}\n\n- Date: ${new Date(rec.at).toLocaleString()}\n- Time used: ${fmtClock(rec.usedMs)} of ${fmtClock(rec.durationMs)}\n- Overall mastery: **${overall}/100**\n- Placement: **${TIER_META[rec.placement].label}**\n- Recommended next lesson: **${target.title}** (#/lesson/${target.id})\n\n## Topic mastery\n\n| Topic | Tier | Score | Visible | Edge cases | Hints |\n|---|---|---|---|---|---|\n${rec.items.map((i) => `| ${i.topic} | ${i.tier} | ${i.score} | ${Math.round(i.visibleRatio * 100)}% | ${Math.round(i.hiddenRatio * 100)}% | ${i.hints} |`).join("\n")}\n`;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-300">Assessment report · {LANG_META[rec.lang].label}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink-50">Your mastery map</h1>
          <p className="mt-1 text-sm text-ink-300">Used <span className="font-mono tabular-nums">{fmtClock(rec.usedMs)}</span> of <span className="font-mono tabular-nums">{fmtClock(rec.durationMs)}</span>. Scores weigh correctness (60), edge cases (25) and speed (15), minus hint costs.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => downloadText(`lattice-assessment-${rec.lang}.md`, md(), "text/markdown")} className={btn.base + " " + btn.ghost}><Download className="size-3.5" />Report .md</button>
          <button onClick={onRetake} className={btn.base + " " + btn.ghost}><RotateCcw className="size-3.5" />Retake</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <div className="rounded-2xl border border-ink-600 bg-ink-850 p-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-300">Overall</p>
          <motion.p initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }} className="my-2 font-mono text-6xl font-bold tabular-nums" style={{ color: tone(overall) }}>{overall}</motion.p>
          <p className="text-sm text-ink-200">Start at <b className="text-ink-50">{TIER_META[rec.placement].label}</b></p>
          <div className="mt-4 space-y-2 text-left">
            {TIERS.map((t) => {
              const v = tierAvg(t);
              return (
                <div key={t} className="text-[12px]">
                  <div className="flex justify-between text-ink-200"><span>{TIER_META[t].label}</span><span className="font-mono tabular-nums">{v ?? "—"}</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-700"><motion.div className="h-full rounded-full" style={{ background: tone(v ?? 0) }} initial={{ width: 0 }} animate={{ width: `${v ?? 0}%` }} transition={{ type: "spring", stiffness: 90, damping: 18 }} /></div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-ink-600 bg-ink-850 p-5">
          <h2 className="text-sm font-bold text-ink-50">Topic-by-topic mastery</h2>
          <ul className="mt-3 space-y-3.5">
            {rec.items.map((i, n) => (
              <li key={i.challengeId}>
                <div className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="flex min-w-0 items-center gap-2"><TierPill tier={i.tier} /><span className="truncate text-ink-50">{i.topic}</span></span>
                  <span className="font-mono tabular-nums" style={{ color: tone(i.score) }}>{i.attempted ? i.score : "not attempted"}</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-ink-700">
                  <motion.div className="h-full rounded-full" style={{ background: tone(i.score) }} initial={{ width: 0 }} animate={{ width: `${i.score}%` }} transition={{ type: "spring", stiffness: 80, damping: 16, delay: n * 0.06 }} />
                </div>
                {i.attempted && <p className="mt-1 font-mono text-[11px] text-ink-300 tabular-nums">visible {Math.round(i.visibleRatio * 100)}% · edge cases {Math.round(i.hiddenRatio * 100)}% · slowest test {Math.round(i.maxMs)} ms · hints {i.hints}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-2xl border border-indigo-400/30 bg-indigo-400/[0.06] p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid size-11 place-items-center rounded-xl bg-indigo-400/15 text-indigo-200"><Award className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-indigo-200">Recommended next lesson</p>
            <p className="text-lg font-bold text-ink-50">{target.title}</p>
            <p className="text-[13px] text-ink-200">{weak.length ? `Focus on: ${weak.slice(0, 3).map((w) => w.topic).join(", ")}.` : "You cleared every topic — keep going to the next stage of the track."}</p>
          </div>
          <a href={href(`/lesson/${target.id}`)} className={btn.base + " " + btn.primary}>Open lesson <ArrowRight className="size-4" /></a>
        </div>
      </div>
    </div>
  );
}

export function Assessment() {
  const store = useStore();
  const toast = useToast();
  const [lang, setLang] = useState<Lang>(store.p.lastLang);
  const [plan, setPlan] = useState<PlanId>("quick");
  const [sess, setSess] = useState<Session | null>(null);
  const [report, setReport] = useState<AssessmentRecord | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const now = useNow(1000, !!sess);
  const finished = useRef(false);

  function start() {
    const p = PLANS[plan];
    finished.current = false;
    setReport(null);
    setSess({ plan, lang, ids: [...p.ids], startedAt: Date.now(), durationMs: p.minutes * 60000, hints: {}, items: {}, current: p.ids[0] });
  }

  function finish(s: Session) {
    if (finished.current) return;
    finished.current = true;
    const rec = buildRecord(s, Math.min(s.durationMs, Date.now() - s.startedAt));
    store.addAssessment(rec);
    setReport(rec);
    setSess(null);
    setConfirmFinish(false);
    toast("Assessment saved to your history.");
  }

  const remaining = sess ? sess.durationMs - (now - sess.startedAt) : 0;
  useEffect(() => {
    if (sess && remaining <= 0) finish(sess);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining <= 0, sess]);

  if (report) return <div className="h-full overflow-auto"><Report rec={report} onRetake={() => setReport(null)} /></div>;

  if (sess) {
    const solved = sess.ids.filter((id) => sess.items[id]?.passed).length;
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-700 bg-ink-850 px-3 py-2">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-ink-50"><ClipboardCheck className="size-4 text-indigo-300" />{PLANS[sess.plan].label} · {LANG_META[sess.lang].label}</span>
          <span className="font-mono text-xs tabular-nums text-ink-300">{solved}/{sess.ids.length} accepted</span>
          <span className={"ml-auto flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums " + (remaining < 60000 ? "text-rose-300" : remaining < 300000 ? "text-amber-300" : "text-ink-50")} role="timer" aria-label="Time remaining"><Timer className="size-4" />{fmtClock(remaining)}</span>
          <button onClick={() => (confirmFinish ? finish(sess) : (setConfirmFinish(true), setTimeout(() => setConfirmFinish(false), 3000)))} className={btn.base + " " + (confirmFinish ? "bg-rose-400 text-rose-950" : btn.ghost)}><Flag className="size-3.5" />{confirmFinish ? "Confirm finish" : "Finish"}</button>
        </div>
        <div className="min-h-0 flex-1">
          <Playground
            challengeId={sess.current}
            lang={sess.lang}
            assessment={{
              ids: sess.ids,
              hints: sess.hints,
              scores: Object.fromEntries(Object.entries(sess.items).map(([k, v]) => [k, { score: v.score, passed: v.passed }])),
              onHint: (id, level) => setSess((s) => (s ? { ...s, hints: { ...s.hints, [id]: Math.max(s.hints[id] ?? 0, level) } } : s)),
              onSelect: (id) => setSess((s) => (s ? { ...s, current: id } : s)),
              onSubmitted: (id: string, ev: Evaluation) =>
                setSess((s) => {
                  if (!s) return s;
                  const c = CHALLENGE_BY_ID[id];
                  const prev = s.items[id];
                  if (prev && prev.score >= ev.score) return s;
                  return { ...s, items: { ...s.items, [id]: { challengeId: id, topic: c.topic, tier: c.tier, score: ev.score, passed: ev.passed, visibleRatio: ev.visibleTotal ? ev.visiblePass / ev.visibleTotal : 1, hiddenRatio: ev.hiddenTotal ? ev.hiddenPass / ev.hiddenTotal : 1, maxMs: ev.maxMs, hints: s.hints[id] ?? 0, attempted: true } } };
                }),
            }}
          />
        </div>
      </div>
    );
  }

  const past = store.p.assessments.slice(0, 3);
  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto max-w-3xl p-4 sm:p-8">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-300">Placement & skill assessment</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink-50">Find out exactly where you stand</h1>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-200">A timed run through Basic, Intermediate and Advanced problems. Every submission is graded on correctness, hidden edge cases and execution speed, then mapped to a topic-by-topic mastery chart and your next lesson. No account, no paywall.</p>

        <div className="mt-6 space-y-5 rounded-2xl border border-ink-600 bg-ink-850 p-5">
          <div>
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-300">1 · Language</p>
            <LangSwitch value={lang} onChange={setLang} />
          </div>
          <fieldset>
            <legend className="mb-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-300">2 · Length</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(PLANS) as PlanId[]).map((id) => (
                <label key={id} className={"cursor-pointer rounded-xl border p-3 transition-colors " + (plan === id ? "border-indigo-400 bg-indigo-400/10" : "border-ink-600 hover:border-ink-400")}>
                  <input type="radio" name="plan" className="sr-only" checked={plan === id} onChange={() => setPlan(id)} />
                  <p className="text-[13px] font-semibold text-ink-50">{PLANS[id].label}</p>
                  <p className="mt-0.5 font-mono text-[11px] tabular-nums text-indigo-200">{PLANS[id].ids.length} problems · {PLANS[id].minutes} min</p>
                  <p className="mt-1.5 text-[12px] leading-snug text-ink-300">{PLANS[id].blurb}</p>
                </label>
              ))}
            </div>
          </fieldset>
          <button onClick={start} className={btn.base + " " + btn.primary + " !px-5 !py-2.5 !text-sm"}>Start the clock <ArrowRight className="size-4" /></button>
          <p className="text-[12px] text-ink-400">Hints stay available but cost 3 points each. The timer auto-submits your best results when it reaches zero.</p>
        </div>

        {past.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-bold text-ink-50">Previous attempts</h2>
            <ul className="mt-2 divide-y divide-ink-700 rounded-xl border border-ink-700">
              {past.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-[13px]">
                  <span className="font-mono text-xs tabular-nums text-ink-300">{new Date(r.at).toLocaleDateString()}</span>
                  <span className="font-semibold text-ink-50">{LANG_META[r.lang].label}</span>
                  <span className="text-ink-200">placement: {TIER_META[r.placement].label}</span>
                  <span className="ml-auto font-mono tabular-nums text-ink-50">{Math.round(r.items.reduce((n, i) => n + i.score, 0) / Math.max(1, r.items.length))}/100</span>
                  <button onClick={() => setReport(r)} className="text-indigo-300 hover:text-indigo-200">View</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
