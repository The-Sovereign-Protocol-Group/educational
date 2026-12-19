"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Copy, Lightbulb, Lock } from "lucide-react";
import { useState } from "react";
import { Rich } from "@/components/ui/Rich";
import { CodeBlock } from "@/components/CodeBlock";
import type { Hint } from "@/lib/types";

interface Props {
  hints: readonly Hint[];
  revealed: number;
  onReveal: (count: number) => void;
}

const LABELS = ["Concept", "Structure", "Solution"];

export function HintDrawer({ hints, revealed, onReveal }: Props) {
  const [open, setOpen] = useState(revealed > 0);
  const [copied, setCopied] = useState(false);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <section aria-label="Progressive hints" className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04]">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left"
      >
        <Lightbulb className="size-4 text-amber-300" aria-hidden />
        <span className="text-sm font-semibold text-amber-100">Hints</span>
        <span className="tnum ml-1 rounded-full border border-amber-300/20 px-2 py-px text-[11px] text-amber-200/80">
          {revealed}/{hints.length} revealed
        </span>
        <span className="ml-auto flex items-center gap-1" aria-hidden>
          {hints.map((_, i) => (
            <span key={i} className={`h-1.5 w-5 rounded-full ${i < revealed ? "bg-amber-300" : "bg-ink-600"}`} />
          ))}
        </span>
        <ChevronDown className={`size-4 text-ink-300 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 40 }}
            className="overflow-hidden"
          >
            <ol className="space-y-2 px-3.5 pb-3.5">
              {hints.map((h, i) => {
                const unlocked = i < revealed;
                const isNext = i === revealed;
                return (
                  <li key={h.title} className={`rounded-lg border ${unlocked ? "border-amber-300/25 bg-ink-900/60" : "border-ink-700 bg-ink-900/30"}`}>
                    <div className="flex items-center gap-2 px-3 py-2">
                      <span className={`tnum grid size-5 place-items-center rounded-full text-[11px] font-semibold ${unlocked ? "bg-amber-300 text-ink-950" : "bg-ink-700 text-ink-300"}`}>
                        {i + 1}
                      </span>
                      <span className={`text-[13px] font-medium ${unlocked ? "text-ink-50" : "text-ink-400"}`}>{h.title}</span>
                      <span className="ml-auto text-[11px] text-ink-400">{LABELS[i]}</span>
                      {!unlocked && <Lock className="size-3.5 text-ink-500" aria-hidden />}
                    </div>
                    <AnimatePresence initial={false}>
                      {unlocked && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          transition={{ type: "spring", stiffness: 420, damping: 40 }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-2.5 px-3 pb-3 text-[13px] leading-relaxed text-ink-200">
                            <p>
                              <Rich text={h.body} />
                            </p>
                            {h.code && (
                              <div className="relative">
                                <CodeBlock code={h.code} />
                                <button
                                  onClick={() => copy(h.code!)}
                                  className="absolute top-2 right-2 inline-flex items-center gap-1 rounded border border-ink-600 bg-ink-800 px-1.5 py-0.5 text-[11px] text-ink-200 hover:bg-ink-700"
                                  aria-label="Copy solution"
                                >
                                  {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                                  {copied ? "Copied" : "Copy"}
                                </button>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    {isNext && (
                      <div className="px-3 pb-3">
                        <button
                          onClick={() => onReveal(i + 1)}
                          className="w-full rounded-md border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-[13px] font-medium text-amber-100 transition hover:bg-amber-300/20 active:scale-[0.99]"
                        >
                          Reveal hint {i + 1} of {hints.length}
                          {i === hints.length - 1 ? " (full solution)" : ""}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
