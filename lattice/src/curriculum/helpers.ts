import type { Challenge, Lang, ValType } from "@/types";
import { LANG_META } from "@/types";

export const snake = (s: string) => s.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());

export function fnName(c: Pick<Challenge, "fn">, lang: Lang): string {
  return lang === "py" || lang === "rs" ? snake(c.fn) : c.fn;
}

export function tsType(t: ValType): string {
  switch (t) {
    case "int": return "number";
    case "str": return "string";
    case "bool": return "boolean";
    case "int[]": return "number[]";
    case "str[]": return "string[]";
    case "int[][]": return "number[][]";
  }
}

export function pyType(t: ValType): string {
  switch (t) {
    case "int": return "int";
    case "str": return "str";
    case "bool": return "bool";
    case "int[]": return "list[int]";
    case "str[]": return "list[str]";
    case "int[][]": return "list[list[int]]";
  }
}

export function rsParamType(t: ValType): string {
  switch (t) {
    case "int": return "i64";
    case "str": return "&str";
    case "bool": return "bool";
    case "int[]": return "&[i64]";
    case "str[]": return "&[&str]";
    case "int[][]": return "&[Vec<i64>]";
  }
}

export function rsReturnType(t: ValType): string {
  switch (t) {
    case "int": return "i64";
    case "str": return "String";
    case "bool": return "bool";
    case "int[]": return "Vec<i64>";
    case "str[]": return "Vec<String>";
    case "int[][]": return "Vec<Vec<i64>>";
  }
}

function defaultTs(t: ValType): string {
  switch (t) {
    case "int": return "0";
    case "str": return '""';
    case "bool": return "false";
    default: return "[]";
  }
}

/** Render a JSON value as a Python literal. */
export function pyLiteral(v: unknown): string {
  if (v === null || v === undefined) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "number") return String(v);
  if (typeof v === "string") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(pyLiteral).join(", ") + "]";
  return JSON.stringify(v);
}

/** Render a typed argument as a Rust literal. Nested rows use vec! so they can be borrowed as &[Vec<i64>]. */
export function rsLiteral(v: unknown, t: ValType, nested = false): string {
  if (t === "int") return String(v);
  if (t === "bool") return v ? "true" : "false";
  if (t === "str") return JSON.stringify(v);
  const arr = v as unknown[];
  if (t === "int[]") return (nested ? "vec![" : "&[") + arr.join(", ") + "]";
  if (t === "str[]") return "&[" + arr.map((x) => JSON.stringify(x)).join(", ") + "]";
  return "&[" + arr.map((row) => rsLiteral(row, "int[]", true)).join(", ") + "]";
}

/** Rust `{:?}` style rendering of an expected value (for display and for string compare). */
export function rsDebug(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(rsDebug).join(", ") + "]";
  if (typeof v === "string") return JSON.stringify(v);
  return String(v);
}

export function jsLiteral(v: unknown): string {
  return JSON.stringify(v);
}

export function literalFor(lang: Lang, c: Challenge, args: unknown[]): string {
  return args
    .map((a, i) => {
      if (lang === "py") return pyLiteral(a);
      if (lang === "rs") return rsLiteral(a, c.params[i].type);
      return jsLiteral(a);
    })
    .join(", ");
}

export function makeStarter(c: Challenge, lang: Lang): string {
  const name = fnName(c, lang);
  const sample = literalFor(lang, c, c.tests[0].args);
  const header = (cm: string) => `${cm} ${c.title} — ${c.summary}\n`;
  switch (lang) {
    case "js":
      return `${header("//")}function ${name}(${c.params.map((p) => p.name).join(", ")}) {\n  // TODO: write your solution here\n}\n\nconsole.log(${name}(${sample}));\n`;
    case "ts":
      return `${header("//")}function ${name}(${c.params.map((p) => `${p.name}: ${tsType(p.type)}`).join(", ")}): ${tsType(c.returns)} {\n  // TODO: write your solution here\n  return ${defaultTs(c.returns)};\n}\n\nconsole.log(${name}(${sample}));\n`;
    case "py":
      return `${header("#")}def ${name}(${c.params.map((p) => `${p.name}: ${pyType(p.type)}`).join(", ")}) -> ${pyType(c.returns)}:\n    # TODO: write your solution here\n    pass\n\n\nprint(${name}(${sample}))\n`;
    case "rs":
      return `${header("//")}// The grader appends its own fn main() and calls ${name} for every test.\n// println! output from your code still appears in the console.\n\nfn ${name}(${c.params.map((p) => `${p.name}: ${rsParamType(p.type)}`).join(", ")}) -> ${rsReturnType(c.returns)} {\n    // TODO: write your solution here\n    todo!()\n}\n`;
  }
}

export function fileNameFor(base: string, lang: Lang): string {
  return `${base}.${LANG_META[lang].ext}`;
}

export function fmtValue(v: unknown): string {
  if (v === undefined) return "undefined";
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") return a === b || (Number.isNaN(a) && Number.isNaN(b));
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a as object);
    const kb = Object.keys(b as object);
    return ka.length === kb.length && ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
  return false;
}
