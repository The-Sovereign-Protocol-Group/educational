import { createContext, useCallback, useContext, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Loader2 } from "lucide-react";
import type { Lang, Tier } from "@/types";
import { LANGS, LANG_META, TIER_META } from "@/types";
import { tokenize } from "@/editor/highlight";

export function LangBadge({ lang, long = false, className = "" }: { lang: Lang; long?: boolean; className?: string }) {
  const m = LANG_META[lang];
  return (
    <span className={"inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none " + className} style={{ color: m.color, borderColor: m.color + "44", background: m.color + "14" }}>
      {long ? m.label : m.short}
    </span>
  );
}

export function TierPill({ tier }: { tier: Tier }) {
  const m = TIER_META[tier];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-ink-600 bg-ink-800 px-2 py-0.5 text-[11px] font-medium text-ink-100">
      <span className="size-1.5 rounded-full" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

export function ProgressRing({ value, size = 44, stroke = 4, color = "#34d399", children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(value * 100)}% complete`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-ink-700)" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, value))) }} transition={{ type: "spring", stiffness: 90, damping: 18 }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center font-mono text-[11px] tabular-nums text-ink-100">{children ?? Math.round(value * 100)}</div>
    </div>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <Loader2 className={className + " animate-spin"} aria-hidden />;
}

/** Tiny inline formatter: `code`, **bold**, *italic* */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("`") && p.endsWith("`") && p.length > 2) return <code key={i} className="inline-code">{p.slice(1, -1)}</code>;
        if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={i} className="font-semibold text-ink-50">{p.slice(2, -2)}</strong>;
        if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid place-items-center px-6 py-10 text-center">
      <div className="mb-3 grid size-11 place-items-center rounded-xl border border-ink-600 bg-ink-800 text-ink-200">{icon}</div>
      <h3 className="text-sm font-semibold text-ink-50">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-300">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LangSwitch({ value, onChange, disabled = false, compact = false }: { value: Lang; onChange: (l: Lang) => void; disabled?: boolean; compact?: boolean }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  function onKey(e: KeyboardEvent) {
    const i = LANGS.indexOf(value);
    let n = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % LANGS.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i + LANGS.length - 1) % LANGS.length;
    if (n >= 0) {
      e.preventDefault();
      onChange(LANGS[n]);
      refs.current[LANGS[n]]?.focus();
    }
  }
  return (
    <div role="radiogroup" aria-label="Programming language" onKeyDown={onKey} className="inline-flex rounded-lg border border-ink-600 bg-ink-850 p-0.5">
      {LANGS.map((l) => {
        const active = l === value;
        const m = LANG_META[l];
        return (
          <button key={l} ref={(el) => void (refs.current[l] = el)} role="radio" aria-checked={active} tabIndex={active ? 0 : -1} disabled={disabled} onClick={() => onChange(l)} title={m.label} className={"relative rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors disabled:opacity-50 " + (compact ? "" : "sm:px-3 ") + (active ? "text-ink-950" : "text-ink-200 hover:text-ink-50")}>
            {active && <motion.span layoutId={"lang-pill-" + (compact ? "c" : "f")} className="absolute inset-0 rounded-md" style={{ background: m.color }} transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
            <span className="relative">{m.short}</span>
          </button>
        );
      })}
    </div>
  );
}

export function CodeBlock({ code, lang, className = "", maxHeight, title }: { code: string; lang: Lang; className?: string; maxHeight?: number; title?: string }) {
  const [copied, setCopied] = useState(false);
  const tokens = tokenize(code, lang);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard unavailable */
    }
  }
  return (
    <div className={"group relative overflow-hidden rounded-lg border border-ink-700 bg-ink-950 " + className}>
      <div className="flex items-center justify-between border-b border-ink-700 bg-ink-900 px-3 py-1">
        <span className="flex items-center gap-2 font-mono text-[11px] text-ink-300">
          <LangBadge lang={lang} />
          {title}
        </span>
        <button onClick={copy} className="flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-ink-300 hover:bg-ink-700 hover:text-ink-50" aria-label="Copy code">
          {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="m-0 overflow-auto p-3 font-mono text-[12.5px] leading-[1.65] text-ink-50" style={{ maxHeight }} tabIndex={0}>
        <code>{tokens.map((t, i) => (t.cls ? <span key={i} className={t.cls}>{t.text}</span> : t.text))}</code>
      </pre>
    </div>
  );
}

/* ---------- toast ---------- */
const ToastCtx = createContext<(m: string, tone?: "ok" | "warn" | "err") => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; m: string; tone: string }[]>([]);
  const idRef = useRef(0);
  const push = useCallback((m: string, tone: "ok" | "warn" | "err" = "ok") => {
    const id = ++idRef.current;
    setItems((x) => [...x.slice(-2), { id, m, tone }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-16 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {items.map((i) => (
          <motion.div key={i.id} initial={{ y: 16, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 30 }} className={"pointer-events-auto max-w-md rounded-lg border px-3.5 py-2 text-[13px] shadow-2xl " + (i.tone === "err" ? "border-rose-500/40 bg-rose-950 text-rose-100" : i.tone === "warn" ? "border-amber-500/40 bg-amber-950 text-amber-100" : "border-ink-500 bg-ink-800 text-ink-50")}>
            {i.m}
          </motion.div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const btn = {
  base: "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
  primary: "bg-ink-50 text-ink-950 hover:bg-white shadow-[0_0_0_1px_rgba(255,255,255,.1)]",
  success: "bg-emerald-400 text-emerald-950 hover:bg-emerald-300",
  ghost: "border border-ink-600 bg-ink-800 text-ink-100 hover:border-ink-400 hover:bg-ink-700",
  quiet: "text-ink-200 hover:bg-ink-800 hover:text-ink-50",
};
