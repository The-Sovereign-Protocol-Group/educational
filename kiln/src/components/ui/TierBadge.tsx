import type { Tier } from "@/lib/types";

const LEVEL: Record<Tier, number> = { basic: 1, intermediate: 2, advanced: 3 };
export const TIER_LABEL: Record<Tier, string> = { basic: "Basic", intermediate: "Intermediate", advanced: "Advanced" };

/** Tier is conveyed by bar count + label (not color), keeping color free for pass/hint/error semantics. */
export function TierBadge({ tier, className = "" }: { tier: Tier; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-ink-600 bg-ink-800 px-2 py-0.5 text-[11px] font-medium text-ink-200 ${className}`}
    >
      <span className="flex items-end gap-px" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className={`w-[3px] rounded-[1px] ${i <= LEVEL[tier] ? "bg-accent" : "bg-ink-600"}`} style={{ height: 4 + i * 2 }} />
        ))}
      </span>
      {TIER_LABEL[tier]}
    </span>
  );
}
