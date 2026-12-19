"use client";

import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Check, Clock, Code2, Flame, Gauge, History, Lock, XCircle } from "lucide-react";
import Link from "next/link";
import { TierBadge } from "@/components/ui/TierBadge";
import { getModule, isModuleDone, moduleCompletion, modules, modulesByTier, nextModule, tiers } from "@/lib/curriculum";
import { formatMs, timeAgo } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { CurriculumModule, ModuleProgress } from "@/lib/types";

const spring = { type: "spring", stiffness: 260, damping: 28 } as const;

function Ring({ value, size = 44, children }: { value: number; size?: number; children?: React.ReactNode }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={3} className="stroke-ink-700" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={3}
          strokeLinecap="round"
          className="stroke-accent"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value) }}
          transition={spring}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center">{children}</span>
    </span>
  );
}

function ModuleCard({ m, progress, index }: { m: CurriculumModule; progress: Record<string, ModuleProgress>; index: number }) {
  const p: ModuleProgress | undefined = progress[m.id];
  const done = isModuleDone(p);
  const comp = moduleCompletion(p);
  const unmet = m.prerequisites
    .map((id) => getModule(id))
    .filter((x): x is CurriculumModule => !!x && !isModuleDone(progress[x.id]));
  return (
    <motion.li
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring, delay: 0.05 * index }}
      className="relative pl-9"
    >
      <span
        aria-hidden
        className={`absolute top-3 left-0 grid size-6 place-items-center rounded-full border text-[11px] font-semibold ${
          done ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300" : comp > 0 ? "border-accent/50 bg-accent/10 text-accent" : "border-ink-600 bg-ink-850 text-ink-300"
        }`}
      >
        {done ? <Check className="size-3.5" /> : m.order}
      </span>
      <article className="group rounded-xl border border-ink-700 bg-ink-850 p-4 transition-colors hover:border-ink-500">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-semibold tracking-tight text-ink-50">{m.title}</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-300">{m.summary}</p>
          </div>
          <span className="tnum inline-flex shrink-0 items-center gap-1 text-xs text-ink-400" title="Estimated time">
            <Clock className="size-3" aria-hidden /> {m.minutes}m
          </span>
        </div>

        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Topics">
          {m.topics.map((t) => (
            <li key={t} className="rounded-md border border-ink-700 bg-ink-800 px-2 py-0.5 text-[11.5px] text-ink-200">
              {t}
            </li>
          ))}
        </ul>

        {unmet.length > 0 && (
          <p className="mt-3 flex items-start gap-1.5 text-xs text-amber-200/90">
            <Lock className="mt-0.5 size-3 shrink-0" aria-hidden />
            <span>
              Builds on {unmet.map((u) => u.title).join(", ")}. You can start anyway; hints and lessons are always open.
            </span>
          </p>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <Link
            href={`/lesson/${m.id}`}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition active:scale-[0.97] ${
              p?.lessonCompleted ? "border border-ink-600 text-ink-200 hover:bg-ink-800" : "bg-accent text-ink-950 hover:brightness-110"
            }`}
          >
            <BookOpen className="size-3.5" aria-hidden />
            {p?.lessonCompleted ? "Review lesson" : "Start lesson"}
            {p?.lessonCompleted && <Check className="size-3.5 text-emerald-400" aria-label="completed" />}
          </Link>
          <Link
            href={`/playground/${m.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-ink-600 px-3 text-[13px] font-medium text-ink-100 transition hover:bg-ink-800 active:scale-[0.97]"
          >
            <Code2 className="size-3.5" aria-hidden />
            Challenge
            {p?.challengeCompleted ? (
              <Check className="size-3.5 text-emerald-400" aria-label="passed" />
            ) : p && p.bestTotal > 0 ? (
              <span className="tnum text-xs text-amber-300">
                {p.bestPassed}/{p.bestTotal}
              </span>
            ) : null}
          </Link>
          {p && p.hintsUsed > 0 && !p.challengeCompleted && (
            <span className="tnum ml-auto text-[11px] text-ink-400">{p.hintsUsed}/3 hints opened</span>
          )}
        </div>
      </article>
    </motion.li>
  );
}

export function SkillMap() {
  const store = useStore();
  const progress = store.progress;
  const next = nextModule(progress);
  const doneCount = modules.filter((m) => isModuleDone(progress[m.id])).length;
  const overall = modules.reduce((s, m) => s + moduleCompletion(progress[m.id]), 0) / modules.length;
  const lastAssessment = store.assessments[0];
  const recent = store.submissions.slice(0, 6);
  const streakish = store.submissions.filter((s) => s.passed && s.kind === "submit").length;

  return (
    <div className="dot-grid min-h-full">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        {/* Control strip */}
        <section aria-label="Where you are" className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="relative overflow-hidden rounded-2xl border border-ink-700 bg-ink-900 p-5">
            <div className="flex items-start gap-4">
              <Ring value={overall} size={56}>
                <span className="tnum text-[13px] font-semibold text-ink-50">{Math.round(overall * 100)}%</span>
              </Ring>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium tracking-wide text-ink-400 uppercase">
                  {next ? (doneCount === 0 && !Object.keys(progress).length ? "Start here" : "Up next") : "Curriculum complete"}
                </p>
                <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink-50">
                  {next ? next.title : "You have finished every module"}
                </h1>
                <p className="mt-1 max-w-xl text-[13.5px] leading-relaxed text-ink-300">
                  {next
                    ? next.summary
                    : "Retake the skill test to measure your growth, or revisit any lesson. Everything stays open."}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {next && (
                <>
                  <Link
                    href={progress[next.id]?.lessonCompleted ? `/playground/${next.id}` : `/lesson/${next.id}`}
                    className="inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-semibold text-ink-950 transition hover:brightness-110 active:scale-[0.97]"
                  >
                    {progress[next.id]?.lessonCompleted ? "Open challenge" : Object.keys(progress).length ? "Continue" : "Start the first lesson"}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link
                    href={`/playground/${next.id}`}
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-ink-600 px-3.5 text-sm font-medium text-ink-100 transition hover:bg-ink-800"
                  >
                    <Code2 className="size-4" aria-hidden /> Jump to challenge
                  </Link>
                </>
              )}
              <span className="tnum ml-auto flex items-center gap-1.5 text-xs text-ink-400">
                <Flame className="size-3.5 text-amber-300" aria-hidden /> {streakish} challenge{streakish === 1 ? "" : "s"} passed ·{" "}
                {doneCount}/{modules.length} modules done
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-ink-700 bg-ink-900 p-5">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-ink-400 uppercase">
              <Gauge className="size-3.5" aria-hidden /> Skill test
            </div>
            {lastAssessment ? (
              <div className="mt-2 flex items-center gap-4">
                <Ring value={lastAssessment.score / 100} size={52}>
                  <span className="tnum text-[13px] font-semibold text-ink-50">{lastAssessment.score}</span>
                </Ring>
                <div className="min-w-0 text-[13px] text-ink-300">
                  <p className="text-ink-100">
                    Placement: <span className="font-semibold capitalize">{lastAssessment.level}</span>
                  </p>
                  <p className="truncate">Next: {getModule(lastAssessment.recommendedModuleId)?.title}</p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-300">
                A 30-minute timed placement across all three tiers. Scores correctness, edge-case coverage and speed, then points you to the exact lesson to take next.
              </p>
            )}
            <Link
              href="/assessment"
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-md border border-ink-600 px-3.5 text-sm font-medium text-ink-100 transition hover:bg-ink-800 active:scale-[0.97]"
            >
              {lastAssessment ? "Retake the test" : "Take the placement test"} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>

        {/* Tier lanes */}
        <section aria-label="Skill map" className="grid gap-6 lg:grid-cols-3">
          {tiers.map((tier, ti) => {
            const list = modulesByTier(tier.id);
            const laneDone = list.filter((m) => isModuleDone(progress[m.id])).length;
            const laneProg = list.reduce((s, m) => s + moduleCompletion(progress[m.id]), 0) / list.length;
            return (
              <div key={tier.id} className="min-w-0">
                <div className="mb-3 flex items-center gap-3">
                  <TierBadge tier={tier.id} />
                  <span className="truncate text-[13px] text-ink-300">{tier.blurb}</span>
                  <span className="tnum ml-auto text-xs text-ink-400">
                    {laneDone}/{list.length}
                  </span>
                </div>
                <div className="mb-4 h-1 overflow-hidden rounded-full bg-ink-700" role="progressbar" aria-valuenow={Math.round(laneProg * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${tier.label} progress`}>
                  <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${laneProg * 100}%` }} transition={spring} />
                </div>
                <div className="relative">
                  <span aria-hidden className="absolute top-4 bottom-4 left-3 w-px bg-ink-700" />
                  <ol className="space-y-3">
                    {list.map((m, i) => (
                      <ModuleCard key={m.id} m={m} progress={progress} index={ti * 2 + i} />
                    ))}
                  </ol>
                </div>
              </div>
            );
          })}
        </section>

        {/* Activity */}
        <section aria-label="Recent submissions" className="rounded-2xl border border-ink-700 bg-ink-900">
          <div className="flex items-center gap-2 border-b border-ink-700 px-5 py-3 text-sm font-medium text-ink-100">
            <History className="size-4 text-ink-400" aria-hidden /> Recent runs
          </div>
          {recent.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm font-medium text-ink-100">No runs yet</p>
              <p className="mt-1 text-[13px] text-ink-400">
                Open any challenge and press <kbd className="kbd">Ctrl/⌘</kbd> <kbd className="kbd">↵</kbd>. Your history appears here, and it syncs when you are online.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-ink-800">
              {recent.map((s) => (
                <li key={s.id}>
                  <Link href={`/playground/${s.moduleId}`} className="flex items-center gap-3 px-5 py-2.5 text-[13px] transition hover:bg-ink-850">
                    {s.passed ? <Check className="size-4 text-emerald-400" aria-label="Passed" /> : <XCircle className="size-4 text-rose-400" aria-label="Failed" />}
                    <span className="min-w-0 flex-1 truncate text-ink-100">{getModule(s.moduleId)?.title ?? s.moduleId}</span>
                    <span className="hidden rounded border border-ink-700 px-1.5 text-[11px] text-ink-300 sm:inline">{s.kind}</span>
                    <span className="hidden text-xs text-ink-400 sm:inline">{s.language === "typescript" ? "TS" : "JS"}</span>
                    <span className="tnum w-14 text-right text-ink-200">
                      {s.passedCount}/{s.totalCount}
                    </span>
                    <span className="tnum hidden w-20 text-right text-xs text-ink-400 md:inline">{formatMs(s.durationMs)}</span>
                    <span className="w-16 text-right text-xs text-ink-400">{timeAgo(s.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
