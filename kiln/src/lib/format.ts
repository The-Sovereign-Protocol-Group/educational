import type { RunError, StackFrame } from "@/lib/types";

/** Common prefix/suffix diff: returns the differing middle of each string. */
export function diffStrings(a: string, b: string): { a: [string, string, string]; b: [string, string, string] } {
  let p = 0;
  const max = Math.min(a.length, b.length);
  while (p < max && a[p] === b[p]) p++;
  let s = 0;
  while (s < max - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  return {
    a: [a.slice(0, p), a.slice(p, a.length - s), a.slice(a.length - s)],
    b: [b.slice(0, p), b.slice(p, b.length - s), b.slice(b.length - s)],
  };
}

export function formatMs(ms: number): string {
  if (ms < 0.05) return "<0.1 ms";
  if (ms < 10) return `${ms.toFixed(2)} ms`;
  if (ms < 1000) return `${ms.toFixed(1)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatFrame(f: StackFrame, file = "solution"): string {
  return `at ${f.fn} (${file}:${f.line}:${f.col})`;
}

export function formatError(e: RunError): string {
  return [`${e.name}: ${e.message}`, ...e.frames.map((f) => "    " + formatFrame(f))].join("\n");
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function timeAgo(ts: number): string {
  const d = Math.max(0, Date.now() - ts) / 1000;
  if (d < 45) return "just now";
  if (d < 3600) return `${Math.round(d / 60)}m ago`;
  if (d < 86400) return `${Math.round(d / 3600)}h ago`;
  return `${Math.round(d / 86400)}d ago`;
}

export const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
