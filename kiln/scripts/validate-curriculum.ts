/* Dev check: every reference solution must pass every test, every starter must fail something.
 * Run: node -r sucrase/register scripts/validate-curriculum.ts */
import { modules, assessmentItems } from "../src/lib/curriculum";

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

function eq(a: any, b: any): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === "number" && typeof b === "number") return a === b;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && eq(a[k], b[k]));
}

async function check(label: string, code: string, tests: any[], expectAllPass: boolean) {
  const ev = await new AsyncFunction(code + "\n;return function(__e){return eval(__e)};")();
  let pass = 0;
  const problems: string[] = [];
  for (const t of tests) {
    try {
      const expected = await ev("(" + t.expected + "\n)");
      const t0 = performance.now();
      const actual = await ev("(" + t.input + "\n)");
      const ms = performance.now() - t0;
      if (eq(actual, expected)) {
        pass++;
        if (t.perf && ms > (t.budgetMs ?? 200)) problems.push(`  SLOW ${t.name}: ${ms.toFixed(0)}ms > ${t.budgetMs}`);
      } else if (expectAllPass) problems.push(`  FAIL ${t.name}: got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);
    } catch (e: any) {
      if (expectAllPass) problems.push(`  ERR ${t.name}: ${e.message}`);
    }
  }
  if (!expectAllPass && pass === tests.length) problems.push("  starter passes everything!");
  console.log(`${problems.length ? "✗" : "✓"} ${label} (${pass}/${tests.length})`);
  problems.forEach((p) => console.log(p));
  return problems.length === 0;
}

(async () => {
  let ok = true;
  for (const m of modules) {
    ok = (await check(m.id + " solution", m.challenge.solution, m.challenge.tests, true)) && ok;
    ok = (await check(m.id + " starter", m.challenge.starter.js, m.challenge.tests, false)) && ok;
    const ts = m.challenge.hints[2].code;
    if (ts !== m.challenge.solution) { console.log("✗ hint3 code differs from solution", m.id); ok = false; }
  }
  for (const a of assessmentItems) {
    ok = (await check(a.id + " solution", a.challenge.solution, a.challenge.tests, true)) && ok;
    ok = (await check(a.id + " starter", a.challenge.starter.js, a.challenge.tests, false)) && ok;
  }
  process.exit(ok ? 0 : 1);
})();
