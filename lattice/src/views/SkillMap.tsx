import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, ClipboardCheck, Clock, Download, GitBranch, Layers } from "lucide-react";
import type { Lang, Module } from "@/types";
import { LANG_META, TIERS, TIER_META } from "@/types";
import { MODULES, MODULE_BY_ID, moduleFor } from "@/curriculum/modules";
import { BRIDGES } from "@/curriculum/reference";
import { CHALLENGES } from "@/curriculum/challenges";
import { moduleProgress, useStore } from "@/lib/store";
import { href } from "@/lib/router";
import { exporters } from "@/exporters/actions";
import { CodeBlock, LangBadge, ProgressRing, btn, useToast } from "@/components/ui";

const PHASES: { n: 1 | 2 | 3; title: string; sub: string; blurb: string; langs: Lang[] }[] = [
  { n: 1, title: "Core Web Foundations", sub: "JavaScript → TypeScript", blurb: "The language of the browser, then the type system that makes large codebases safe.", langs: ["js", "ts"] },
  { n: 2, title: "Scripting, Data & CS Theory", sub: "Python", blurb: "Readable syntax for data work, algorithms and the theory courses you will meet at university.", langs: ["py"] },
  { n: 3, title: "Systems, Memory & Performance", sub: "Rust", blurb: "Ownership, lifetimes and memory layout — the discipline behind fast, safe systems software.", langs: ["rs"] },
];

function ModuleCard({ m, index }: { m: Module; index: number }) {
  const { p } = useStore();
  const prog = moduleProgress(p, m);
  const tier = TIER_META[m.tier];
  return (
    <motion.a href={href(`/lesson/${m.id}`)} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ type: "spring", stiffness: 260, damping: 26, delay: index * 0.05 }} whileHover={{ y: -3 }} className="group relative flex flex-col overflow-hidden rounded-xl border border-ink-600 bg-ink-850 p-4 transition-colors hover:border-ink-400 focus-visible:border-indigo-400">
      <span className="absolute inset-y-0 left-0 w-0.5" style={{ background: tier.color }} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <LangBadge lang={m.lang} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: tier.color }}>{tier.label}</span>
          </div>
          <h3 className="mt-2 text-[15px] font-bold leading-snug text-ink-50">{m.title}</h3>
        </div>
        <ProgressRing value={prog.value} size={42} color={tier.color} />
      </div>
      <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-300">{m.blurb}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {m.concepts.slice(0, 4).map((c) => <span key={c} className="rounded-md bg-ink-700 px-1.5 py-0.5 text-[11px] text-ink-200">{c}</span>)}
        {m.concepts.length > 4 && <span className="rounded-md px-1 py-0.5 text-[11px] text-ink-400">+{m.concepts.length - 4}</span>}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 font-mono text-[11px] tabular-nums text-ink-300">
        <span className="flex items-center gap-1"><Clock className="size-3" />{m.minutes >= 60 ? `${Math.round((m.minutes / 60) * 10) / 10} h` : `${m.minutes} min`}</span>
        <span>{prog.labsPassed}/{m.labs.length} labs</span>
        {prog.read && <span className="flex items-center gap-1 text-emerald-400"><Check className="size-3" />read</span>}
        <ArrowRight className="ml-auto size-4 text-ink-400 transition-transform group-hover:translate-x-1 group-hover:text-ink-50" />
      </div>
      {m.prereqs.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-ink-700 pt-2.5 text-[11px] text-ink-300">
          <span className="text-ink-400">Recommended first:</span>
          {m.prereqs.map((id) => {
            const pm = MODULE_BY_ID[id];
            const done = !!p.read[id];
            return <span key={id} className={"flex items-center gap-1 rounded px-1.5 py-0.5 " + (done ? "bg-emerald-400/10 text-emerald-300" : "bg-ink-700 text-ink-200")}>{done && <Check className="size-2.5" />}{LANG_META[pm.lang].short} {pm.tier}</span>;
          })}
        </div>
      )}
    </motion.a>
  );
}

