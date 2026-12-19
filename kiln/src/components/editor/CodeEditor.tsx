"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import type { ClipboardEvent, KeyboardEvent } from "react";
import { tokenize } from "@/lib/highlight";
import type { Language } from "@/lib/types";

const LINE_H = 22;
const PAD_Y = 12;
const INDENT = "  ";
const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = new Set([")", "]", "}"]);
const QUOTES = new Set(['"', "'", "`"]);

interface Props {
  value: string;
  onChange: (value: string) => void;
  language?: Language;
  onRun?: () => void;
  onSubmit?: () => void;
  readOnly?: boolean;
  errorLine?: number;
  ariaLabel: string;
  className?: string;
  autoFocus?: boolean;
  onCursor?: (line: number, col: number) => void;
}

/** Replace a range through the browser's edit pipeline so native undo/redo keeps working. */
function edit(ta: HTMLTextAreaElement, start: number, end: number, text: string, selStart?: number, selEnd?: number) {
  ta.focus();
  ta.setSelectionRange(start, end);
  let ok = false;
  try {
    ok = text === "" ? document.execCommand("delete") : document.execCommand("insertText", false, text);
  } catch {
    ok = false;
  }
  if (!ok || ta.value.slice(start, start + text.length) !== text) {
    ta.setRangeText(text, start, end, "end");
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const s = selStart ?? start + text.length;
  ta.setSelectionRange(s, selEnd ?? s);
}

export function CodeEditor({
  value,
  onChange,
  language = "javascript",
  onRun,
  onSubmit,
  readOnly,
  errorLine,
  ariaLabel,
  className = "",
  autoFocus,
  onCursor,
}: Props) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const trapTab = useRef(true);
  const [cursorLine, setCursorLine] = useState(1);
  const descId = useId();

  const tokens = useMemo(() => tokenize(value, language === "typescript"), [value, language]);
  const lineCount = useMemo(() => value.split("\n").length, [value]);

  const reportCursor = useCallback(
    (ta: HTMLTextAreaElement) => {
      const before = ta.value.slice(0, ta.selectionStart);
      const line = before.split("\n").length;
      const col = before.length - before.lastIndexOf("\n");
      setCursorLine(line);
      onCursor?.(line, col);
    },
    [onCursor],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (readOnly) return;
    const ta = e.currentTarget;
    const { selectionStart: s, selectionEnd: en, value: v } = ta;
    const mod = e.metaKey || e.ctrlKey;

    if (mod && e.key === "Enter") {
      e.preventDefault();
      if (e.shiftKey) onSubmit?.();
      else onRun?.();
      return;
    }
    if (e.key === "Escape") {
      trapTab.current = false;
      return;
    }
    if (e.key === "Tab" && !trapTab.current && !e.shiftKey) return; // Esc, Tab leaves the editor
    if (e.key !== "Shift") trapTab.current = true;

    const lineStart = v.lastIndexOf("\n", s - 1) + 1;

    if (e.key === "Tab" && !mod && !e.altKey) {
      e.preventDefault();
      const multi = v.slice(s, en).includes("\n");
      if (e.shiftKey || multi) {
        const lineEnd = en;
        const block = v.slice(lineStart, lineEnd);
        const lines = block.split("\n");
        let firstDelta = 0;
        const next = lines.map((ln, i) => {
          if (e.shiftKey) {
            const m = ln.match(/^ {1,2}|^\t/);
            const cut = m ? m[0].length : 0;
            if (i === 0) firstDelta = -cut;
            return ln.slice(cut);
          }
          if (i === 0) firstDelta = INDENT.length;
          return INDENT + ln;
        });
        const joined = next.join("\n");
        const delta = joined.length - block.length;
        edit(ta, lineStart, lineEnd, joined, Math.max(lineStart, s + firstDelta), en + delta);
      } else {
        edit(ta, s, en, INDENT);
      }
      return;
    }

    if (mod && e.key === "/") {
      e.preventDefault();
      const block = v.slice(lineStart, en);
      const lines = block.split("\n");
      const nonEmpty = lines.filter((l) => l.trim().length);
      const allCommented = nonEmpty.length > 0 && nonEmpty.every((l) => /^\s*\/\//.test(l));
      const minIndent = Math.min(...nonEmpty.map((l) => l.match(/^\s*/)![0].length), 1000);
      const next = lines.map((l) => {
        if (!l.trim().length) return l;
        if (allCommented) return l.replace(/^(\s*)\/\/ ?/, "$1");
        return l.slice(0, minIndent) + "// " + l.slice(minIndent);
      });
      const joined = next.join("\n");
      edit(ta, lineStart, en, joined, lineStart, lineStart + joined.length);
      return;
    }

    if (mod || e.altKey) return;

    if (e.key === "Enter") {
      e.preventDefault();
      const line = v.slice(lineStart, s);
      const indent = line.match(/^[ \t]*/)![0];
      const before = v[s - 1];
      const after = v[en];
      const trimmed = line.trimEnd();
      const last = trimmed[trimmed.length - 1];
      if (before && PAIRS[before] && after === PAIRS[before]) {
        const text = "\n" + indent + INDENT + "\n" + indent;
        edit(ta, s, en, text, s + 1 + indent.length + INDENT.length);
      } else if (last && PAIRS[last]) {
        edit(ta, s, en, "\n" + indent + INDENT);
      } else {
        edit(ta, s, en, "\n" + indent);
      }
      return;
    }

    if (e.key === "Backspace" && s === en && s > 0) {
      const a = v[s - 1];
      const b = v[s];
      if ((PAIRS[a] && PAIRS[a] === b) || (QUOTES.has(a) && a === b)) {
        e.preventDefault();
        edit(ta, s - 1, s + 1, "");
        return;
      }
    }

    if (e.key.length === 1) {
      const k = e.key;
      if (CLOSERS.has(k) || QUOTES.has(k)) {
        if (s === en && v[s] === k) {
          e.preventDefault();
          ta.setSelectionRange(s + 1, s + 1);
          return;
        }
      }
      if (k === "}" && s === en) {
        const lead = v.slice(lineStart, s);
        if (lead.length >= INDENT.length && lead.trim() === "") {
          e.preventDefault();
          edit(ta, s - INDENT.length, s, "}");
          return;
        }
      }
      if (PAIRS[k]) {
        e.preventDefault();
        const selected = v.slice(s, en);
        edit(ta, s, en, k + selected + PAIRS[k], s + 1, s + 1 + selected.length);
        return;
      }
      if (QUOTES.has(k)) {
        const prevCh = v[s - 1] ?? "";
        if (/[\w$]/.test(prevCh) && s === en) return; // apostrophes etc.
        e.preventDefault();
        const selected = v.slice(s, en);
        edit(ta, s, en, k + selected + k, s + 1, s + 1 + selected.length);
      }
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    // Normalise Windows newlines so line mapping in stack traces stays accurate.
    const text = e.clipboardData.getData("text/plain");
    if (text.includes("\r")) {
      e.preventDefault();
      const ta = e.currentTarget;
      edit(ta, ta.selectionStart, ta.selectionEnd, text.replace(/\r\n?/g, "\n"));
    }
  };

  return (
    <div className={`code-area relative flex min-h-0 flex-col bg-ink-900 ${className}`}>
      <div className="relative min-h-0 flex-1 overflow-auto" onClick={() => taRef.current?.focus()}>
        <div className="relative flex min-h-full w-max min-w-full">
          <div
            aria-hidden
            className="tnum sticky left-0 z-10 shrink-0 select-none border-r border-ink-700 bg-ink-900 pr-3 pl-3 text-right text-ink-500"
            style={{ paddingTop: PAD_Y, paddingBottom: PAD_Y }}
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div
                key={i}
                style={{ height: LINE_H }}
                className={
                  errorLine === i + 1
                    ? "font-semibold text-rose-400"
                    : cursorLine === i + 1
                      ? "text-ink-200"
                      : undefined
                }
              >
                {errorLine === i + 1 ? "●" : i + 1}
              </div>
            ))}
          </div>
          <div className="relative flex-1">
            {!readOnly && (
              <div
                aria-hidden
                className="pointer-events-none absolute right-0 left-0 bg-white/[0.035]"
                style={{ top: PAD_Y + (cursorLine - 1) * LINE_H, height: LINE_H }}
              />
            )}
            {errorLine ? (
              <div
                aria-hidden
                className="pointer-events-none absolute right-0 left-0 border-y border-rose-500/30 bg-rose-500/10"
                style={{ top: PAD_Y + (errorLine - 1) * LINE_H, height: LINE_H }}
              />
            ) : null}
            <pre
              aria-hidden
              className="m-0 min-w-max px-4 whitespace-pre"
              style={{ paddingTop: PAD_Y, paddingBottom: PAD_Y }}
            >
              {tokens.map((tk, i) => (
                <span key={i} className={`tok-${tk.t}`}>
                  {tk.text}
                </span>
              ))}
              {"\n"}
            </pre>
            <textarea
              ref={taRef}
              value={value}
              readOnly={readOnly}
              autoFocus={autoFocus}
              aria-label={ariaLabel}
              aria-describedby={descId}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              wrap="off"
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              onSelect={(e) => reportCursor(e.currentTarget)}
              onFocus={(e) => {
                trapTab.current = true;
                reportCursor(e.currentTarget);
              }}
              className="absolute inset-0 h-full w-full resize-none overflow-hidden border-0 bg-transparent px-4 whitespace-pre outline-none"
              style={{ paddingTop: PAD_Y, paddingBottom: PAD_Y }}
            />
          </div>
        </div>
      </div>
      <span id={descId} className="sr-only">
        Code editor. Press Escape then Tab to move focus out of the editor. Control or Command plus Enter runs the code.
      </span>
    </div>
  );
}
