import { tokenize } from "@/lib/highlight";

/** Read-only highlighted code. */
export function CodeBlock({ code, className = "" }: { code: string; className?: string }) {
  const tokens = tokenize(code, false);
  return (
    <pre
      className={`overflow-x-auto rounded-lg border border-ink-700 bg-ink-950 p-3 text-[12.5px] leading-[1.65] ${className}`}
      tabIndex={0}
    >
      <code>
        {tokens.map((t, i) => (
          <span key={i} className={`tok-${t.t}`}>
            {t.text}
          </span>
        ))}
      </code>
    </pre>
  );
}
