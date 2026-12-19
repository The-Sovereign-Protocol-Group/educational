import type { Diagnostic, WorkerRequest } from "@/types";
import { rsDebug, rsLiteral } from "@/curriculum/helpers";

export interface Guide {
  title: string;
  body: string;
  fixes: string[];
}

/** Borrow-checker / compiler guidance keyed by rustc error code. */
export const RUST_GUIDES: Record<string, Guide> = {
  E0382: { title: "Use of moved value", body: "Every value has one owner. Assigning or passing a non-Copy value (String, Vec, Box…) moves it, and the old name can no longer be used.", fixes: ["Borrow instead of moving: pass &value", "Call .clone() when you really need two owned copies", "Restructure so the last use happens before the move"] },
  E0499: { title: "Two mutable borrows at once", body: "You may hold only one &mut reference to a value at a time. This rule prevents data races and iterator invalidation.", fixes: ["Finish using the first &mut before creating another", "Split the data into separate fields or slices (split_at_mut)", "Use indexes instead of holding references"] },
  E0502: { title: "Shared and mutable borrow overlap", body: "A value cannot be mutated while a shared reference to it is still alive and used later.", fixes: ["Move the mutation after the last use of the reference", "Copy the needed value out first (let n = v[0];)", "Collect what you need into a new Vec before mutating"] },
  E0505: { title: "Move out while borrowed", body: "You moved a value while a reference to it was still in use.", fixes: ["Use the reference before moving", "Clone the value before the move"] },
  E0506: { title: "Assignment to a borrowed value", body: "A value was assigned to while it was borrowed.", fixes: ["Let the borrow end first", "Restructure to avoid long-lived references"] },
  E0384: { title: "Assigned twice to immutable variable", body: "Bindings are immutable unless declared with mut.", fixes: ["Declare it with `let mut`", "Or shadow with a new `let` if the type changes"] },
  E0596: { title: "Cannot borrow as mutable", body: "You tried to mutate through a variable or reference that is not mutable.", fixes: ["Declare the variable `let mut`", "Take the parameter as `&mut T`"] },
  E0308: { title: "Mismatched types", body: "The compiler expected one type but found another — very often an i32/i64/usize mix-up, a stray semicolon, or &str vs String.", fixes: ["Convert explicitly: x as i64, s.to_string(), &s", "Remove the semicolon on the last expression to return its value", "Check the function's declared return type"] },
  E0106: { title: "Missing lifetime specifier", body: "A function returning a reference must say which input it borrows from.", fixes: ["Add a lifetime: fn f<'a>(a: &'a str, b: &str) -> &'a str", "Or return an owned String instead"] },
  E0425: { title: "Unresolved name", body: "The identifier is not in scope: misspelled, not imported, or defined later.", fixes: ["Check spelling", "Add a `use` import", "Make sure the function name matches the grader's call exactly"] },
  E0433: { title: "Failed to resolve path", body: "A type or module in the path is not imported.", fixes: ["Add `use std::collections::HashMap;` (or the proper path)"] },
  E0599: { title: "No such method", body: "The type has no method with that name, or a trait providing it is not in scope.", fixes: ["Check the method name and receiver type", "Import the trait that provides the method"] },
  E0277: { title: "Trait bound not satisfied", body: "The type does not implement the trait that this operation requires (e.g. adding i32 to i64, or collecting into the wrong type).", fixes: ["Convert the operand types so they match", "Annotate the target type: let v: Vec<_> = …collect();", "Derive or implement the missing trait"] },
  E0373: { title: "Closure may outlive borrowed value", body: "A closure borrows a local variable but may be used after the function returns.", fixes: ["Use a `move` closure to take ownership"] },
  E0507: { title: "Cannot move out of borrow", body: "You tried to take ownership of data that is only borrowed (for example moving a String out of a Vec by index).", fixes: ["Clone it: v[0].clone()", "Borrow it: &v[0]", "Use .remove(i) or .into_iter() when you own the Vec"] },
  E0515: { title: "Returning reference to local", body: "The local value is dropped when the function returns, so a reference to it would dangle.", fixes: ["Return the owned value (String, Vec) instead of a reference", "Take the data as a parameter and return a reference into it, with a lifetime"] },
  E0597: { title: "Value does not live long enough", body: "A reference outlives the value it points at.", fixes: ["Declare the value in an outer scope", "Return or store an owned value instead of a reference"] },
  E0428: { title: "Duplicate definition", body: "The same name is defined twice — most likely fn main.", fixes: ["Delete your own `fn main`; the grader provides one"] },
  E0061: { title: "Wrong number of arguments", body: "The function was called with a different number of arguments than it declares.", fixes: ["Match the signature exactly — the grader calls it with the original parameters"] },
};

export function guideFor(code: string | undefined, message: string): Guide | undefined {
  if (code && RUST_GUIDES[code]) return RUST_GUIDES[code];
  if (/moved value/.test(message)) return RUST_GUIDES.E0382;
  if (/mismatched types/.test(message)) return RUST_GUIDES.E0308;
  return undefined;
}

