import type { Challenge, Lang, TestCase, ValType } from "@/types";
import { LANG_META } from "@/types";
import { fnName, makeStarter, pyLiteral, rsLiteral, snake } from "@/curriculum/helpers";
import { makeZip } from "@/lib/download";

const kebabToSnake = (s: string) => s.replace(/-/g, "_");

function rsExpected(v: unknown, t: ValType): string {
  switch (t) {
    case "int":
    case "bool":
      return String(v);
    case "str":
      return JSON.stringify(v) + ".to_string()";
    case "int[]":
      return "vec![" + (v as number[]).join(", ") + "]";
    case "str[]":
      return "vec![" + (v as string[]).map((x) => JSON.stringify(x) + ".to_string()").join(", ") + "]";
    case "int[][]":
      return "vec![" + (v as number[][]).map((r) => "vec![" + r.join(", ") + "]").join(", ") + "]";
  }
}

/** Starter code with module-friendly exports and the sample call removed. */
function moduleStarter(c: Challenge, lang: Lang): string {
  const src = makeStarter(c, lang);
  switch (lang) {
    case "js":
    case "ts":
      return src.replace(/^function /m, "export function ").replace(/\nconsole\.log\(.*\);\n?/g, "\n").trimEnd() + "\n";
    case "py":
      return src.replace(/\n\nprint\(.*\)\n?/g, "\n").trimEnd() + "\n";
    case "rs":
      return src.replace(/^fn /m, "pub fn ").replace(/^\/\/ The grader[\s\S]*?\n\n/m, "");
  }
}

function jsTests(c: Challenge, lang: "js" | "ts"): string {
  const name = c.fn;
  const imp = lang === "ts" ? `./${c.id}.ts` : `./${c.id}.js`;
  const cases = c.tests
    .map((t: TestCase) => `test(${JSON.stringify(t.label)}, () => {\n  assert.deepStrictEqual(${name}(${t.args.map((a) => JSON.stringify(a)).join(", ")}), ${JSON.stringify(t.expected)});\n});`)
    .join("\n\n");
  return `import test from "node:test";\nimport assert from "node:assert/strict";\nimport { ${name} } from "${imp}";\n\n${cases}\n`;
}

function pyTests(c: Challenge): string {
  const name = snake(c.fn);
  const mod = kebabToSnake(c.id);
  const cases = c.tests
    .map((t, i) => `    def test_${i + 1}(self):\n        # ${t.label.replace(/\n/g, " ")}\n        self.assertEqual(${name}(${t.args.map(pyLiteral).join(", ")}), ${pyLiteral(t.expected)})`)
    .join("\n\n");
  return `import unittest\nfrom ${mod} import ${name}\n\n\nclass ${c.fn[0].toUpperCase() + c.fn.slice(1)}Tests(unittest.TestCase):\n${cases}\n\n\nif __name__ == "__main__":\n    unittest.main()\n`;
}

function rsModule(c: Challenge): string {
  const name = snake(c.fn);
  const cases = c.tests
    .map((t, i) => `    #[test]\n    fn case_${i + 1}() {\n        // ${t.label}\n        assert_eq!(${name}(${t.args.map((a, k) => rsLiteral(a, c.params[k].type)).join(", ")}), ${rsExpected(t.expected, c.returns)});\n    }`)
    .join("\n\n");
  return `${moduleStarter(c, "rs")}\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n${cases}\n}\n`;
}

export interface BundleFile {
  path: string;
  content: string;
}

export function bundleFiles(langs: Lang[], challenges: Challenge[]): BundleFile[] {
  const files: BundleFile[] = [];
  const root = "lattice-starter";
  for (const lang of langs) {
    const dir = `${root}/${lang}`;
    if (lang === "js" || lang === "ts") {
      files.push({
        path: `${dir}/package.json`,
        content: JSON.stringify(
          lang === "js"
            ? { name: "lattice-js-starter", private: true, type: "module", scripts: { test: "node --test" } }
            : { name: "lattice-ts-starter", private: true, type: "module", scripts: { test: "tsx --test src/*.test.ts", typecheck: "tsc --noEmit" }, devDependencies: { tsx: "^4.19.0", typescript: "^5.6.0", "@types/node": "^22.0.0" } },
          null,
          2,
        ) + "\n",
      });
      if (lang === "ts") files.push({ path: `${dir}/tsconfig.json`, content: JSON.stringify({ compilerOptions: { target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext", strict: true, noEmit: true, allowImportingTsExtensions: true, skipLibCheck: true, types: ["node"] }, include: ["src"] }, null, 2) + "\n" });
      for (const c of challenges) {
        const sub = lang === "js" ? `${dir}/` : `${dir}/src/`;
        files.push({ path: `${sub}${c.id}.${lang}`, content: moduleStarter(c, lang) });
        files.push({ path: `${sub}${c.id}.test.${lang}`, content: jsTests(c, lang) });
      }
    } else if (lang === "py") {
      for (const c of challenges) {
        files.push({ path: `${dir}/${kebabToSnake(c.id)}.py`, content: moduleStarter(c, "py") });
        files.push({ path: `${dir}/test_${kebabToSnake(c.id)}.py`, content: pyTests(c) });
      }
    } else {
      files.push({ path: `${dir}/Cargo.toml`, content: `[package]\nname = "lattice_starter"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n` });
      files.push({ path: `${dir}/src/lib.rs`, content: challenges.map((c) => `pub mod ${kebabToSnake(c.id)};`).join("\n") + "\n" });
      for (const c of challenges) files.push({ path: `${dir}/src/${kebabToSnake(c.id)}.rs`, content: rsModule(c) });
    }
  }
  const run: Record<Lang, string> = { js: "cd js && npm test", ts: "cd ts && npm install && npm test", py: "cd py && python3 -m unittest -v", rs: "cd rs && cargo test" };
  files.unshift({
    path: `${root}/README.md`,
    content: `# Lattice starter bundle\n\nOffline practice projects generated from the Lattice Academy challenge bank. Every visible **and hidden** test case is included as a real test file.\n\n## Challenges\n\n${challenges.map((c) => `- **${c.title}** (${c.tier}) — ${c.summary} Target: time ${c.bigO.time}, space ${c.bigO.space}. Function: ${langs.map((l) => "\`" + fnName(c, l) + "\`").join(" / ")}`).join("\n")}\n\n## Run the tests\n\n${langs.map((l) => `- ${LANG_META[l].label}: \`${run[l]}\``).join("\n")}\n\nEdit the starter files (they contain TODOs), run the tests, and iterate until everything is green.\n`,
  });
  return files;
}

export function buildStarterBundle(langs: Lang[], challenges: Challenge[]): Blob {
  return makeZip(bundleFiles(langs, challenges));
}
