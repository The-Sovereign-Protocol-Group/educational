"use client";

import { useCallback, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";

interface Props {
  direction: "horizontal" | "vertical";
  first: ReactNode;
  second: ReactNode;
  initial?: number;
  min?: number;
  max?: number;
  label: string;
  className?: string;
}

/** Resizable two-pane split. Pointer drag, arrow keys, Home/End and double-click to reset. */
export function SplitPane({ direction, first, second, initial = 0.5, min = 0.2, max = 0.8, label, className = "" }: Props) {
  const [ratio, setRatio] = useState(initial);
  const [dragging, setDragging] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const horizontal = direction === "horizontal";
  const clamp = useCallback((v: number) => Math.min(max, Math.max(min, v)), [min, max]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || !box.current) return;
    const r = box.current.getBoundingClientRect();
    setRatio(clamp(horizontal ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height));
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.1 : 0.03;
    const dec = horizontal ? "ArrowLeft" : "ArrowUp";
    const inc = horizontal ? "ArrowRight" : "ArrowDown";
    if (e.key === dec) setRatio((r) => clamp(r - step));
    else if (e.key === inc) setRatio((r) => clamp(r + step));
    else if (e.key === "Home") setRatio(min);
    else if (e.key === "End") setRatio(max);
    else if (e.key === "Enter") setRatio(initial);
    else return;
    e.preventDefault();
  };

  return (
    <div ref={box} className={`flex min-h-0 min-w-0 ${horizontal ? "flex-row" : "flex-col"} ${className}`}>
      <div className="min-h-0 min-w-0 overflow-hidden" style={{ flexBasis: `${ratio * 100}%`, flexGrow: 0, flexShrink: 0 }}>
        {first}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={label}
        aria-orientation={horizontal ? "vertical" : "horizontal"}
        aria-valuemin={Math.round(min * 100)}
        aria-valuemax={Math.round(max * 100)}
        aria-valuenow={Math.round(ratio * 100)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={onMove}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onDoubleClick={() => setRatio(initial)}
        onKeyDown={onKey}
        className={`group relative z-10 shrink-0 touch-none ${
          horizontal ? "w-px cursor-col-resize bg-ink-700" : "h-px cursor-row-resize bg-ink-700"
        } ${dragging ? "!bg-accent" : "hover:bg-accent/70 focus-visible:bg-accent"}`}
      >
        <span
          className={`absolute ${horizontal ? "top-0 -left-1.5 h-full w-3" : "-top-1.5 left-0 h-3 w-full"}`}
          aria-hidden
        />
        <span
          aria-hidden
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-500 transition-colors group-hover:bg-accent ${
            horizontal ? "h-8 w-1" : "h-1 w-8"
          } ${dragging ? "!bg-accent" : ""}`}
        />
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">{second}</div>
    </div>
  );
}
