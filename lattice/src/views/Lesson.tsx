import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BookCheck, BookOpen, Check, Clock, Download, FileText, FlaskConical, Presentation, Eye, Package, Sigma, Table2, TriangleAlert } from "lucide-react";
import type { Lang } from "@/types";
import { LANG_META } from "@/types";
import { CHALLENGE_BY_ID } from "@/curriculum/challenges";
import { MODULES, MODULE_BY_ID, moduleFor } from "@/curriculum/modules";
import { attemptKey, moduleProgress, useStore } from "@/lib/store";
import { href, navigate } from "@/lib/router";
import { exporters } from "@/exporters/actions";
import { CodeBlock, EmptyState, Inline, LangBadge, LangSwitch, ProgressRing, TierPill, btn, useToast } from "@/components/ui";
import { HintDrawer } from "@/components/HintDrawer";

export function Lesson({ id }: { id: string }) {
  const store = useStore();
  const toast = useToast();
  const m = MODULE_BY_ID[id];
  const [lab, setLab] = useState(0);
  const [shown, setShown] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (m) store.setLastLesson(m.id);
    setLab(0);
    setShown({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!m) {
    return <EmptyState icon={<BookOpen className="size-5" />} title="Lesson not found" action={<a className={btn.base + " " + btn.primary} href={href("/map")}>Back to the skill map</a>}>That module id does not exist. Pick one from the skill map.</EmptyState>;
  }

  const prog = moduleProgress(store.p, m);
  const labChallenge = CHALLENGE_BY_ID[m.labs[lab]];
  const idx = MODULES.findIndex((x) => x.id === m.id);
  const next = MODULES[idx + 1];
  const done = (name: string) => toast(`Downloaded ${name}`);
  const track = MODULES.filter((x) => x.lang === m.lang);

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[210px_minmax(0,1fr)_340px]">
        {/* outline */}
        <nav aria-label="Lesson outline" className="hidden lg:block">
          <div className="sticky top-4 space-y-5">
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">Same tier, other language</p>
              <LangSwitch compact value={m.lang} onChange={(l: Lang) => navigate(`/lesson/${moduleFor(l, m.tier).id}`)} />
            </div>
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">{LANG_META[m.lang].label} track</p>
              <ul className="space-y-1">
                {track.map((t) => (
                  <li key={t.id}>
                    <a href={href(`/lesson/${t.id}`)} aria-current={t.id === m.id ? "page" : undefined} className={"flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] " + (t.id === m.id ? "bg-ink-700 font-semibold text-ink-50" : "text-ink-200 hover:bg-ink-800")}>
                      <span className="capitalize">{t.tier}</span>
                      {store.p.read[t.id] && <Check className="size-3.5 text-emerald-400" />}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">In this lesson</p>
              <ol className="space-y-1 border-l border-ink-700 text-[13px]">
                {m.sections.map((s, i) => (
                  <li key={i}><a href={`#sec-${i}`} onClick={(e) => { e.preventDefault(); document.getElementById(`sec-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="block py-0.5 pl-3 text-ink-300 hover:text-ink-50">{s.title}</a></li>
                ))}
                <li><a href="#pitfalls" onClick={(e) => { e.preventDefault(); document.getElementById("pitfalls")?.scrollIntoView({ behavior: "smooth" }); }} className="block py-0.5 pl-3 text-ink-300 hover:text-ink-50">Pitfalls & quiz</a></li>
              </ol>
            </div>
          </div>
        </nav>

        {/* content */}
        <article className="min-w-0">
          <header>
            <div className="flex flex-wrap items-center gap-2"><LangBadge lang={m.lang} long /><TierPill tier={m.tier} /><span className="flex items-center gap-1 font-mono text-[11px] tabular-nums text-ink-300"><Clock className="size-3" />{m.minutes} min</span></div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink-50 sm:text-4xl">{m.title}</h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-200">{m.blurb}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-ink-600 bg-ink-850 p-4">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-300">You will be able to</h2>
                <ul className="mt-2 space-y-1.5 text-[13px] text-ink-100">{m.outcomes.map((o, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />{o}</li>)}</ul>
              </div>
              <div className="rounded-xl border border-ink-600 bg-ink-850 p-4">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-300">Concepts & prerequisites</h2>
                <div className="mt-2 flex flex-wrap gap-1.5">{m.concepts.map((c) => <span key={c} className="rounded-md bg-ink-700 px-1.5 py-0.5 text-[12px] text-ink-100">{c}</span>)}</div>
                <p className="mt-3 text-[12px] text-ink-300">
                  {m.prereqs.length ? <>Recommended first: {m.prereqs.map((pid, i) => <span key={pid}>{i > 0 && ", "}<a className="text-indigo-300 hover:underline" href={href(`/lesson/${pid}`)}>{MODULE_BY_ID[pid].title}</a></span>)}</> : "No prerequisites — start here."}
                </p>
              </div>
            </div>
          </header>

          <div className="mt-8 space-y-8">
            {m.sections.map((s, i) => (
              <motion.section key={s.title} id={`sec-${i}`} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ type: "spring", stiffness: 240, damping: 28 }} className="scroll-mt-4">
                <h2 className="flex items-baseline gap-3 text-xl font-bold tracking-tight text-ink-50"><span className="font-mono text-sm tabular-nums text-ink-400">{String(i + 1).padStart(2, "0")}</span>{s.title}</h2>
                <p className="prose-lesson mt-2 max-w-2xl text-[15px] leading-[1.75] text-ink-100"><Inline text={s.body} /></p>
                {s.code && <CodeBlock className="mt-3" code={s.code} lang={m.lang} title="example" />}
                <button onClick={() => setShown((x) => ({ ...x, [i]: !x[i] }))} aria-expanded={!!shown[i]} className="mt-2 text-[12px] font-medium text-ink-300 hover:text-ink-50">{shown[i] ? "Hide" : "Show"} instructor note</button>
                {shown[i] && <p className="mt-1.5 rounded-lg border border-ink-700 bg-ink-850 p-3 text-[13px] leading-relaxed text-ink-200">{s.note}</p>}
              </motion.section>
            ))}
          </div>

          <section id="pitfalls" className="mt-10 grid scroll-mt-4 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.05] p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-rose-200"><TriangleAlert className="size-4" />Common pitfalls</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] text-ink-100 marker:text-rose-300">{m.pitfalls.map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
            <div className="rounded-xl border border-ink-600 bg-ink-850 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-ink-50"><BookCheck className="size-4 text-indigo-300" />Check yourself</h2>
              <div className="mt-2 space-y-2">{m.quiz.map((q, i) => <details key={i} className="group rounded-lg border border-ink-700 bg-ink-900 px-3 py-2"><summary className="cursor-pointer text-[13px] font-medium text-ink-50">{q.q}</summary><p className="mt-1.5 text-[13px] leading-relaxed text-emerald-200">{q.a}</p></details>)}</div>
            </div>
          </section>

          {next && (
            <a href={href(`/lesson/${next.id}`)} className="mt-8 flex items-center justify-between rounded-xl border border-ink-600 bg-ink-850 p-4 transition-colors hover:border-indigo-400/60">
              <div><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-400">Up next</p><p className="font-semibold text-ink-50">{next.title}</p></div>
              <ArrowRight className="size-5 text-ink-300" />
            </a>
          )}
        </article>

        {/* sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start" aria-label="Lesson tools">
          <div className="flex items-center gap-4 rounded-xl border border-ink-600 bg-ink-850 p-4">
            <ProgressRing value={prog.value} size={56} stroke={5} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink-50">{prog.labsPassed}/{m.labs.length} labs · {prog.read ? "lesson read" : "not marked read"}</p>
              <button onClick={() => { store.setRead(m.id, !prog.read); toast(prog.read ? "Marked as unread." : "Lesson marked complete."); }} className={btn.base + " mt-1.5 " + (prog.read ? btn.ghost : btn.success)}><Check className="size-3.5" />{prog.read ? "Mark unread" : "Mark lesson read"}</button>
            </div>
          </div>

          <div className="rounded-xl border border-ink-600 bg-ink-850 p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink-50"><FlaskConical className="size-4 text-emerald-300" />Hands-on labs</h2>
            <ul className="mt-2 space-y-1">
              {m.labs.map((cid, i) => {
                const c = CHALLENGE_BY_ID[cid];
                const a = store.p.attempts[attemptKey(cid, m.lang)];
                return (
                  <li key={cid}>
                    <button onClick={() => setLab(i)} aria-pressed={lab === i} className={"flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] " + (lab === i ? "bg-ink-700 text-ink-50" : "text-ink-200 hover:bg-ink-800")}>
                      <span className={"grid size-4 shrink-0 place-items-center rounded-full border " + (a?.passed ? "border-emerald-400 bg-emerald-400 text-emerald-950" : "border-ink-500")}>{a?.passed && <Check className="size-3" />}</span>
                      <span className="flex-1 truncate">{c.title}</span>
                      <span className="font-mono text-[11px] tabular-nums text-ink-400">{a ? a.best : "—"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <a href={href(`/play/${labChallenge.id}?lang=${m.lang}`)} className={btn.base + " " + btn.primary + " mt-3 w-full"}>Open “{labChallenge.title}” in the playground <ArrowRight className="size-4" /></a>
            <div className="mt-3">
              <HintDrawer challenge={labChallenge} lang={m.lang} level={store.p.hints[labChallenge.id] ?? 0} onReveal={(l) => store.setHint(labChallenge.id, l)} />
            </div>
          </div>

          <div className="rounded-xl border border-ink-600 bg-ink-850 p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink-50"><Download className="size-4 text-indigo-300" />Study artifacts <span className="text-[11px] font-normal text-ink-400">· offline, free</span></h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button className={btn.base + " " + btn.ghost} onClick={() => done(`${exporters.deckHtml([m])}-slide HTML deck`)}><Presentation className="size-3.5" />Slides .html</button>
              <button className={btn.base + " " + btn.ghost} onClick={() => exporters.deckPreview([m])}><Eye className="size-3.5" />Preview deck</button>
              <button className={btn.base + " " + btn.ghost} onClick={() => done(`Marp/Slidev Markdown (${exporters.deckMd([m])} slides)`)}><FileText className="size-3.5" />Slides .md</button>
              <button className={btn.base + " " + btn.ghost} onClick={() => { exporters.examHtml([m], m.title); done("exam-prep sheet"); }}><BookOpen className="size-3.5" />Exam sheet</button>
              <button className={btn.base + " " + btn.ghost} onClick={() => { exporters.bigOHtml(); done("Big-O sheet"); }}><Sigma className="size-3.5" />Big-O sheet</button>
              <button className={btn.base + " " + btn.ghost} onClick={() => { exporters.cardHtml(); done("translation card"); }}><Table2 className="size-3.5" />4-lang card</button>
              <button className={btn.base + " " + btn.ghost + " col-span-2"} onClick={() => { exporters.bundle([m.lang], m.labs.map((l) => CHALLENGE_BY_ID[l]), `lattice-${m.id}-starter`); done("starter project bundle (.zip)"); }}><Package className="size-3.5" />Starter project bundle (.zip)</button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
