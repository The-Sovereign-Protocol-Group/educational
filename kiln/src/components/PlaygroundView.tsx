"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChallengeWorkspace } from "@/components/ChallengeWorkspace";
import { LessonMissing } from "@/components/LessonView";
import { getModule, modules, neighbours } from "@/lib/curriculum";
import { useStore } from "@/lib/store";

export function PlaygroundView({ moduleId }: { moduleId: string }) {
  const m = getModule(moduleId);
  const router = useRouter();
  const store = useStore();
  if (!m) return <LessonMissing id={moduleId} kind="challenge" />;
  const { next } = neighbours(m.id);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b border-ink-700 bg-ink-900 px-3 py-1.5 sm:px-4">
        <label className="relative flex min-w-0 items-center">
          <span className="sr-only">Choose a challenge</span>
          <select
            value={m.id}
            onChange={(e) => router.push(`/playground/${e.target.value}`)}
            className="h-8 max-w-[60vw] cursor-pointer appearance-none truncate rounded-md border border-ink-700 bg-ink-850 pr-8 pl-3 text-[13px] font-medium text-ink-100 hover:border-ink-500"
          >
            {modules.map((x) => (
              <option key={x.id} value={x.id}>
                {store.progress[x.id]?.challengeCompleted ? "✓ " : ""}
                {x.tier.slice(0, 1).toUpperCase() + x.tier.slice(1)} · {x.challenge.title}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 size-4 text-ink-400" aria-hidden />
        </label>
        <Link href={`/lesson/${m.id}`} className="hidden text-[13px] text-ink-300 hover:text-accent sm:inline">
          Lesson: {m.title}
        </Link>
        <span className="tnum ml-auto hidden text-xs text-ink-400 md:inline">
          {store.progress[m.id]?.bestTotal ? `Best ${store.progress[m.id].bestPassed}/${store.progress[m.id].bestTotal}` : "No submission yet"}
        </span>
      </div>
      <div className="min-h-0 flex-1">
        <ChallengeWorkspace
          key={m.id}
          challenge={m.challenge}
          moduleId={m.id}
          tier={m.tier}
          mode="practice"
          lessonHref={`/lesson/${m.id}`}
          nextHref={next ? `/lesson/${next.id}` : "/"}
          nextLabel={next ? `Next lesson: ${next.title}` : "Back to skill map"}
        />
      </div>
    </div>
  );
}