export function SkillMap() {
  const { p } = useStore();
  const toast = useToast();
  const [bridgeId, setBridgeId] = useState(BRIDGES[0].id);
  const bridge = BRIDGES.find((b) => b.id === bridgeId)!;

  const totalLabs = CHALLENGES.length * 4;
  const solved = Object.values(p.attempts).filter((a) => a.passed).length;
  const read = Object.keys(p.read).length;
  const last = MODULE_BY_ID[p.lastLesson] ?? MODULES[0];

  return (
    <div className="h-full overflow-auto">
      <div className="grid-bg border-b border-ink-700">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 py-8 sm:px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-300">Skill map · 12 modules · 4 languages · 100% free</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink-50 sm:text-4xl">From first variable to university-level systems.</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-200">Every module has a lesson, three runnable labs with hidden edge-case tests, adaptive hints and downloadable slides. Nothing is locked — the order below is a recommendation, not a gate.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={href(`/lesson/${last.id}`)} className={btn.base + " " + btn.primary}>{p.read[last.id] || Object.keys(p.attempts).length ? "Continue" : "Start"}: {last.title}<ArrowRight className="size-4" /></a>
              <a href={href("/assess")} className={btn.base + " " + btn.ghost}><ClipboardCheck className="size-4" />Take the placement test</a>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3 font-mono tabular-nums">
            {[["Labs solved", `${solved}/${totalLabs}`], ["Lessons read", `${read}/12`], ["Assessments", String(p.assessments.length)]].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-ink-600 bg-ink-850/80 px-4 py-3">
                <dd className="text-2xl font-bold text-ink-50">{v}</dd>
                <dt className="text-[11px] text-ink-300">{k}</dt>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
        {PHASES.map((ph) => (
          <section key={ph.n} aria-labelledby={`phase-${ph.n}`}>
            <div className="flex items-start gap-3">
              <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-ink-500 bg-ink-800 font-mono text-sm font-bold text-ink-50">{ph.n}</div>
              <div>
                <h2 id={`phase-${ph.n}`} className="text-lg font-bold text-ink-50">Phase {ph.n} — {ph.title}</h2>
                <p className="text-[13px] text-ink-300"><span className="font-semibold text-ink-200">{ph.sub}</span> · {ph.blurb}</p>
              </div>
            </div>
            <div className="mt-4 space-y-5 border-l border-ink-700 pl-4 sm:ml-4 sm:pl-6">
              {ph.langs.map((l) => (
                <div key={l}>
                  <div className="mb-2 flex items-center gap-2 text-[12px] text-ink-300"><LangBadge lang={l} long /><span className="font-mono">{LANG_META[l].runtime}</span></div>
                  <div className="grid gap-3 md:grid-cols-3">
                    {TIERS.map((t, i) => <ModuleCard key={t} m={moduleFor(l, t)} index={i} />)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        <section aria-labelledby="bridges" className="rounded-2xl border border-ink-600 bg-ink-850 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="bridges" className="flex items-center gap-2 text-lg font-bold text-ink-50"><GitBranch className="size-5 text-indigo-300" />Concept bridges</h2>
              <p className="text-[13px] text-ink-300">The same idea in JS, TS, Python and Rust — learn once, transfer everywhere.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { exporters.cardHtml(); toast("Downloaded the 4-language translation card (HTML)."); }} className={btn.base + " " + btn.ghost}><Download className="size-3.5" />Card .html</button>
              <button onClick={() => { exporters.cardMd(); toast("Downloaded the translation card (Markdown)."); }} className={btn.base + " " + btn.ghost}><Layers className="size-3.5" />.md</button>
            </div>
          </div>
          <div role="tablist" aria-label="Concepts" className="mt-4 flex flex-wrap gap-1.5">
            {BRIDGES.map((b) => (
              <button key={b.id} role="tab" aria-selected={b.id === bridgeId} onClick={() => setBridgeId(b.id)} className={"rounded-full border px-3 py-1 text-[12px] font-medium transition-colors " + (b.id === bridgeId ? "border-indigo-400 bg-indigo-400/15 text-indigo-100" : "border-ink-600 text-ink-200 hover:border-ink-400")}>{b.concept.split(":")[0]}</button>
            ))}
          </div>
          <h3 className="mt-4 text-[15px] font-semibold text-ink-50">{bridge.concept}</h3>
          <p className="mt-1 text-[13px] text-ink-300">{bridge.note}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(["js", "ts", "py", "rs"] as const).map((l) => <CodeBlock key={l + bridge.id} code={bridge.code[l]} lang={l} />)}
          </div>
        </section>
      </div>
    </div>
  );
}

