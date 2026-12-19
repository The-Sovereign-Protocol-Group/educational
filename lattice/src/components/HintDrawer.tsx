import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Lightbulb, Lock } from "lucide-react";
import type { Challenge, Lang } from "@/types";
import { LANG_META } from "@/types";
import { CodeBlock, Inline, btn } from "./ui";

interface Props {
  challenge: Challenge;
  lang: Lang;
  level: number;
  onReveal: (level: number) => void;
  penaltyNote?: string;
}

const STEPS = [
  { n: 1, title: "Conceptual nudge", sub: "A question to point your thinking" },
  { n: 2, title: "Structural clue", sub: "The shape of the algorithm" },
  { n: 3, title: "Annotated solution", sub: "Full code, every line explained" },
];

export function HintDrawer({ challenge, lang, level, onReveal, penaltyNote }: Props) {
  const [open, setOpen] = useState(level > 0);
  const [confirm, setConfirm] = useState(false);
  const next = level + 1;

  function reveal() {
    if (next === 3 && !confirm) {
      setConfirm(true);
      return;
    }
    setConfirm(false);
    onReveal(next);
  }

  return (
    <section className="rounded-xl border border-amber-400/25 bg-amber-400/[0.04]" aria-label="Progressive hints">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left">
        <Lightbulb className="size-4 text-amber-300" />
        <span className="text-[13px] font-semibold text-amber-100">Adaptive hints</span>
        <span className="ml-1 flex gap-1" aria-hidden>
          {[1, 2, 3].map((i) => (
            <span key={i} className={"size-1.5 rounded-full " + (i <= level ? "bg-amber-300" : "bg-ink-500")} />
          ))}
        </span>
        <span className="ml-auto font-mono text-[11px] tabular-nums text-ink-300">{level}/3 revealed</span>
        <ChevronDown className={"size-4 text-ink-300 transition-transform " + (open ? "rotate-180" : "")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 34 }} className="overflow-hidden">
            <ol className="space-y-2 px-3.5 pb-3.5">
              {STEPS.map((s) => {
                const shown = level >= s.n;
                return (
                  <li key={s.n} className={"rounded-lg border px-3 py-2 " + (shown ? "border-amber-400/30 bg-ink-900" : "border-ink-700 bg-ink-900/50")}>
                    <div className="flex items-center gap-2 text-[12px]">
                      <span className={"grid size-5 place-items-center rounded-full font-mono text-[11px] font-bold " + (shown ? "bg-amber-300 text-amber-950" : "bg-ink-700 text-ink-300")}>{shown ? s.n : <Lock className="size-3" />}</span>
                      <span className={shown ? "font-semibold text-ink-50" : "text-ink-300"}>{s.title}</span>
                      <span className="hidden text-ink-400 sm:inline">· {s.sub}</span>
                    </div>
                    {shown && (
                      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-[13px] leading-relaxed text-ink-100">
                        {s.n === 1 && <Inline text={challenge.hints.nudge} />}
                        {s.n === 2 && <Inline text={challenge.hints.clue} />}
                        {s.n === 3 && (
                          <div className="space-y-2">
                            <CodeBlock code={challenge.solutions[lang]} lang={lang} title={`solution.${LANG_META[lang].ext}`} />
                            <p className="text-[12px] text-ink-300">
                              Complexity: time <span className="font-mono text-amber-200">{challenge.bigO.time}</span>, space <span className="font-mono text-amber-200">{challenge.bigO.space}</span>. Retype it from memory tomorrow — that is where learning sticks.
                            </p>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </li>
                );
              })}
            </ol>
            {level < 3 && (
              <div className="flex flex-wrap items-center gap-2 px-3.5 pb-3.5">
                <button onClick={reveal} className={btn.base + " " + (confirm ? "bg-amber-300 text-amber-950 hover:bg-amber-200" : btn.ghost)}>
                  {confirm ? "Yes, show the full solution" : `Reveal hint ${next} · ${STEPS[next - 1].title.toLowerCase()}`}
                </button>
                {confirm && (
                  <button onClick={() => setConfirm(false)} className={btn.base + " " + btn.quiet}>
                    Keep trying
                  </button>
                )}
                {penaltyNote && <span className="text-[11px] text-ink-400">{penaltyNote}</span>}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