export function buildRustProgram(req: WorkerRequest): string {
  const calls = req.tests
    .map((t, i) => {
      const args = t.args.map((a, k) => rsLiteral(a, req.params[k].type)).join(", ");
      return `    {
        let __t = std::time::Instant::now();
        let __r = std::panic::catch_unwind(|| ${req.fn}(${args}));
        let __us = __t.elapsed().as_micros();
        match __r {
            Ok(v) => println!("@@LT\\t${i}\\t{}\\tok\\t{:?}", __us, v),
            Err(_) => println!("@@LT\\t${i}\\t{}\\tpanic\\t", __us),
        }
    }`;
    })
    .join("\n");
  return `${req.code}\n\n#[allow(dead_code)]\nfn main() {\n${calls}\n}\n`;
}

export function expectedDebug(v: unknown): string {
  return rsDebug(v);
}

export function parseRustc(stderr: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  const re = /^(error|warning)(?:\[(E\d{4})\])?: (.+)\n\s*--> [^:\n]+:(\d+):(\d+)([\s\S]*?)(?=\n\n|\n(?:error|warning)|$)/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(stderr))) {
    const [block, level, code, message, line, col] = m;
    if (/^aborting due to|generated \d+ warning/.test(message)) continue;
    out.push({
      severity: level === "error" ? "error" : "warning",
      message,
      line: Number(line),
      col: Number(col),
      code,
      source: block.trim().split("\n").slice(0, 14).join("\n"),
      guidance: level === "error" ? guideFor(code, message) : undefined,
    });
  }
  return out.slice(0, 12);
}

/** Cheap static checks used when no compiler can be reached. Clearly labeled as heuristics. */
export function lintRust(code: string, fn: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  const lines = code.split("\n");
  const src = "offline heuristic (no compiler reached)";

  if (!new RegExp(`\\bfn\\s+${fn}\\s*[<(]`).test(code)) {
    out.push({ severity: "error", message: `function \`${fn}\` is not defined`, source: src, code: "E0425", guidance: RUST_GUIDES.E0425 });
  }
  if (/\bfn\s+main\s*\(/.test(code)) {
    out.push({ severity: "error", message: "the name `main` is defined multiple times", source: src, code: "E0428", guidance: RUST_GUIDES.E0428 });
  }
  const stripped = code.replace(/\/\/.*$/gm, "").replace(/"(?:\\.|[^"\\])*"/g, '""').replace(/'(?:\\.|[^'\\])'/g, "' '");
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const ch of stripped) {
    if ("([{".includes(ch)) stack.push(ch);
    else if (ch in pairs && stack.pop() !== pairs[ch]) {
      out.push({ severity: "error", message: `unexpected closing delimiter \`${ch}\``, source: src });
      break;
    }
  }
  if (stack.length) out.push({ severity: "error", message: `this file contains an unclosed delimiter \`${stack[stack.length - 1]}\``, source: src });

  // immutable variable assigned again
  const immut = new Map<string, number>();
  lines.forEach((l, i) => {
    const decl = /^\s*let\s+(?!mut\b)([a-z_]\w*)\s*(?::[^=]+)?=/.exec(l);
    if (decl) immut.set(decl[1], i + 1);
    const mdecl = /^\s*let\s+mut\s+([a-z_]\w*)/.exec(l);
    if (mdecl) immut.delete(mdecl[1]);
    const asg = /^\s*([a-z_]\w*)\s*(?:[-+*/]?=)(?!=)/.exec(l);
    if (asg && immut.has(asg[1]) && immut.get(asg[1]) !== i + 1) {
      out.push({ severity: "error", message: `cannot assign twice to immutable variable \`${asg[1]}\``, line: i + 1, code: "E0384", source: src, guidance: RUST_GUIDES.E0384 });
      immut.delete(asg[1]);
    }
  });

  // use after move of an owned String / Vec
  const owned = new Set<string>();
  lines.forEach((l, i) => {
    const own = /^\s*let\s+(?:mut\s+)?([a-z_]\w*)\s*(?::[^=]+)?=\s*(?:String::from|String::new|vec!|Vec::new|[^;]*\.to_string\(\)|[^;]*\.to_owned\(\))/.exec(l);
    if (own) owned.add(own[1]);
    const mv = /^\s*let\s+(?:mut\s+)?([a-z_]\w*)\s*(?::[^=]+)?=\s*([a-z_]\w*)\s*;/.exec(l);
    if (mv && owned.has(mv[2])) {
      const rest = lines.slice(i + 1).join("\n");
      const use = new RegExp(`\\b${mv[2]}\\b`).exec(rest);
      if (use) {
        const upto = rest.slice(0, use.index).split("\n").length;
        out.push({ severity: "error", message: `borrow of moved value: \`${mv[2]}\``, line: i + 1 + upto, code: "E0382", source: src, guidance: RUST_GUIDES.E0382 });
        owned.delete(mv[2]);
      }
    }
  });

  if (/\btodo!\(\)|\bunimplemented!\(\)/.test(code)) {
    out.push({ severity: "info", message: "`todo!()` panics at runtime — replace it with your implementation", source: src });
  }
  return out;
}
