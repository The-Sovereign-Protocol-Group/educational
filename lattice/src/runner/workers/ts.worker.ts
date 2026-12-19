import ts from "typescript";
import type { Diagnostic, WorkerMessage, WorkerRequest } from "@/types";
import { runJsTests, stripExports } from "../exec";

const ctx = self as unknown as { postMessage(m: WorkerMessage): void; onmessage: ((e: MessageEvent) => void) | null };
const post = (m: WorkerMessage) => ctx.postMessage(m);

// Bundled lib.d.ts files so type-checking works with zero network access.
const rawLibs = import.meta.glob(
  [
    "/node_modules/typescript/lib/lib.es5.d.ts",
    "/node_modules/typescript/lib/lib.es20{15,16,17,18,19,20}*.d.ts",
    "/node_modules/typescript/lib/lib.decorators*.d.ts",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

const libs = new Map<string, string>();
for (const [path, text] of Object.entries(rawLibs)) libs.set(path.split("/").pop()!, text);

const AMBIENT = `
declare const console: {
  log(...args: any[]): void; info(...args: any[]): void; warn(...args: any[]): void; error(...args: any[]): void;
  debug(...args: any[]): void; table(...args: any[]): void; time(label?: string): void; timeEnd(label?: string): void;
  assert(cond: unknown, ...args: any[]): void;
};
declare function setTimeout(cb: (...args: any[]) => void, ms?: number): number;
declare function clearTimeout(id: number): void;
declare function structuredClone<T>(v: T): T;
declare const performance: { now(): number };
`;

const OPTIONS: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2020,
  lib: ["lib.es2020.d.ts"],
  strict: true,
  noEmit: true,
  types: [],
  moduleDetection: ts.ModuleDetectionKind.Force,
  skipLibCheck: true,
  noImplicitReturns: false,
};

const sourceCache = new Map<string, ts.SourceFile>();

function typeCheck(code: string): ts.Diagnostic[] {
  const files: Record<string, string> = { "/user.ts": code, "/ambient.d.ts": AMBIENT };
  const host: ts.CompilerHost = {
    getSourceFile(fileName, languageVersion) {
      const base = fileName.split("/").pop()!;
      if (fileName in files) return ts.createSourceFile(fileName, files[fileName], languageVersion, true);
      const lib = libs.get(base);
      if (lib === undefined) return undefined;
      let sf = sourceCache.get(base);
      if (!sf) {
        sf = ts.createSourceFile(fileName, lib, languageVersion, false);
        sourceCache.set(base, sf);
      }
      return sf;
    },
    getDefaultLibFileName: () => "/lib/lib.es2020.d.ts",
    getDefaultLibLocation: () => "/lib",
    writeFile: () => undefined,
    getCurrentDirectory: () => "/",
    getDirectories: () => [],
    fileExists: (f) => f in files || libs.has(f.split("/").pop()!),
    readFile: (f) => files[f] ?? libs.get(f.split("/").pop()!),
    getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
  };
  const program = ts.createProgram(["/user.ts", "/ambient.d.ts"], OPTIONS, host);
  const sf = program.getSourceFile("/user.ts");
  return [...program.getSyntacticDiagnostics(sf), ...program.getSemanticDiagnostics(sf)];
}

const GUIDES: Record<number, { title: string; body: string; fixes: string[] }> = {
  2322: { title: "Type mismatch (TS2322)", body: "A value of one type is being used where another type is required.", fixes: ["Change the value so it matches the expected type", "Or widen the declared type with a union (A | B)", "Do not silence it with `as` unless you can prove the cast is true"] },
  2345: { title: "Bad argument (TS2345)", body: "The argument you passed does not match the parameter's declared type.", fixes: ["Convert the argument (Number(x), String(x))", "Check the argument order", "Update the function signature if the design changed"] },
  7006: { title: "Implicit any (TS7006)", body: "In strict mode every parameter needs a known type.", fixes: ["Annotate it: (x: number) => ...", "Or give the callback a context so the type can be inferred"] },
  18048: { title: "Possibly undefined (TS18048)", body: "The value might be undefined at runtime; TypeScript forces you to decide what happens then.", fixes: ["Narrow first: if (x !== undefined) { … }", "Provide a fallback with ??", "Use ! only when you can prove it is defined"] },
  2532: { title: "Object is possibly undefined (TS2532)", body: "Property access on a value that may be undefined.", fixes: ["Use optional chaining: x?.y", "Guard with an if before the access"] },
  2304: { title: "Cannot find name (TS2304)", body: "The identifier is not declared in this scope.", fixes: ["Check spelling and capitalization", "Declare the variable or function before using it"] },
  2355: { title: "Missing return (TS2355)", body: "A function with a declared return type must return a value on every path.", fixes: ["Add a return statement", "Check every branch of if/else and switch"] },
  2366: { title: "Not all paths return (TS2366)", body: "Some branch ends without returning a value.", fixes: ["Add a final return", "Make sure every branch returns"] },
  2339: { title: "Property does not exist (TS2339)", body: "The type has no such property — often a typo or a missing narrowing step.", fixes: ["Check the property spelling", "Narrow the union before accessing the property", "Add the property to the interface"] },
};

function toDiagnostic(d: ts.Diagnostic): Diagnostic {
  let line: number | undefined;
  let col: number | undefined;
  if (d.file && d.start !== undefined) {
    const p = d.file.getLineAndCharacterOfPosition(d.start);
    line = p.line + 1;
    col = p.character + 1;
  }
  return {
    severity: d.category === ts.DiagnosticCategory.Error ? "error" : d.category === ts.DiagnosticCategory.Warning ? "warning" : "info",
    message: ts.flattenDiagnosticMessageText(d.messageText, "\n"),
    line,
    col,
    code: `TS${d.code}`,
    source: "tsc (strict)",
    guidance: GUIDES[d.code],
  };
}

ctx.onmessage = (e: MessageEvent<{ type: "run"; payload: WorkerRequest }>) => {
  if (e.data.type !== "run") return;
  const req = e.data.payload;
  void (async () => {
    try {
      post({ type: "phase", phase: "compiling", detail: "Type-checking with the TypeScript compiler…" });
      const code = stripExports(req.code);
      const diags = typeCheck(code).map(toDiagnostic);
      post({ type: "diagnostics", diagnostics: diags });
      const syntactic = diags.some((d) => d.severity === "error" && d.code && Number(d.code.slice(2)) < 2000);
      if (syntactic) {
        post({ type: "result", result: { status: "compile-error" } });
        return;
      }
      // Type errors do not block emit (just like real tsc): erase the types and run.
      const out = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None } }).outputText;
      await runJsTests(out, req, post, { mapLines: false });
    } catch (err) {
      post({ type: "fatal", message: String((err as Error)?.message ?? err) });
    }
  })();
};
