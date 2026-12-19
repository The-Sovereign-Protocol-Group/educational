import { transform } from "sucrase";
import type { Language, RunError } from "@/lib/types";

export type Prepared = { ok: true; js: string } | { ok: false; error: RunError };

/**
 * Strips TypeScript types (and syntax-checks plain JS) on the main thread so
 * we can report line-accurate syntax errors before spinning up a worker.
 * Sucrase preserves line numbers, so runtime stack frames map 1:1 to the editor.
 */
export function prepareSource(code: string, language: Language): Prepared {
  try {
    const out = transform(code, {
      transforms: language === "typescript" ? ["typescript"] : [],
      disableESTransforms: true,
    });
    return { ok: true, js: out.code };
  } catch (e) {
    const err = e as { message?: string; loc?: { line: number; column: number } };
    const raw = String(err.message ?? "Syntax error");
    const m = raw.match(/\((\d+):(\d+)\)\s*$/);
    const line = err.loc?.line ?? (m ? Number(m[1]) : undefined);
    const col = err.loc?.column ?? (m ? Number(m[2]) : 0);
    return {
      ok: false,
      error: {
        name: "SyntaxError",
        message: raw.replace(/\s*\(\d+:\d+\)\s*$/, ""),
        frames: line ? [{ fn: "<parse>", line, col }] : [],
        line,
      },
    };
  }
}
