import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

interface Props {
  direction: "horizontal" | "vertical";
  storageKey: string;
  initial?: number;
  min?: number;
  max?: number;
  first: ReactNode;
  second: ReactNode;
  label: string;
}

export function SplitPane({ direction, storageKey, initial = 0.5, min = 0.2, max = 0.8, first, second, label }: Props) {
  const [ratio, setRatio] = useState(() => {
    const v = Number(localStorage.getItem("split." + storageKey));
    return v >= min && v <= max ? v : initial;
  });
  const [dragging, setDragging] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const horizontal = direction === "horizontal";

  useEffect(() => {
    localStorage.setItem("split." + storageKey, String(ratio));
  }, [ratio, storageKey]);

  const move = useCallback(
    (e: PointerEvent) => {
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      const v = horizontal ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
      setRatio(Math.min(max, Math.max(min, v)));
    },
    [horizontal, min, max],
  );

  function onKey(e: KeyboardEvent) {
    const dec = horizontal ? "ArrowLeft" : "ArrowUp";
    const inc = horizontal ? "ArrowRight" : "ArrowDown";
    if (e.key === dec) setRatio((r) => Math.max(min, r - 0.03));
    else if (e.key === inc) setRatio((r) => Math.min(max, r + 0.03));
    else if (e.key === "Home") setRatio(min);
    else if (e.key === "End") setRatio(max);
    else if (e.key === "Enter") setRatio(initial);
    else return;
    e.preventDefault();
  }

  return (
    <div ref={box} className={"flex h-full min-h-0 w-full min-w-0 " + (horizontal ? "flex-row" : "flex-col") + (dragging ? " select-none" : "")}>
      <div className="min-h-0 min-w-0 overflow-hidden" style={{ flex: `0 0 ${ratio * 100}%`, pointerEvents: dragging ? "none" : undefined }}>
        {first}
      </div>
      <div
        role="separator"
        aria-label={label}
        aria-orientation={horizontal ? "vertical" : "horizontal"}
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={Math.round(min * 100)}
        aria-valuemax={Math.round(max * 100)}
        tabIndex={0}
        onKeyDown={onKey}
        onDoubleClick={() => setRatio(initial)}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => dragging && move(e)}
        onPointerUp={(e) => {
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
          setDragging(false);
        }}
        className={"group relative z-10 shrink-0 touch-none bg-ink-700 transition-colors hover:bg-indigo-400/70 focus-visible:bg-indigo-400 " + (dragging ? "bg-indigo-400 " : "") + (horizontal ? "w-px cursor-col-resize" : "h-px cursor-row-resize")}
      >
        <span className={"absolute " + (horizontal ? "-inset-x-1.5 inset-y-0" : "-inset-y-1.5 inset-x-0")} />
        <span className={"pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-400 group-hover:bg-indigo-200 " + (horizontal ? "h-8 w-[3px]" : "h-[3px] w-8")} />
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden" style={{ pointerEvents: dragging ? "none" : undefined }}>
        {second}
      </div>
    </div>
  );
}
