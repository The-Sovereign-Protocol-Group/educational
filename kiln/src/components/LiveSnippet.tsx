"use client";

import { motion } from "framer-motion";
import { Check, Loader2, Play, RotateCcw, Terminal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { formatFrame, formatMs } from "@/lib/format";
import { useModKey } from "@/lib/hooks";
import { runCode } from "@/lib/runner";
import type { ConsoleEntry, RunOutcome } from "@/lib/types";

interface Props {
  title: string;
  caption?: string;
  code: string;
  onRan?: () => void;
}

/** An editable, runnable snippet embedded in a lesson. Runs in the same sandboxed worker as challenges. */
export function LiveSnippet({ title, caption, code: initial, onRan }: Props) {
  const [code, setCode] = useState(initial);
  const [status, setStatus] = useState<"idle" | "running" | "done">("idle");
  const [out, setOut] = useState<ConsoleEntry[]>([]);
  const [fatal, setFatal] = useState<RunOutcome["fatal"]>();
  const [ms, setMs] = useState(0);
  const [errorLine, setErrorLine] = useState<number>();
  const mod = useModKey();
  const token = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const lines = useMemo(() => code.split("\n").length, [code]);
  const height = Math.min(Math.max(lines, 5), 20) * 22 + 24;
  const edited = code !== initial;

  const run = async () => {
    if (status === "running") return;
    const t = ++token.current;
    const ac = new AbortController();
    abortRef.current = ac;
    setStatus("running");
    setErrorLine(undefined);
    setFatal(undefined);
    setOut([]);
    const res = await runCode({ code, language: "javascript", tests: [], timeoutMs: 2000, signal: ac.signal }, (e) => {
      if (e.type === "log" && t === token.current) setOut((o) => [...o, e.entry]);
    });
    if (t !== token.current) return;
    setOut(res.console);
    setFatal(res.fatal);
    setErrorLine(res.fatal?.line);
    setMs(res.totalMs);
    setStatus("done");
    onRan?.();
  };

  return (
    <figure className="overflow-hidden rounded-xl border border-ink-700 bg-ink-900">
      <figcaption className="flex items-center gap-2 border-b border-ink-700 bg-ink-850 px-3 py-2">
        <span className="size-1.5 rounded-full bg-accent" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink-100">{title}</span>
        {edited && <span className="rounded border border-ink-600 px-1.5 text-[10px] tracking-wide text-ink-300 uppercase">edited</span>}
        <button
          onClick={() => {
            setCode(initial);
            setErrorLine(undefined);
          }}
          disabled={!edited}
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-ink-300 transition hover:bg-ink-800 disabled:opacity-40"
        >
          <RotateCcw className="size-3.5" aria-hidden /> Reset
        </button>
        <button
          onClick={run}
          disabled={status === "running"}
          className="inline-flex h-7 items-center gap-1.5 rounded-md bg-accent px-2.5 text-xs font-semibold text-ink-950 transition hover:brightness-110 active:scale-[0.96] disabled:opacity-70"
        >
          {status === "running" ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Play className="size-3.5 fill-current" aria-hidden />}
          Run
          <span className="hidden gap-0.5 sm:inline-flex">
            <kbd className="kbd !border-ink-950/30 !bg-ink-950/10 !text-ink-950/80">{mod}↵</kbd>
          </span>
        </button>
      </figcaption>
      {caption && <p className="border-b border-ink-800 bg-ink-900 px-3.5 py-2 text-[12.5px] text-ink-300">{caption}</p>}
      <div style={{ height }}>
        <CodeEditor
          value={code}
          onChange={(v) => {
            setCode(v);
            setErrorLine(undefined);
          }}
          onRun={run}
          onSubmit={run}
          errorLine={errorLine}
          ariaLabel={`Editable example: ${title}`}
          className="h-full"
        />
      </div>
      <div className="border-t border-ink-700 bg-ink-950" aria-live="polite">
        <div className="flex items-center gap-2 px-3 py-1.5 text-[11px] text-ink-400">
          <Terminal className="size-3" aria-hidden /> Output
          {status === "done" && (
            <span className="tnum ml-auto flex items-center gap-1.5">
              {!fatal && <Check className="size-3 text-emerald-400" aria-hidden />}
              {formatMs(ms)}
            </span>
          )}
        </div>
        <motion.div layout className="max-h-56 overflow-y-auto px-3 pb-2.5 font-mono text-[12.5px] leading-relaxed">
          {status === "idle" && <p className="py-1 text-ink-500">Press Run, or edit the code first and see what changes.</p>}
          {status !== "idle" && out.length === 0 && !fatal && status === "done" && (
            <p className="py-1 text-ink-500">Ran with no output. Add a console.log to see values.</p>
          )}
          {out.map((e) => (
            <div
              key={e.id}
              className={`whitespace-pre-wrap break-all ${e.level === "error" ? "text-rose-300" : e.level === "warn" ? "text-amber-200" : "text-ink-100"}`}
            >
              <span className="mr-2 text-ink-600 select-none">›</span>
              {e.text}
            </div>
          ))}
          {fatal && (
            <div role="alert" className="mt-1.5 rounded-md border border-rose-400/25 bg-rose-400/[0.06] p-2.5 text-rose-100">
              <div className="font-semibold">
                {fatal.name}: <span className="font-normal">{fatal.message}</span>
              </div>
              {fatal.frames.map((f, i) => (
                <div key={i} className="text-ink-400">
                  {"  "}
                  {formatFrame(f, "snippet")}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </figure>
  );
}
