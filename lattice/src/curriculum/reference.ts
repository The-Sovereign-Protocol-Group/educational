import type { Lang } from "@/types";

export interface Bridge {
  id: string;
  concept: string;
  note: string;
  code: Record<Lang, string>;
}

const s = String.raw;

export const BRIDGES: Bridge[] = [
  {
    id: "variables",
    concept: "Variables & constants",
    note: "Immutable by default in Rust; const-first by convention in JS/TS; Python relies on naming conventions.",
    code: {
      js: s`const limit = 10;
let count = 0;`,
      ts: s`const limit: number = 10;
let count = 0; // inferred number`,
      py: s`LIMIT = 10  # constant by convention
count = 0`,
      rs: s`let limit: i64 = 10;
let mut count = 0;`,
    },
  },
  {
    id: "struct",
    concept: "Records: object / interface / dataclass / struct",
    note: "All four model a named bundle of fields. TS and Rust check the shape at compile time.",
    code: {
      js: s`const user = { id: 1, name: "Ada" };`,
      ts: s`interface User { id: number; name: string }
const user: User = { id: 1, name: "Ada" };`,
      py: s`@dataclass
class User:
    id: int
    name: str
user = User(1, "Ada")`,
      rs: s`struct User { id: u32, name: String }
let user = User { id: 1, name: "Ada".to_string() };`,
    },
  },
  {
    id: "function",
    concept: "Functions",
    note: "Rust returns the last expression (no semicolon); the others use return.",
    code: {
      js: s`function add(a, b) { return a + b; }`,
      ts: s`function add(a: number, b: number): number {
  return a + b;
}`,
      py: s`def add(a: int, b: int) -> int:
    return a + b`,
      rs: s`fn add(a: i64, b: i64) -> i64 {
    a + b
}`,
    },
  },
  {
    id: "loop",
    concept: "Looping over a list",
    note: "Rust iterates by reference (&) unless you consume the collection.",
    code: {
      js: s`for (const x of items) console.log(x);`,
      ts: s`for (const x of items) console.log(x);`,
      py: s`for x in items:
    print(x)`,
      rs: s`for x in &items {
    println!("{x}");
}`,
    },
  },
  {
    id: "map",
    concept: "Transform a list (map)",
    note: "Rust iterators are lazy until collect().",
    code: {
      js: s`const doubled = nums.map((x) => x * 2);`,
      ts: s`const doubled: number[] = nums.map((x) => x * 2);`,
      py: s`doubled = [x * 2 for x in nums]`,
      rs: s`let doubled: Vec<i64> = nums.iter().map(|x| x * 2).collect();`,
    },
  },
  {
    id: "dict",
    concept: "Hash map / dictionary",
    note: "Rust's HashMap::get returns Option — absence is part of the type.",
    code: {
      js: s`const m = new Map();
m.set("a", 1);
m.get("a"); // 1 or undefined`,
      ts: s`const m = new Map<string, number>();
m.set("a", 1);
m.get("a"); // number | undefined`,
      py: s`m = {}
m["a"] = 1
m.get("a")  # 1 or None`,
      rs: s`let mut m: HashMap<String, i64> = HashMap::new();
m.insert("a".into(), 1);
m.get("a"); // Option<&i64>`,
    },
  },
  {
    id: "errors",
    concept: "Failure handling",
    note: "JS/TS/Python use exceptions; Rust encodes failure in Result so callers cannot ignore it.",
    code: {
      js: s`try { JSON.parse(text); } catch (e) { handle(e); }`,
      ts: s`type Result<T> = { ok: true; value: T } | { ok: false; error: string };`,
      py: s`try:
    int(text)
except ValueError:
    handle()`,
      rs: s`match text.parse::<i64>() {
    Ok(n) => n,
    Err(e) => handle(e),
}`,
    },
  },
  {
    id: "optional",
    concept: "Optional values",
    note: "TS has strictNullChecks, Python has Optional hints, Rust has Option<T> with no null at all.",
    code: {
      js: s`const city = user.address?.city ?? "unknown";`,
      ts: s`function city(u: { address?: { city: string } }): string {
  return u.address?.city ?? "unknown";
}`,
      py: s`city = user.address.city if user.address else "unknown"`,
      rs: s`let city = user.address.as_ref().map(|a| a.city.as_str()).unwrap_or("unknown");`,
    },
  },
  {
    id: "generics",
    concept: "Generics",
    note: "TS erases generics; Rust monomorphizes them (a specialized copy per type).",
    code: {
      js: s`// dynamic typing: no syntax needed
const first = (xs) => xs[0];`,
      ts: s`function first<T>(xs: T[]): T | undefined { return xs[0]; }`,
      py: s`T = TypeVar("T")
def first(xs: list[T]) -> T | None:
    return xs[0] if xs else None`,
      rs: s`fn first<T: Copy>(xs: &[T]) -> Option<T> {
    xs.first().copied()
}`,
    },
  },
];

