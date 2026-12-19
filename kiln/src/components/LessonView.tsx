"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock, Code2, Compass, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { HintDrawer } from "@/components/HintDrawer";
import { LiveSnippet } from "@/components/LiveSnippet";
import { Rich } from "@/components/ui/Rich";
import { TierBadge } from "@/components/ui/TierBadge";
import { getModule, neighbours } from "@/lib/curriculum";
import { updateProgress, useStore } from "@/lib/store";
import type { CurriculumModule, LessonBlock } from "@/lib/types";

function blockTitle(b: LessonBlock): string | null {
  if (b.type === "text") return b.title ?? null;
  if (b.type === "mental") return b.title;
  if (b.type === "snippet") return b.title;
  return null;
}

export function LessonView({ moduleId }: { moduleId: string }) {
  const m = getModule(moduleId);
  if (!m) return <LessonMissing id={moduleId} />;
  return <Lesson m={m} />;
}

function Lesson({ m }: { m: CurriculumModule }) {
  const store = useStore();
  const p = store.progress[m.id];
  const [ran, setRan] = useState<Set<number>>(new Set());
  const { prev, next } = neighbours(m.id);
  const snippets = useMemo(() => m.lesson.map((b, i) => (b.type === "snippet" ? i : -1)).filter((i) => i >= 0), [m.lesson]);
  const outline = useMemo(() => m.lesson.map((b, i) => ({ i, title: blockTitle(b), snippet: b.type === "snippet" })).filter((x) => x.title), [m.lesson]);
  const completed = !!p?.lessonCompleted;

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-8">
      <aside className="hidden lg:block">
        <nav aria-label="Lesson outline" className="sticky top-6">
          <Link href="/" className="mb-5 inline-flex items-center gap-1.5 text-[13px] text-ink-400 hover:text-ink-100">
            <ArrowLeft className="size-3.5" aria-hidden /> Skill map
          </Link>
          <p className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-ink-400 uppercase">In this lesson</p>
          <ol className="space-y-0.5 border-l border-ink-700">
            {outline.map((o) => (
              <li key={o.i}>
                <a
                  href={`#block-${o.i}`}
                  className="-ml-px flex items-start gap-2 border-l border-transparent py-1 pl-3 text-[13px] leading-snug text-ink-300 transition hover:border-accent hover:text-ink-50"
                >
                  <span className="min-w-0 flex-1">{o.title}</span>
                  {o.snippet && (ran.has(o.i) ? <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-400" aria-label="Ran" /> : <Code2 className="mt-0.5 size-3.5 shrink-0 text-ink-500" aria-label="Interactive" />)}
                </a>
              </li>
            ))}
            <li>
              <a href="#checkpoint" className="-ml-px flex border-l border-transparent py-1 pl-3 text-[13px] text-ink-300 hover:border-accent hover:text-ink-50">
                Checkpoint
              </a>
            </li>
          </ol>
          {snippets.length > 0 && (
            <p className="tnum mt-4 text-xs text-ink-400">
              {ran.size}/{snippets.length} examples run
            </p>
          )}
        </nav>
      </aside>

      <article className="min-w-0 max-w-3xl">
        <header className="mb-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <TierBadge tier={m.tier} />
            <span className="tnum inline-flex items-center gap-1 text-xs text-ink-400">
              <Clock className="size-3" aria-hidden /> {m.minutes} min
            </span>
            {completed && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                <Check className="size-3" aria-hidden /> Completed
              </span>
            )}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink-50">{m.title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-300">{m.summary}</p>
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Topics covered">
            {m.topics.map((t) => (
              <li key={t} className="rounded-md border border-ink-700 bg-ink-850 px-2 py-0.5 text-xs text-ink-200">
                {t}
              </li>
            ))}
          </ul>
          {m.prerequisites.length > 0 && (
            <p className="mt-3 text-[13px] text-ink-400">
              Builds on:{" "}
              {m.prerequisites.map((id, i) => (
                <span key={id}>
                  {i > 0 && ", "}
                  <Link href={`/lesson/${id}`} className="text-ink-200 underline decoration-ink-600 underline-offset-2 hover:text-accent">
                    {getModule(id)?.title ?? id}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </header>

        <div className="space-y-6">
          {m.lesson.map((b, i) => (
            <motion.section
              key={i}
              id={`block-${i}`}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -40px 0px" }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
              className="scroll-mt-6"
            >
              {b.type === "text" && (
                <div className="space-y-3">
                  {b.title && <h2 className="text-xl font-semibold tracking-tight text-ink-50">{b.title}</h2>}
                  {b.body.map((para, j) => (
                    <p key={j} className="text-[15px] leading-[1.75] text-ink-200">
                      <Rich text={para} />
                    </p>
                  ))}
                </div>
              )}
              {b.type === "mental" && (
                <aside className="rounded-xl border border-accent/25 bg-accent/[0.06] p-4">
                  <p className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold text-accent">
                    <Compass className="size-4" aria-hidden /> {b.title}
                  </p>
                  <p className="text-[14.5px] leading-[1.7] text-ink-100">
                    <Rich text={b.body} />
                  </p>
                </aside>
              )}
              {b.type === "snippet" && (
                <LiveSnippet
                  title={b.title}
                  caption={b.caption}
                  code={b.code}
                  onRan={() => setRan((r) => (r.has(i) ? r : new Set(r).add(i)))}
                />
              )}
              {b.type === "tip" && (
                <p className="flex gap-2.5 rounded-lg border border-ink-700 bg-ink-850 p-3.5 text-[14px] leading-relaxed text-ink-200">
                  <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                  <span>
                    <Rich text={b.body} />
                  </span>
                </p>
              )}
              {b.type === "warn" && (
                <p className="flex gap-2.5 rounded-lg border border-amber-300/25 bg-amber-300/[0.05] p-3.5 text-[14px] leading-relaxed text-amber-50/90">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden />
                  <span>
                    <Rich text={b.body} />
                  </span>
                </p>
              )}
            </motion.section>
          ))}
        </div>

        <section id="checkpoint" className="mt-12 scroll-mt-6 space-y-4 rounded-2xl border border-ink-700 bg-ink-900 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold tracking-tight text-ink-50">Checkpoint</h2>
              <p className="text-[13.5px] text-ink-300">
                Mark the lesson done, then prove it: the challenge has {m.challenge.tests.filter((t) => t.hidden).length} hidden edge-case tests.
              </p>
            </div>
            <button
              onClick={() => updateProgress(m.id, { lessonCompleted: !completed })}
              aria-pressed={completed}
              className={`inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-sm font-medium transition active:scale-[0.97] ${
                completed ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200" : "border-ink-600 text-ink-100 hover:bg-ink-800"
              }`}
            >
              <Check className={`size-4 ${completed ? "text-emerald-400" : "text-ink-400"}`} aria-hidden />
              {completed ? "Lesson completed" : "Mark lesson complete"}
            </button>
            <Link
              href={`/playground/${m.id}`}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-ink-950 transition hover:brightness-110 active:scale-[0.97]"
            >
              <Code2 className="size-4" aria-hidden /> Take the challenge: {m.challenge.title}
            </Link>
          </div>
          <div>
            <p className="mb-2 flex items-center gap-2 text-[13px] text-ink-300">
              <BookOpen className="size-4" aria-hidden /> Stuck? Three escalating hints for this module&apos;s challenge, opened one at a time.
            </p>
            <HintDrawer hints={m.challenge.hints} revealed={p?.hintsUsed ?? 0} onReveal={(n) => updateProgress(m.id, { hintsUsed: n })} />
          </div>
        </section>

        <nav aria-label="Lesson navigation" className="mt-8 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link href={`/lesson/${prev.id}`} className="group rounded-xl border border-ink-700 p-3.5 transition hover:border-ink-500 hover:bg-ink-850">
              <span className="flex items-center gap-1.5 text-xs text-ink-400">
                <ArrowLeft className="size-3.5" aria-hidden /> Previous
              </span>
              <span className="mt-0.5 block text-sm font-medium text-ink-100">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/lesson/${next.id}`} className="group rounded-xl border border-ink-700 p-3.5 text-right transition hover:border-ink-500 hover:bg-ink-850">
              <span className="flex items-center justify-end gap-1.5 text-xs text-ink-400">
                Next <ArrowRight className="size-3.5" aria-hidden />
              </span>
              <span className="mt-0.5 block text-sm font-medium text-ink-100">{next.title}</span>
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}

export function LessonMissing({ id, kind = "lesson" }: { id: string; kind?: string }) {
  return (
    <div className="grid min-h-full place-items-center px-6 py-16">
      <div className="max-w-md text-center">
        <p className="tnum font-mono text-sm text-rose-300">404 · {kind} not found</p>
        <h1 className="mt-2 text-xl font-semibold text-ink-50">There is no {kind} called &ldquo;{id}&rdquo;</h1>
        <p className="mt-2 text-sm text-ink-300">It may have been renamed. Pick one from the skill map.</p>
        <Link href="/" className="mt-5 inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-semibold text-ink-950">
          Back to the skill map
        </Link>
      </div>
    </div>
  );
}
