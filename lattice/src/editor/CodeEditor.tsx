import { useImperativeHandle, useMemo, useRef, type KeyboardEvent, type Ref } from "react";
import type { Lang } from "@/types";
import { LANG_META } from "@/types";
import { tokenize } from "./highlight";

export interface EditorHandle {
  focus(): void;
  jumpToLine(line: number): void;
}

export interface Marker {
  line: number;
  severity: "error" | "warning" | "info";
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  lang: Lang;
  onRun?: () => void;
  onSubmit?: () => void;
  markers?: Marker[];
  ariaLabel: string;
  ref?: Ref<EditorHandle>;
}

const LINE_H = 21;
const PAD_Y = 12;
const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'", "`": "`" };
const CLOSERS = new Set([")", "]", "}", '"', "'", "`"]);

function replaceRange(el: HTMLTextAreaElement, start: number, end: number, text: string, selStart?: number, selEnd?: number) {
  el.focus();
  el.setSelectionRange(start, end);
  const ok = typeof document.execCommand === "function" && document.execCommand("insertText", false, text);
  if (!ok) {
    el.setRangeText(text, start, end, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if (selStart !== undefined) el.setSelectionRange(selStart, selEnd ?? selStart);
}

export function CodeEditor({ value, onChange, lang, onRun, onSubmit, markers = [], ariaLabel, ref }: Props) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const escaped = useRef(false);
  const unit = LANG_META[lang].indent;

  const tokens = useMemo(() => tokenize(value, lang), [value, lang]);
  const lineCount = value.split("\n").length;
  const errLines = new Map<number, Marker["severity"]>();
  for (const m of markers) {
    const prev = errLines.get(m.line);
    if (!prev || m.severity === "error") errLines.set(m.line, m.severity);
  }

  useImperativeHandle(ref, () => ({
    focus: () => taRef.current?.focus(),
    jumpToLine: (line: number) => {
      const el = taRef.current;
      if (!el) return;
      const lines = el.value.split("\n");
      const ln = Math.min(Math.max(line, 1), lines.length);
      const pos = lines.slice(0, ln - 1).reduce((n, l) => n + l.length + 1, 0);
      el.focus();
      el.setSelectionRange(pos, pos + lines[ln - 1].length);
      scrollRef.current?.scrollTo({ top: Math.max(0, (ln - 4) * LINE_H), behavior: "smooth" });
    },
  }));

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    const { selectionStart: a, selectionEnd: b, value: v } = el;
    const mod = e.metaKey || e.ctrlKey;

    if (mod && e.key === "Enter") {
      e.preventDefault();
      if (e.shiftKey) onSubmit?.();
      else onRun?.();
      return;
    }
    if (e.key === "Escape") {
      escaped.current = true; // the next Tab leaves the editor (keyboard-trap escape hatch)
      return;
    }
    if (e.key === "Tab") {
      if (escaped.current) {
        escaped.current = false;
        return;
      }
      e.preventDefault();
      if (a === b && !e.shiftKey) {
        replaceRange(el, a, b, unit);
        return;
      }
      const ls = v.lastIndexOf("\n", a - 1) + 1;
      let le = b > a && v[b - 1] === "\n" ? b - 1 : v.indexOf("\n", b);
      if (le === -1) le = v.length;
      const lines = v.slice(ls, le).split("\n");
      if (!e.shiftKey) {
        replaceRange(el, ls, le, lines.map((l) => unit + l).join("\n"), a + unit.length, b + unit.length * lines.length);
      } else {
        let first = 0;
        let total = 0;
        const out = lines.map((l, i) => {
          const m = /^(?: {1,4}|\t)/.exec(l);
          const cut = m ? Math.min(m[0].length, unit.length) : 0;
          if (i === 0) first = cut;
          total += cut;
          return l.slice(cut);
        });
        replaceRange(el, ls, le, out.join("\n"), Math.max(ls, a - first), Math.max(ls, b - total));
      }
      return;
    }
    escaped.current = false;

    if (e.key === "Enter" && !mod && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const ls = v.lastIndexOf("\n", a - 1) + 1;
      const before = v.slice(ls, a);
      const indent = /^[ \t]*/.exec(before)![0];
      const last = before.trimEnd().slice(-1);
      const opener = "([{".includes(last) && last !== "";
      const extra = lang === "py" ? (last === ":" ? unit : "") : opener ? unit : "";
      const next = v[b];
      if (opener && next && ")]}".includes(next) && PAIRS[last] === next) {
        const ins = "\n" + indent + extra + "\n" + indent;
        replaceRange(el, a, b, ins, a + 1 + indent.length + extra.length);
      } else {
        replaceRange(el, a, b, "\n" + indent + extra);
      }
      return;
    }

    if (e.key === "Backspace" && a === b && a > 0 && !mod) {
      const p = v[a - 1];
      if (PAIRS[p] && PAIRS[p] === v[a]) {
        e.preventDefault();
        replaceRange(el, a - 1, a + 1, "");
        return;
      }
    }

    if (mod || e.altKey || e.key.length !== 1) return;
    const ch = e.key;
    if (a === b && CLOSERS.has(ch) && v[a] === ch) {
      e.preventDefault();
      el.setSelectionRange(a + 1, a + 1);
      return;
    }
    if (PAIRS[ch]) {
      if (ch === "'" && lang === "rs") return; // lifetimes
      const isQuote = ch === '"' || ch === "'" || ch === "`";
      const prev = v[a - 1] ?? "";
      const next = v[b] ?? "";
      if (a !== b) {
        e.preventDefault();
        replaceRange(el, a, b, ch + v.slice(a, b) + PAIRS[ch], a + 1, b + 1);
        return;
      }
      if (/[\w]/.test(next)) return;
      if (isQuote && /[\w]/.test(prev)) return;
      e.preventDefault();
      replaceRange(el, a, b, ch + PAIRS[ch], a + 1);
    }
  }

  const shared = "ed-text";
  return (
    <div className="relative flex h-full min-h-0 flex-col bg-ink-950">
      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-auto">
        <div className="relative flex min-h-full min-w-max">
          <div aria-hidden className="sticky left-0 z-10 shrink-0 select-none border-r border-ink-700 bg-ink-950 text-right font-mono text-[12px] tabular-nums text-ink-400" style={{ paddingTop: PAD_Y, paddingBottom: PAD_Y, lineHeight: LINE_H + "px", minWidth: 48 }}>
            {Array.from({ length: lineCount }, (_, i) => {
              const sev = errLines.get(i + 1);
              return (
                <div key={i} className={"flex items-center justify-end gap-1.5 pr-3 pl-2 " + (sev === "error" ? "text-rose-300" : sev === "warning" ? "text-amber-300" : "")} style={{ height: LINE_H }}>
                  {sev && <span className={"size-1.5 rounded-full " + (sev === "error" ? "bg-rose-400" : sev === "warning" ? "bg-amber-400" : "bg-sky-400")} />}
                  {i + 1}
                </div>
              );
            })}
          </div>
          <div className="relative flex-1">
            {[...errLines].map(([ln, sev]) => (
              <div key={ln} aria-hidden className={"pointer-events-none absolute inset-x-0 " + (sev === "error" ? "bg-rose-500/10 border-l-2 border-rose-400/70" : "bg-amber-400/10 border-l-2 border-amber-400/70")} style={{ top: PAD_Y + (ln - 1) * LINE_H, height: LINE_H }} />
            ))}
            <pre aria-hidden className={shared + " pointer-events-none m-0 text-ink-50"}>
              {tokens.map((t, i) => (t.cls ? <span key={i} className={t.cls}>{t.text}</span> : t.text))}
              {"\n"}
            </pre>
            <textarea
              ref={taRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              onBlur={() => (escaped.current = false)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              wrap="off"
              aria-label={ariaLabel}
              aria-describedby="editor-help"
              className={shared + " absolute inset-0 h-full w-full resize-none overflow-hidden border-0 bg-transparent text-transparent caret-white outline-none selection:bg-indigo-400/30"}
            />
          </div>
        </div>
      </div>
      <div id="editor-help" className="flex items-center justify-between gap-3 border-t border-ink-700 bg-ink-900 px-3 py-1 font-mono text-[11px] text-ink-300">
        <span className="truncate">
          <kbd className="kbd">Ctrl/⌘</kbd>+<kbd className="kbd">Enter</kbd> run · <kbd className="kbd">⇧</kbd>+submit · <kbd className="kbd">Esc</kbd> then <kbd className="kbd">Tab</kbd> leaves the editor
        </span>
        <span className="tabular-nums">{lineCount} lines</span>
      </div>
    </div>
  );
}