export interface ComplexityRow {
  name: string;
  best: string;
  average: string;
  worst: string;
  space: string;
  note: string;
}

export const ALGORITHMS: ComplexityRow[] = [
  { name: "Linear search", best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)", note: "Works on unsorted data" },
  { name: "Binary search", best: "O(1)", average: "O(log n)", worst: "O(log n)", space: "O(1)", note: "Requires sorted random-access data" },
  { name: "Insertion sort", best: "O(n)", average: "O(n²)", worst: "O(n²)", space: "O(1)", note: "Great for tiny or nearly sorted input" },
  { name: "Merge sort", best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)", space: "O(n)", note: "Stable; predictable" },
  { name: "Quicksort", best: "O(n log n)", average: "O(n log n)", worst: "O(n²)", space: "O(log n)", note: "Fast in practice; pivot choice matters" },
  { name: "Hash table lookup", best: "O(1)", average: "O(1)", worst: "O(n)", space: "O(n)", note: "Worst case on pathological collisions" },
  { name: "BFS / DFS", best: "O(V+E)", average: "O(V+E)", worst: "O(V+E)", space: "O(V)", note: "BFS = fewest hops; DFS = reachability, ordering" },
  { name: "Dijkstra (binary heap)", best: "O((V+E) log V)", average: "O((V+E) log V)", worst: "O((V+E) log V)", space: "O(V)", note: "Non-negative weights only" },
  { name: "DP over n×m table", best: "O(nm)", average: "O(nm)", worst: "O(nm)", space: "O(nm)", note: "Often reducible to O(min(n,m)) space" },
];

export interface StructureRow {
  name: string;
  access: string;
  search: string;
  insert: string;
  remove: string;
}

export const STRUCTURES: StructureRow[] = [
  { name: "Array / Vec / list", access: "O(1)", search: "O(n)", insert: "O(n)*", remove: "O(n)" },
  { name: "Linked list", access: "O(n)", search: "O(n)", insert: "O(1)†", remove: "O(1)†" },
  { name: "Stack (array)", access: "O(n)", search: "O(n)", insert: "O(1)", remove: "O(1)" },
  { name: "Queue (ring / deque)", access: "O(n)", search: "O(n)", insert: "O(1)", remove: "O(1)" },
  { name: "Hash map / set", access: "—", search: "O(1) avg", insert: "O(1) avg", remove: "O(1) avg" },
  { name: "Balanced BST", access: "O(log n)", search: "O(log n)", insert: "O(log n)", remove: "O(log n)" },
  { name: "Binary heap", access: "O(1) min", search: "O(n)", insert: "O(log n)", remove: "O(log n)" },
];

export const GROWTH: { name: string; f: (n: number) => number; color: string }[] = [
  { name: "O(1)", f: () => 1, color: "#34d399" },
  { name: "O(log n)", f: (n) => Math.log2(Math.max(n, 1)), color: "#5eead4" },
  { name: "O(n)", f: (n) => n, color: "#60a5fa" },
  { name: "O(n log n)", f: (n) => n * Math.log2(Math.max(n, 1)), color: "#fbbf24" },
  { name: "O(n²)", f: (n) => n * n, color: "#fb923c" },
  { name: "O(2ⁿ)", f: (n) => Math.pow(2, n), color: "#fb7185" },
];
