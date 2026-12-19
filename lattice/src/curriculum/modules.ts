import type { Lang, Module, Tier } from "@/types";

const s = String.raw;

const LABS: Record<Tier, string[]> = {
  basic: ["fizz-buzz", "sum-even-squares", "is-palindrome"],
  intermediate: ["balanced-brackets", "two-sum", "parse-and-sum"],
  advanced: ["fib-memo", "shortest-path", "count-islands"],
};

type Draft = Omit<Module, "labs" | "lang" | "tier"> ;
const mk = (lang: Lang, tier: Tier, d: Draft): Module => ({ ...d, lang, tier, labs: LABS[tier] });

export const MODULES: Module[] = [
  /* ================================ JAVASCRIPT ================================ */
  mk("js", "basic", {
    id: "js-basic",
    title: "JavaScript Foundations",
    blurb: "Values, decisions, loops, functions, arrays and objects — and how to read an error message calmly.",
    minutes: 120,
    prereqs: [],
    concepts: ["Variables", "Primitive types", "Conditionals", "Loops", "Functions", "Arrays", "Objects", "Reading errors"],
    outcomes: ["Declare variables with const/let and predict their types", "Write loops and branches that handle edge cases", "Transform arrays and objects with small pure functions", "Read a stack trace top-down and locate the failing line"],
    sections: [
      {
        title: "Values, types and variables",
        body: "A variable is a named box for a value. Prefer `const`; reach for `let` only when the value must change. JavaScript has seven primitive types — `number`, `string`, `boolean`, `null`, `undefined`, `bigint` and `symbol`.",
        code: s`const language = "JavaScript";
let attempts = 0;
attempts += 1;
console.log(typeof language, typeof attempts, typeof null, typeof undefined);
console.log(0.1 + 0.2 === 0.3); // false: floating-point rounding`,
        note: "Pause on 0.1 + 0.2. Every language using IEEE-754 doubles does this. Mention integers are exact up to 2^53 − 1.",
      },
      {
        title: "Decisions and loops",
        body: "Branches choose, loops repeat. Always compare with `===` (strict equality) — `==` silently converts types. Use `for...of` to walk values and a classic `for` when you need the index.",
        code: s`for (let i = 1; i <= 5; i++) {
  if (i % 2 === 0) console.log(i, "even");
  else console.log(i, "odd");
}
for (const ch of "hey") console.log(ch);`,
        note: "Trace the loop on the whiteboard: i, the test, the body, the update. Loops are where off-by-one bugs are born.",
      },
      {
        title: "Functions, arrays and objects",
        body: "A function packages a computation behind a name. Arrays hold ordered lists; objects hold labeled fields. Combine them: an array of objects is how most real data looks.",
        code: s`function average(nums) {
  if (nums.length === 0) return 0; // guard the edge case
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}
const scores = [90, 72, 85];
const student = { name: "Ada", scores };
console.log(student.name, average(student.scores));`,
        note: "Always ask 'what happens for an empty list?' — it is the most common hidden test.",
      },
      {
        title: "Reading error messages without panic",
        body: "An error has a type, a message and a stack. Read the first line (what happened), then the first stack frame in your code (where). `ReferenceError` means a name does not exist; `TypeError` means you used a value the wrong way.",
        code: s`const user = { name: "Ada" };
try {
  console.log(user.address.city); // address is undefined
} catch (err) {
  console.log(err.name + ": " + err.message);
}`,
        note: "Run it. The message says 'Cannot read properties of undefined' — the undefined thing is `user.address`.",
      },
    ],
    pitfalls: ["Using == instead of === (\"5\" == 5 is true)", "Forgetting that array indexes start at 0 and end at length − 1", "Mutating a const object and expecting it to be frozen"],
    quiz: [
      { q: "What does typeof null return, and why is it famous?", a: "\"object\" — a historical bug kept for backwards compatibility. Use value === null to test for null." },
      { q: "When should you choose let over const?", a: "Only when the binding itself must be reassigned, such as a loop counter or running total." },
    ],
  }),
  mk("js", "intermediate", {
    id: "js-intermediate",
    title: "JavaScript Projects & Patterns",
    blurb: "Closures, functional pipelines, async/await, error handling, recursion, modules and core data structures.",
    minutes: 180,
    prereqs: ["js-basic"],
    concepts: ["Closures", "Functional pipelines", "async/await", "Concurrency", "try/catch", "Recursion", "Modules", "Map & Set", "Stacks & queues", "Linked lists"],
    outcomes: ["Capture state with closures and compose pipelines", "Run tasks concurrently with Promise.all", "Handle failure deliberately", "Pick the right built-in data structure"],
    sections: [
      {
        title: "Closures and functional pipelines",
        body: "A closure is a function that remembers the variables around where it was created. Combined with `map`, `filter` and `reduce`, closures let you build small reusable steps and chain them.",
        code: s`const counter = () => {
  let n = 0;
  return () => ++n; // closes over n
};
const next = counter();
next(); next();
console.log(next()); // 3
const total = [1, 2, 3, 4].filter((x) => x % 2 === 0).map((x) => x * 10).reduce((a, b) => a + b, 0);
console.log(total);`,
        note: "Draw the scope chain: next -> counter's scope -> global. n lives as long as next lives.",
      },
      {
        title: "async/await and concurrency",
        body: "JavaScript runs one call stack, but the event loop lets slow work (timers, network) finish later. A Promise represents a future value; `await` pauses an async function without blocking the thread. Start independent tasks together with `Promise.all`.",
        code: s`const sleep = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
async function main() {
  const t0 = performance.now();
  const [a, b] = await Promise.all([sleep(100, "A"), sleep(100, "B")]);
  console.log(a, b, Math.round(performance.now() - t0) < 190); // concurrent
}
main();`,
        note: "Sequential awaits would take 200ms; Promise.all takes ~100ms. Concurrency is not parallelism.",
      },
      {
        title: "Error handling and recursion",
        body: "Throw `Error` objects, catch where you can actually recover, and `finally` to clean up. Recursion solves a problem by solving a smaller copy of it — you always need a base case.",
        code: s`function parseJSON(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}
const depth = (xs) => xs.reduce((d, x) => Math.max(d, Array.isArray(x) ? 1 + depth(x) : 1), 1);
console.log(parseJSON("{bad"), depth([1, [2, [3]]]));`,
        note: "Returning a result object (instead of throwing) foreshadows TypeScript unions and Rust's Result.",
      },
      {
        title: "Modules and core data structures",
        body: "Split programs into modules with `export` and `import`. For data: `Map` is a hash map with any key type, `Set` stores unique values, an array with push/pop is a stack, and push/shift is a (small) queue.",
        code: s`// math.js:  export const square = (x) => x * x;
// main.js:  import { square } from "./math.js";
const seen = new Set([1, 2, 2, 3]);
const stack = []; stack.push("a"); stack.push("b"); stack.pop();
const queue = ["x", "y"]; queue.shift();
const count = new Map(); for (const w of "a b a".split(" ")) count.set(w, (count.get(w) ?? 0) + 1);
console.log(seen.size, stack, queue, [...count]);`,
        note: "shift() is O(n) on large arrays — for big queues use an index pointer or a linked list.",
      },
    ],
    pitfalls: ["Forgetting await so you handle a Promise instead of its value", "Loop closures with var capturing one shared variable", "Recursion without a base case (stack overflow)"],
    quiz: [
      { q: "Why does Promise.all finish faster than two awaits in a row?", a: "The tasks start together and overlap their waiting; sequential awaits start the second task only after the first finishes." },
      { q: "Which structure gives O(1) membership tests?", a: "Set (and Map keys) — hash tables." },
    ],
  }),
  mk("js", "advanced", {
    id: "js-advanced",
    title: "JavaScript Algorithms & Performance",
    blurb: "Big-O, trees and graphs, dynamic programming, memory behavior and profiling in the browser.",
    minutes: 240,
    prereqs: ["js-intermediate"],
    concepts: ["Big-O", "Trees", "BFS & DFS", "Dijkstra", "Dynamic programming", "Memoization", "Memory", "Profiling"],
    outcomes: ["Predict time and space cost before running code", "Traverse trees and graphs iteratively and recursively", "Turn exponential recursion into linear DP", "Measure rather than guess performance"],
    sections: [
      {
        title: "Asymptotic complexity",
        body: "Big-O describes how cost grows with input size n, ignoring constants. Doubling n on an O(n) algorithm doubles time; on O(n²) it quadruples; on O(2ⁿ) it squares it. Space complexity counts the extra memory you allocate.",
        code: s`const hasDupSlow = (a) => a.some((x, i) => a.indexOf(x) !== i); // O(n^2)
const hasDupFast = (a) => new Set(a).size !== a.length;           // O(n) time, O(n) space
const data = Array.from({ length: 5000 }, (_, i) => i);
for (const f of [hasDupSlow, hasDupFast]) {
  const t = performance.now(); f(data);
  console.log(f.name, (performance.now() - t).toFixed(2) + "ms");
}`,
        note: "Trade space for time: the Set costs O(n) memory but removes a whole loop.",
      },
      {
        title: "Trees and graphs: DFS, BFS, Dijkstra",
        body: "A tree is a graph with no cycles. DFS goes deep first (stack or recursion); BFS expands level by level (queue) and finds the fewest hops. When edges have weights, Dijkstra's algorithm settles the closest node next.",
        code: s`const graph = { A: ["B", "C"], B: ["D"], C: ["D"], D: [] };
function bfs(start) {
  const order = [], seen = new Set([start]), queue = [start];
  while (queue.length) {
    const node = queue.shift(); order.push(node);
    for (const next of graph[node]) if (!seen.has(next)) { seen.add(next); queue.push(next); }
  }
  return order;
}
console.log(bfs("A")); // [ 'A', 'B', 'C', 'D' ]`,
        note: "Mark visited when enqueuing, not when dequeuing — otherwise nodes enter the queue many times.",
      },
      {
        title: "Dynamic programming and memoization",
        body: "If a recursive solution recomputes the same sub-problems, cache them (top-down memoization) or fill a table (bottom-up). The state is the set of arguments that fully describe a sub-problem.",
        code: s`const memo = new Map();
function ways(n) { // ways to climb n stairs taking 1 or 2 steps
  if (n <= 1) return 1;
  if (memo.has(n)) return memo.get(n);
  const v = ways(n - 1) + ways(n - 2);
  memo.set(n, v);
  return v;
}
console.log(ways(40));`,
        note: "Without the memo, ways(40) makes over 300 million calls. With it: 40.",
      },
      {
        title: "Memory layout and profiling",
        body: "Objects live on the garbage-collected heap; primitives inside them are stored compactly. Typed arrays (`Float64Array`) give contiguous, predictable memory. Profile with `performance.now()`, `console.time`, and the browser Performance panel — measure before optimizing.",
        code: s`const N = 1e6;
const plain = Array.from({ length: N }, (_, i) => i * 1.5);
const typed = new Float64Array(N).map((_, i) => i * 1.5);
console.time("plain sum"); plain.reduce((a, b) => a + b, 0); console.timeEnd("plain sum");
console.time("typed sum"); typed.reduce((a, b) => a + b, 0); console.timeEnd("typed sum");
console.log(typed.byteLength, "bytes");`,
        note: "A Float64Array of 1e6 is exactly 8,000,000 bytes. A plain array of boxed numbers cannot promise that.",
      },
    ],
    pitfalls: ["Optimizing without profiling first", "Using array.shift() in a hot BFS loop on a huge queue", "Deep recursion on large inputs (stack overflow) — use an explicit stack"],
    quiz: [
      { q: "BFS or Dijkstra for the cheapest weighted route?", a: "Dijkstra — BFS minimizes hop count, not total weight." },
      { q: "What are the two ingredients for dynamic programming?", a: "Overlapping sub-problems and optimal substructure." },
    ],
  }),

  /* ================================= TYPESCRIPT ================================= */
  mk("ts", "basic", {
    id: "ts-basic",
    title: "TypeScript Foundations",
    blurb: "Add a safety net to JavaScript: annotations, interfaces, unions and how to read a type error.",
    minutes: 100,
    prereqs: ["js-basic"],
    concepts: ["Type annotations", "Primitives", "Interfaces", "Type aliases", "Unions", "Tuples", "Function types", "Reading type errors"],
    outcomes: ["Annotate variables, parameters and return types", "Model data with interfaces and unions", "Understand that types are erased at runtime", "Fix the three most common type errors"],
    sections: [
      {
        title: "Annotations and inference",
        body: "TypeScript is JavaScript plus a static type checker. You can annotate (`let n: number`) but usually inference does the work. Types vanish when the code compiles to JS — they cost nothing at runtime.",
        code: s`let count: number = 0;
const label = "Items"; // inferred as the literal "Items"
const ids: number[] = [1, 2, 3];
function total(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}
console.log(label, total(ids) + count);`,
        note: "Hover shows the inferred type. Annotate function boundaries; let inference fill locals.",
      },
      {
        title: "Interfaces and type aliases",
        body: "An `interface` (or `type`) describes the shape of an object. Optional fields use `?`, read-only fields use `readonly`. TypeScript's typing is structural: any object with the right shape fits.",
        code: s`interface User {
  readonly id: number;
  name: string;
  email?: string;
}
const ada: User = { id: 1, name: "Ada" };
function greet(u: User): string {
  return "Hello, " + u.name + (u.email ? " <" + u.email + ">" : "");
}
console.log(greet(ada));`,
        note: "Structural typing = duck typing checked at compile time.",
      },
      {
        title: "Unions, literals and tuples",
        body: "A union (`string | number`) says a value is one of several types. Literal unions model fixed choices. Tuples are fixed-length arrays with a type per position.",
        code: s`type Status = "idle" | "loading" | "done";
type Point = [x: number, y: number];
function describe(s: Status): string {
  return s === "done" ? "finished" : "working on it";
}
const p: Point = [3, 4];
console.log(describe("loading"), Math.hypot(...p));`,
        note: "Try passing 'oops' to describe — the editor rejects it before the code ever runs.",
      },
      {
        title: "Reading type errors",
        body: "Type errors read like sentences: *Type 'X' is not assignable to type 'Y'*. Start at the last line of a long message — it contains the actual mismatch. Common codes: TS2322 (mismatch), TS2345 (bad argument), TS7006 (implicit any), TS18048 (possibly undefined).",
        code: s`function area(w: number, h: number): number {
  return w * h;
}
// Uncomment to see TS2345 in the Problems tab:
// area("3", 4);
console.log(area(3, 4));`,
        note: "Use the playground's Problems tab: each diagnostic links to the exact line and has a plain-language fix.",
      },
    ],
    pitfalls: ["Reaching for any — it switches the checker off", "Believing types exist at runtime (they are erased)", "Ignoring TS18048 and shipping undefined access"],
    quiz: [
      { q: "Do TypeScript types exist when the program runs?", a: "No. They are erased during compilation; only JavaScript remains." },
      { q: "Interface or type alias for an object shape?", a: "Either works; interfaces can be extended/merged, aliases can also name unions and tuples." },
    ],
  }),
  mk("ts", "intermediate", {
    id: "ts-intermediate",
    title: "TypeScript Narrowing & Generics",
    blurb: "Type narrowing, generics, discriminated unions, typed errors and modular code.",
    minutes: 160,
    prereqs: ["ts-basic", "js-intermediate"],
    concepts: ["Narrowing", "Generics", "Discriminated unions", "Utility types", "Typed errors", "Async types", "Modules"],
    outcomes: ["Narrow unions safely with typeof, in and discriminants", "Write reusable generic functions and containers", "Model success and failure in the type system", "Use utility types instead of repeating shapes"],
    sections: [
      {
        title: "Type narrowing",
        body: "Inside a branch TypeScript refines a union: after `typeof x === \"string\"` the checker knows `x` is a string. Narrowing also works with `in`, `instanceof`, equality and truthiness checks.",
        code: s`function len(x: string | string[] | null): number {
  if (x === null) return 0;
  if (typeof x === "string") return x.length;
  return x.reduce((n, s) => n + s.length, 0);
}
console.log(len("abc"), len(["a", "bc"]), len(null));`,
        note: "Each early return removes one member of the union for the rest of the function.",
      },
      {
        title: "Generics",
        body: "A generic is a function or type with a type parameter — a placeholder filled in at the call site. It lets you keep type information instead of falling back to `any`.",
        code: s`function first<T>(xs: T[]): T | undefined {
  return xs[0];
}
class Stack<T> {
  private items: T[] = [];
  push(x: T): void { this.items.push(x); }
  pop(): T | undefined { return this.items.pop(); }
}
const s = new Stack<number>(); s.push(1);
console.log(first(["a", "b"]), s.pop());`,
        note: "T is inferred from the argument; Stack<number> prevents pushing a string.",
      },
      {
        title: "Discriminated unions and typed errors",
        body: "Give every variant a shared literal field (the discriminant). `switch` on it and TypeScript knows the other fields. This models Result types where failure is part of the signature.",
        code: s`type Result<T> = { ok: true; value: T } | { ok: false; error: string };
function parseAge(s: string): Result<number> {
  const n = Number(s);
  return Number.isInteger(n) && n >= 0 ? { ok: true, value: n } : { ok: false, error: "bad age: " + s };
}
const r = parseAge("42");
console.log(r.ok ? r.value + 1 : r.error);`,
        note: "If you forget to check r.ok, r.value is a compile error — the checker enforces error handling.",
      },
      {
        title: "Utility types and modules",
        body: "`Partial<T>`, `Pick<T, K>`, `Omit<T, K>`, `Record<K, V>` and `Readonly<T>` derive new types from existing ones. Use `export type` and `import type` to share types between modules without runtime cost.",
        code: s`interface Task { id: number; title: string; done: boolean }
type TaskPatch = Partial<Omit<Task, "id">>;
function update(t: Task, patch: TaskPatch): Task {
  return { ...t, ...patch };
}
const byId: Record<number, Task> = { 1: { id: 1, title: "Ship", done: false } };
console.log(update(byId[1], { done: true }));`,
        note: "Utility types keep one source of truth: change Task and every derived type follows.",
      },
    ],
    pitfalls: ["Casting with as to silence an error instead of narrowing", "Forgetting that Array.prototype.pop returns T | undefined", "Over-generic code where a plain type would be clearer"],
    quiz: [
      { q: "What makes a union discriminated?", a: "Every member has a common property with a distinct literal type, such as kind or ok." },
      { q: "Why prefer unknown to any?", a: "unknown forces you to narrow before use; any disables checking." },
    ],
  }),
  mk("ts", "advanced", {
    id: "ts-advanced",
    title: "TypeScript Systems & Type-Level Design",
    blurb: "Typed data structures, conditional and mapped types, branded types, and performance-aware APIs.",
    minutes: 200,
    prereqs: ["ts-intermediate"],
    concepts: ["Generic data structures", "Comparators", "Conditional types", "Mapped types", "Branded types", "Typed arrays", "Complexity-aware APIs"],
    outcomes: ["Implement typed linked lists and priority queues", "Write mapped and conditional types", "Prevent unit-mixing bugs with branded types", "Choose representations with performance in mind"],
    sections: [
      {
        title: "Typed linked lists and priority queues",
        body: "Generic data structures keep their element type end-to-end. A linked list node holds a value and a pointer to the next node, giving O(1) insert at the head. A binary heap stores a priority queue in an array in O(log n) per operation.",
        code: s`interface ListNode<T> { value: T; next: ListNode<T> | null }
function prepend<T>(head: ListNode<T> | null, value: T): ListNode<T> {
  return { value, next: head };
}
class MinHeap<T> {
  private a: T[] = [];
  constructor(private cmp: (x: T, y: T) => number) {}
  push(v: T) { this.a.push(v); let i = this.a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (this.cmp(this.a[i], this.a[p]) >= 0) break;
      [this.a[i], this.a[p]] = [this.a[p], this.a[i]]; i = p; } }
  get size() { return this.a.length; }
}
const h = new MinHeap<number>((x, y) => x - y); h.push(3); h.push(1);
console.log(prepend(null, 1), h.size);`,
        note: "The comparator is the generic 'ordering' contract — negative, zero or positive.",
      },
      {
        title: "Mapped and conditional types",
        body: "A mapped type transforms every key of another type; a conditional type chooses a type based on a condition. Together they express rules like 'make all methods async' directly in the type system.",
        code: s`type Nullable<T> = { [K in keyof T]: T[K] | null };
type ElementOf<T> = T extends (infer U)[] ? U : never;
interface Row { id: number; name: string }
const blank: Nullable<Row> = { id: null, name: null };
const n: ElementOf<string[]> = "ok";
console.log(blank, n);`,
        note: "infer U 'captures' the element type — it is pattern matching for types.",
      },
      {
        title: "Branded types",
        body: "Structural typing treats two `number`s as interchangeable, even when one is meters and the other seconds. A brand adds a phantom tag so the checker keeps them apart with zero runtime cost.",
        code: s`type Brand<T, B extends string> = T & { readonly __brand: B };
type Meters = Brand<number, "m">;
type Seconds = Brand<number, "s">;
const m = (n: number) => n as Meters;
const s = (n: number) => n as Seconds;
const speed = (d: Meters, t: Seconds): number => d / t;
console.log(speed(m(100), s(9.58)).toFixed(2));
// speed(s(1), m(2)); // compile error: arguments swapped`,
        note: "Branding is how real systems separate UserId from OrderId, or sanitized from raw HTML.",
      },
      {
        title: "Performance-aware design",
        body: "Types describe correctness; algorithms describe cost. Expose APIs whose complexity is obvious (`has` is O(1), `find` is O(n)). Use typed arrays for dense numeric data and measure with `performance.now()`.",
        code: s`class IndexedList<T extends { id: number }> {
  private byId = new Map<number, T>();
  constructor(items: T[]) { for (const it of items) this.byId.set(it.id, it); }
  get(id: number): T | undefined { return this.byId.get(id); } // O(1)
}
const idx = new IndexedList([{ id: 7, label: "seven" }]);
console.log(idx.get(7)?.label, new Uint32Array(4).byteLength);`,
        note: "The constructor pays O(n) once so every get is O(1).",
      },
    ],
    pitfalls: ["Type-level cleverness nobody on the team can read", "Brands that leak: as-casting arbitrary values into a brand", "Assuming a type annotation makes code faster"],
    quiz: [
      { q: "What does `infer` do in a conditional type?", a: "It names a type captured from the matched position so you can use it in the true branch." },
      { q: "Why add a brand to a number?", a: "To stop accidentally mixing semantically different numbers while keeping the runtime value a plain number." },
    ],
  }),

  /* ================================== PYTHON ================================== */
  mk("py", "basic", {
    id: "py-basic",
    title: "Python Foundations",
    blurb: "Readable syntax, core types, control flow, functions, lists and dictionaries — plus reading tracebacks.",
    minutes: 110,
    prereqs: ["js-basic"],
    concepts: ["Variables", "Numbers & strings", "Conditionals", "Loops", "Functions", "Lists", "Dictionaries", "Tracebacks"],
    outcomes: ["Write indentation-correct Python", "Loop over lists and dictionaries", "Define functions with defaults and type hints", "Read a traceback bottom-up"],
    sections: [
      {
        title: "Variables, numbers and strings",
        body: "Python variables are labels pointing at values and need no declaration. Integers have unlimited size. Strings are immutable; f-strings embed expressions with `{}`.",
        code: s`name = "Ada"
age = 36
big = 2 ** 100
print(f"{name} is {age}", type(age), big)
print(7 / 2, 7 // 2, 7 % 2)  # true division, floor division, remainder`,
        note: "Highlight 2 ** 100 — no overflow, unlike JS/Rust fixed-width ints.",
      },
      {
        title: "Conditionals and loops",
        body: "Blocks are defined by indentation, not braces. `for` iterates over any iterable; `range(n)` gives 0..n−1. `elif` chains replace else-if, and `while` repeats until a condition fails.",
        code: s`for i in range(1, 6):
    if i % 2 == 0:
        print(i, "even")
    elif i == 5:
        print(i, "last odd")
    else:
        print(i, "odd")
total = 0
while total < 10:
    total += 3
print(total)`,
        note: "Show an IndentationError on purpose, then fix it.",
      },
      {
        title: "Functions, lists and dictionaries",
        body: "Define functions with `def`. Lists are ordered and mutable; dictionaries map keys to values. Slicing (`xs[1:3]`) and `enumerate` cover most list needs.",
        code: s`def average(nums: list[float]) -> float:
    return sum(nums) / len(nums) if nums else 0.0

scores = {"ada": [90, 72], "alan": [85]}
for who, marks in scores.items():
    print(who, average(marks))
scores["grace"] = []
print(len(scores), list(scores))`,
        note: "The conditional expression handles the empty list edge case in one line.",
      },
      {
        title: "Reading tracebacks",
        body: "A traceback lists calls from oldest to newest — read it from the bottom. The last line names the exception and message; the line above it is where it happened. `KeyError`, `IndexError`, `TypeError` and `NameError` cover most beginner bugs.",
        code: s`data = {"a": 1}
try:
    print(data["b"])
except KeyError as err:
    print("missing key:", err)
print(data.get("b", 0))  # safe lookup with default`,
        note: "Teach .get() as the idiom for 'key may be missing'.",
      },
    ],
    pitfalls: ["Mixing tabs and spaces", "Mutable default arguments like def f(x=[])", "Forgetting that range stops before the end value"],
    quiz: [
      { q: "What is the difference between / and // ?", a: "/ is true division returning a float; // is floor division." },
      { q: "How do you read a traceback?", a: "Bottom-up: the final line names the error; the frame above shows where it occurred in your code." },
    ],
  }),
  mk("py", "intermediate", {
    id: "py-intermediate",
    title: "Python Craft: Comprehensions, Classes & Concurrency",
    blurb: "Comprehensions, closures and generators, exceptions, dataclasses, modules and the collections toolbox.",
    minutes: 170,
    prereqs: ["py-basic"],
    concepts: ["Comprehensions", "Closures", "Generators", "Exceptions", "Dataclasses", "Modules", "deque & set", "asyncio"],
    outcomes: ["Write comprehension-based pipelines", "Handle exceptions with try/except/else/finally", "Model records with dataclasses", "Use deque, set and defaultdict appropriately"],
    sections: [
      {
        title: "Comprehensions, closures and generators",
        body: "A comprehension builds a list, set or dict in one expression. A closure captures variables from its enclosing function. A generator yields values lazily, so it can represent huge or infinite sequences in constant memory.",
        code: s`squares = [x * x for x in range(10) if x % 2 == 0]
lookup = {w: len(w) for w in ["py", "rust"]}
def multiplier(k):
    return lambda x: x * k
triple = multiplier(3)
def naturals():
    n = 0
    while True:
        yield n
        n += 1
gen = naturals()
print(squares, lookup, triple(5), [next(gen) for _ in range(3)])`,
        note: "The generator never builds the whole sequence; each next() resumes where it paused.",
      },
      {
        title: "Exceptions",
        body: "Use `try/except` for expected failure, `else` for code that should run only on success, and `finally` for cleanup. Catch specific exceptions — a bare `except:` hides bugs. Python favors EAFP: easier to ask forgiveness than permission.",
        code: s`def to_int(text):
    try:
        value = int(text)
    except ValueError:
        return None
    else:
        return value
    finally:
        pass  # cleanup would go here
print([to_int(t) for t in ["4", "x", "-2"]])
class ParseError(Exception):
    pass`,
        note: "Custom exception types let callers catch exactly your failure and nothing else.",
      },
      {
        title: "Dataclasses and modules",
        body: "`@dataclass` generates `__init__`, `__repr__` and equality from field annotations — the Python counterpart of a TypeScript interface or Rust struct. Modules are just `.py` files you `import`.",
        code: s`from dataclasses import dataclass
import math

@dataclass(frozen=True)
class Point:
    x: float
    y: float
    def dist(self, other: "Point") -> float:
        return math.hypot(self.x - other.x, self.y - other.y)

print(Point(0, 0).dist(Point(3, 4)), Point(1, 2))`,
        note: "frozen=True makes instances immutable and hashable.",
      },
      {
        title: "Core data structures and async",
        body: "`collections.deque` is a fast double-ended queue; `set` gives O(1) membership; `defaultdict` removes key-initialization boilerplate. For I/O concurrency, `asyncio` runs coroutines cooperatively.",
        code: s`from collections import deque, defaultdict
import asyncio
q = deque([1, 2, 3]); q.append(4); q.popleft()
groups = defaultdict(list)
for w in ["tea", "eat", "tan"]:
    groups["".join(sorted(w))].append(w)
async def fetch(n):
    await asyncio.sleep(0)
    return n * 2
async def main():
    return await asyncio.gather(fetch(1), fetch(2))
print(list(q), dict(groups), asyncio.run(main()))`,
        note: "list.pop(0) is O(n); deque.popleft() is O(1). Choose the right tool.",
      },
    ],
    pitfalls: ["Catching Exception everywhere", "Using a list as a queue (pop(0))", "Mutating a list while iterating over it"],
    quiz: [
      { q: "What does yield do?", a: "It returns a value and suspends the function, keeping its local state for the next call." },
      { q: "Why prefer deque over list for queues?", a: "popleft is O(1); list.pop(0) shifts every element, O(n)." },
    ],
  }),
  mk("py", "advanced", {
    id: "py-advanced",
    title: "Python for Algorithms & CS Theory",
    blurb: "Complexity analysis, heaps and graphs, memoization, memory behavior and profiling.",
    minutes: 220,
    prereqs: ["py-intermediate"],
    concepts: ["Big-O", "heapq", "BFS with deque", "Dijkstra", "lru_cache", "Dynamic programming", "sys.getsizeof", "timeit & cProfile"],
    outcomes: ["Measure algorithms empirically with timeit", "Implement Dijkstra with heapq", "Apply lru_cache and bottom-up DP", "Reason about references, memory and the call stack"],
    sections: [
      {
        title: "Big-O in practice",
        body: "Python hides cost behind friendly syntax: `x in list` is O(n) but `x in set` is O(1). Know the complexity of the operations you use. `timeit` measures real behavior to confirm your analysis.",
        code: s`import timeit
data_list = list(range(20000))
data_set = set(data_list)
print("list", timeit.timeit(lambda: 19999 in data_list, number=200) > 0)
print("set ", timeit.timeit(lambda: 19999 in data_set, number=200) > 0)
t_list = timeit.timeit(lambda: 19999 in data_list, number=200)
t_set = timeit.timeit(lambda: 19999 in data_set, number=200)
print("set is faster:", t_set < t_list)`,
        note: "The ratio between the two timings grows with n — that is what asymptotics mean.",
      },
      {
        title: "Heaps, BFS and Dijkstra",
        body: "`heapq` is a binary min-heap on a plain list: `heappush` and `heappop` are O(log n). Push `(distance, node)` tuples and Dijkstra runs in O((V+E) log V). BFS only needs a `deque`.",
        code: s`import heapq
from collections import deque
graph = {"A": [("B", 1), ("C", 4)], "B": [("C", 2)], "C": []}
dist = {"A": 0}
heap = [(0, "A")]
while heap:
    d, u = heapq.heappop(heap)
    if d > dist.get(u, float("inf")): continue
    for v, w in graph[u]:
        if d + w < dist.get(v, float("inf")):
            dist[v] = d + w
            heapq.heappush(heap, (d + w, v))
print(dist)  # {'A': 0, 'B': 1, 'C': 3}`,
        note: "Stale entries are skipped instead of decreasing keys — simpler and just as fast.",
      },
      {
        title: "Memoization and dynamic programming",
        body: "`functools.lru_cache` memoizes pure functions. Python's recursion limit (about 1000 frames) means deep recursions should be converted to bottom-up tables or explicit stacks.",
        code: s`from functools import lru_cache
@lru_cache(maxsize=None)
def lcs(a: str, b: str) -> int:
    if not a or not b:
        return 0
    if a[0] == b[0]:
        return 1 + lcs(a[1:], b[1:])
    return max(lcs(a[1:], b), lcs(a, b[1:]))
print(lcs("AGGTAB", "GXTXAYB"), lcs.cache_info().hits > 0)`,
        note: "Longest common subsequence: the state is (position in a, position in b).",
      },
      {
        title: "Memory and profiling",
        body: "Every value is a heap object and variables are references, so `b = a` copies a reference, not data. `sys.getsizeof` reveals object size; `tracemalloc` tracks allocations; `cProfile` shows where time goes.",
        code: s`import sys, cProfile, pstats, io
a = [1, 2, 3]
b = a
b.append(4)
print(a, a is b, sys.getsizeof([]), sys.getsizeof(list(range(100))))
def work():
    return sum(i * i for i in range(20000))
pr = cProfile.Profile(); pr.enable(); work(); pr.disable()
out = io.StringIO(); pstats.Stats(pr, stream=out).sort_stats("cumulative").print_stats(3)
print(out.getvalue().splitlines()[0])`,
        note: "Aliasing (a is b) is the source of many 'spooky action' bugs — use copy() or slicing to duplicate.",
      },
    ],
    pitfalls: ["Hitting RecursionError on deep DFS", "Slicing strings inside recursion (O(n) per call)", "Profiling tiny inputs and drawing conclusions"],
    quiz: [
      { q: "How do you avoid RecursionError on a deep DFS?", a: "Use an explicit stack (iterative DFS) or convert to bottom-up DP." },
      { q: "What does lru_cache require of the function?", a: "It should be pure and have hashable arguments." },
    ],
  }),

  /* =================================== RUST =================================== */
  mk("rs", "basic", {
    id: "rs-basic",
    title: "Rust Foundations",
    blurb: "Immutability by default, scalar types, control flow, functions, Vec, HashMap and the friendly compiler.",
    minutes: 140,
    prereqs: ["py-basic"],
    concepts: ["let & mut", "Scalar types", "Control flow", "Functions", "Vec", "HashMap", "Strings", "Compiler errors"],
    outcomes: ["Explain why variables are immutable by default", "Write loops and match expressions", "Use Vec, String and HashMap", "Read a rustc error and apply its suggestion"],
    sections: [
      {
        title: "Variables, mutability and types",
        body: "`let` bindings are immutable unless declared `let mut`. Rust is statically typed with inference: integers are `i32` by default, and you pick widths explicitly (`i64`, `u8`, `usize`). Shadowing creates a new binding with the same name.",
        code: s`fn main() {
    let x = 5;          // immutable
    let mut total = 0;  // mutable
    total += x;
    let total = total as f64 * 1.5; // shadowing with a new type
    println!("{x} {total} {}", i64::MAX);
}`,
        note: "Immutability by default makes data flow easier to reason about — the compiler proves it.",
      },
      {
        title: "Control flow",
        body: "`if` is an expression, so it can produce a value. Loops are `loop`, `while` and `for`. `match` checks every possibility and the compiler complains if you miss one.",
        code: s`fn main() {
    for i in 1..=5 {
        let kind = if i % 2 == 0 { "even" } else { "odd" };
        println!("{i} {kind}");
    }
    let n = 3;
    match n {
        0 => println!("zero"),
        1..=5 => println!("small"),
        _ => println!("big"),
    }
}`,
        note: "1..=5 is inclusive; 1..5 is half-open. The _ arm makes match exhaustive.",
      },
      {
        title: "Functions, Vec, String and HashMap",
        body: "Function parameters and return types are always annotated. The last expression without a semicolon is the return value. `Vec<T>` is the growable array, `String` is owned text and `&str` is a borrowed view of text.",
        code: s`use std::collections::HashMap;

fn average(nums: &[f64]) -> f64 {
    if nums.is_empty() { 0.0 } else { nums.iter().sum::<f64>() / nums.len() as f64 }
}

fn main() {
    let mut v = vec![90.0, 72.0];
    v.push(85.0);
    let mut seen: HashMap<String, usize> = HashMap::new();
    for w in "a b a".split(' ') {
        *seen.entry(w.to_string()).or_insert(0) += 1;
    }
    println!("{:.1} {:?}", average(&v), seen.get("a"));
}`,
        note: "Notice &v: we lend the vector to average instead of giving it away — foreshadowing ownership.",
      },
      {
        title: "Reading compiler errors",
        body: "rustc errors have a code (like E0384), a pointer to the exact span, and usually a `help:` line with the fix. Treat the compiler as a tutor: read the message, then the help.",
        code: s`fn main() {
    let count = 1;
    // count = 2;  // error[E0384]: cannot assign twice to immutable variable
    let mut count = count;
    count += 1;
    println!("{count}");
}`,
        note: "Uncomment the line in the playground: the Problems tab explains E0384 with guidance even offline.",
      },
    ],
    pitfalls: ["Adding a semicolon to the last expression (turns it into the unit type)", "Mixing integer widths without an explicit cast", "Fighting the compiler instead of reading its help text"],
    quiz: [
      { q: "What is the difference between String and &str?", a: "String owns heap text and can grow; &str borrows a view of text owned elsewhere." },
      { q: "Why is let immutable by default?", a: "It prevents accidental mutation and lets the compiler guarantee safety and optimize." },
    ],
  }),
  mk("rs", "intermediate", {
    id: "rs-intermediate",
    title: "Rust Craft: Option, Result, Traits & Iterators",
    blurb: "Model absence and failure in types, structs and enums, traits and generics, closures and iterators.",
    minutes: 200,
    prereqs: ["rs-basic"],
    concepts: ["Option", "Result & ?", "Structs", "Enums & match", "Traits", "Generics", "Iterators", "Collections", "Modules"],
    outcomes: ["Replace null and exceptions with Option and Result", "Design data with structs and enums", "Write generic functions with trait bounds", "Build iterator pipelines"],
    sections: [
      {
        title: "Option, Result and the ? operator",
        body: "Rust has no null and no exceptions. `Option<T>` is `Some(T)` or `None`; `Result<T, E>` is `Ok(T)` or `Err(E)`. The `?` operator returns early with the error, so happy-path code stays flat.",
        code: s`use std::num::ParseIntError;

fn parse_sum(a: &str, b: &str) -> Result<i64, ParseIntError> {
    let x: i64 = a.parse()?;
    let y: i64 = b.parse()?;
    Ok(x + y)
}

fn main() {
    println!("{:?} {:?}", parse_sum("4", "5"), parse_sum("4", "x").is_err());
    let first: Option<&i32> = [1, 2].iter().next();
    println!("{:?}", first.map(|n| n * 10));
}`,
        note: "Compare with JS try/catch and Python exceptions: here failure is visible in the signature.",
      },
      {
        title: "Structs, enums and match",
        body: "Structs group named fields; enums model 'one of these variants' and each variant can carry data. `impl` blocks attach methods. `match` destructures and must cover every variant.",
        code: s`#[derive(Debug)]
struct Rect { w: f64, h: f64 }
impl Rect {
    fn area(&self) -> f64 { self.w * self.h }
}
enum Shape { Circle(f64), Square(Rect) }
fn area(s: &Shape) -> f64 {
    match s {
        Shape::Circle(r) => 3.14159 * r * r,
        Shape::Square(r) => r.area(),
    }
}
fn main() {
    println!("{:.2}", area(&Shape::Circle(2.0)));
    println!("{:?}", Rect { w: 2.0, h: 3.0 });
}`,
        note: "Add a Triangle variant — the compiler lists every match that now needs updating.",
      },
      {
        title: "Traits and generics",
        body: "A trait defines shared behavior. Generic functions declare what they need with bounds (`T: PartialOrd`). The compiler generates specialized code for each concrete type — zero-cost abstraction.",
        code: s`trait Describe { fn describe(&self) -> String; }
impl Describe for i32 { fn describe(&self) -> String { format!("int {}", self) } }
fn largest<T: PartialOrd + Copy>(xs: &[T]) -> T {
    let mut m = xs[0];
    for &x in xs { if x > m { m = x; } }
    m
}
fn main() {
    println!("{} {}", largest(&[3, 9, 2]), 5.describe());
}`,
        note: "Traits are Rust's answer to interfaces; bounds are how generics stay type-safe.",
      },
      {
        title: "Closures, iterators and collections",
        body: "Iterators are lazy and compose with `map`, `filter` and `collect`. Closures capture their environment. `HashSet` and `VecDeque` cover sets and queues.",
        code: s`use std::collections::{HashSet, VecDeque};

fn main() {
    let words = ["apple", "bob", "cat", "apple"];
    let unique: HashSet<&str> = words.iter().copied().collect();
    let lens: Vec<usize> = words.iter().map(|w| w.len()).filter(|&n| n > 3).collect();
    let mut q: VecDeque<i32> = VecDeque::new();
    q.push_back(1); q.push_back(2);
    println!("{} {:?} {:?}", unique.len(), lens, q.pop_front());
}`,
        note: "Nothing runs until collect() pulls values through the pipeline.",
      },
    ],
    pitfalls: ["Calling unwrap() on user input", "Forgetting the ? only works in functions returning Result/Option", "Cloning everything to silence the borrow checker"],
    quiz: [
      { q: "What does ? do on an Err?", a: "It returns early from the enclosing function with that error (converted via From)." },
      { q: "Why must match be exhaustive?", a: "So adding a variant later turns every unhandled case into a compile error instead of a runtime bug." },
    ],
  }),
  mk("rs", "advanced", {
    id: "rs-advanced",
    title: "Rust Systems: Ownership, Lifetimes & Memory",
    blurb: "Ownership, borrowing, lifetimes, stack vs heap, smart pointers, graph algorithms and profiling.",
    minutes: 260,
    prereqs: ["rs-intermediate"],
    concepts: ["Ownership", "Borrowing", "Lifetimes", "Stack vs heap", "Box & Rc", "BinaryHeap", "Dynamic programming", "Profiling"],
    outcomes: ["Predict moves, copies and borrows", "Annotate lifetimes when references are returned", "Explain stack vs heap layout", "Measure performance with Instant and release builds"],
    sections: [
      {
        title: "Ownership and moves",
        body: "Every value has exactly one owner. Assigning or passing a non-`Copy` value *moves* it; the old binding becomes unusable. When the owner goes out of scope the value is dropped — no garbage collector, no leaks, no double free.",
        code: s`fn consume(s: String) -> usize { s.len() }

fn main() {
    let a = String::from("hello");
    let b = a;                  // a is MOVED into b
    // println!("{a}");         // error[E0382]: borrow of moved value: a
    let n = consume(b.clone()); // clone = explicit deep copy
    println!("{b} {n}");
}`,
        note: "Uncomment the println line in the playground and read the E0382 explanation.",
      },
      {
        title: "Borrowing and the aliasing rule",
        body: "References borrow without taking ownership. At any time you may have *either* any number of shared `&T` borrows *or* exactly one `&mut T` — never both. This single rule eliminates data races and iterator invalidation at compile time.",
        code: s`fn push_twice(v: &mut Vec<i32>, x: i32) { v.push(x); v.push(x); }

fn main() {
    let mut v = vec![1];
    let first = &v[0];          // shared borrow starts
    println!("{first}");        // ...last use: borrow ends here (NLL)
    push_twice(&mut v, 7);      // now a unique &mut borrow is fine
    println!("{:?}", v);
}`,
        note: "Move the println after push_twice to trigger E0502 and discuss why the borrow must end first.",
      },
      {
        title: "Lifetimes, stack and heap",
        body: "Lifetimes name how long a reference is valid, so the compiler can prove it never outlives its data. Stack frames hold fixed-size values and vanish on return; `Box<T>`, `Vec<T>` and `String` keep their payload on the heap and a small handle on the stack. `Rc<T>` shares ownership with reference counting.",
        code: s`fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

use std::rc::Rc;

fn main() {
    let x = 5i32;                 // stack
    let boxed = Box::new(5i32);   // heap, 4 bytes
    let shared = Rc::new(String::from("shared"));
    let again = Rc::clone(&shared);
    println!("{} {} {} {}", longest("hi", "there"), x + *boxed, Rc::strong_count(&shared), again);
    println!("{} {}", std::mem::size_of::<Box<i32>>(), std::mem::size_of::<Vec<i32>>());
}`,
        note: "size_of::<Vec<i32>>() is 24 bytes: pointer + capacity + length. The elements live elsewhere.",
      },
      {
        title: "Algorithms and profiling",
        body: "Rust gives C-like speed, so algorithmic complexity dominates. `BinaryHeap` + `Reverse` implements Dijkstra; a `Vec` table implements bottom-up DP. Always benchmark with `cargo run --release` — debug builds can be 10–100× slower — and time sections with `std::time::Instant`.",
        code: s`use std::time::Instant;

fn main() {
    let start = Instant::now();
    let mut table = vec![0u64; 91];
    table[1] = 1;
    for i in 2..=90 { table[i] = table[i - 1] + table[i - 2]; }
    println!("fib(90) = {} in {:?}", table[90], start.elapsed());
}`,
        note: "Use perf / flamegraph / criterion for serious profiling; Instant is the first-aid kit.",
      },
    ],
    pitfalls: ["Holding a borrow across a mutation (E0502/E0499)", "Returning a reference to a local (E0515)", "Benchmarking a debug build"],
    quiz: [
      { q: "State the borrowing rule.", a: "Any number of shared references or exactly one mutable reference at a time — never both." },
      { q: "What lives on the stack for a Vec<i32>?", a: "A 3-word handle (pointer, capacity, length); the elements are in a heap allocation." },
    ],
  }),
];

export const MODULE_BY_ID: Record<string, Module> = Object.fromEntries(MODULES.map((m) => [m.id, m]));

export function moduleFor(lang: Lang, tier: Tier): Module {
  return MODULES.find((m) => m.lang === lang && m.tier === tier)!;
}
