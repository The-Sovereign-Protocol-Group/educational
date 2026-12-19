import type { CurriculumModule } from "../types";
import { hints, suite } from "./helpers";

const twoSumSolution = `function twoSum(nums, target) {
  const firstSeen = new Map();
  for (let j = 0; j < nums.length; j++) {
    const i = firstSeen.get(target - nums[j]);
    if (i !== undefined) return [i, j];
    if (!firstSeen.has(nums[j])) firstSeen.set(nums[j], j);
  }
  return [];
}`;

const pathSolution = `function shortestPath(graph, start, end) {
  if (start === end) return [start];
  const parent = new Map([[start, null]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    for (const next of graph[node] ?? []) {
      if (parent.has(next)) continue;
      parent.set(next, node);
      if (next === end) {
        const path = [];
        for (let cur = end; cur !== null; cur = parent.get(cur)) path.push(cur);
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}`;

const coinSolution = `function coinChange(coins, amount) {
  const best = new Array(amount + 1).fill(Infinity);
  best[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) {
      if (coin <= a && best[a - coin] + 1 < best[a]) {
        best[a] = best[a - coin] + 1;
      }
    }
  }
  return best[amount] === Infinity ? -1 : best[amount];
}`;

const emitterSolution = `class EventEmitter {
  #events = new Map();

  #add(event, listener, once) {
    const entries = this.#events.get(event) ?? [];
    entries.push({ listener, once });
    this.#events.set(event, entries);
    return this;
  }

  on(event, listener) {
    return this.#add(event, listener, false);
  }

  once(event, listener) {
    return this.#add(event, listener, true);
  }

  off(event, listener) {
    const entries = this.#events.get(event);
    if (!entries) return this;
    const index = entries.findIndex((entry) => entry.listener === listener);
    if (index !== -1) entries.splice(index, 1);
    return this;
  }

  emit(event, ...args) {
    const entries = this.#events.get(event);
    if (!entries || entries.length === 0) return false;
    for (const entry of [...entries]) {
      if (entry.once) {
        const at = entries.indexOf(entry);
        if (at !== -1) entries.splice(at, 1);
      }
      entry.listener.apply(this, args);
    }
    return true;
  }

  listenerCount(event) {
    return this.#events.get(event)?.length ?? 0;
  }
}`;

export const advancedModules: CurriculumModule[] = [
  {
    id: "complexity-profiling",
    tier: "advanced",
    order: 1,
    title: "Complexity & Profiling",
    summary: "Predict how code scales, trade memory for speed on purpose, and measure instead of guessing.",
    topics: ["Time/space complexity", "Big-O trade-offs", "Performance profiling"],
    minutes: 45,
    prerequisites: ["array-pipelines", "recursion-structures"],
    lesson: [
      {
        type: "mental",
        title: "Mental model: what happens when the input doubles?",
        body: "Big-O is not about seconds. It is about the *shape* of growth. Double the input: if the work doubles, it is **O(n)**; if it quadruples, **O(n²)**; if it barely grows, **O(log n)** or **O(1)**. Pick the shape first and micro-optimise never.",
      },
      {
        type: "snippet",
        title: "Try it: watch O(n²) bend away from O(n)",
        caption: "Double `size` repeatedly. One column quadruples, the other doubles.",
        code: `const size = 4000;
const data = Array.from({ length: size }, (_, i) => i);

function hasDupSlow(a) {            // O(n²) time, O(1) space
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++) if (a[i] === a[j]) return true;
  return false;
}
function hasDupFast(a) {            // O(n) time, O(n) space
  const seen = new Set();
  for (const x of a) { if (seen.has(x)) return true; seen.add(x); }
  return false;
}

const time = (label, fn) => {
  const t = performance.now();
  fn();
  console.log(label.padEnd(10), (performance.now() - t).toFixed(2) + " ms");
};
time("slow O(n²)", () => hasDupSlow(data));
time("fast O(n)", () => hasDupFast(data));`,
      },
      {
        type: "text",
        title: "Time vs. space: spend memory to buy speed",
        body: [
          "The fast version above is faster because it *remembers*: a `Set` costs O(n) extra memory but replaces an inner loop with an O(1) lookup. This is the most common trade you will make: a hash map, a cache, a precomputed table.",
          "Spend memory when time is the bottleneck; spend time when memory is.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: a tiny profiler",
        caption: "Use the median, not the average: one slow run (GC, JIT warm-up) skews a mean.",
        code: `function profile(fn, runs = 15) {
  fn(); // warm-up so the JIT has compiled it
  const times = [];
  for (let i = 0; i < runs; i++) {
    const t = performance.now();
    fn();
    times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  return { min: times[0], median: times[runs >> 1], max: times[runs - 1] };
}

const arr = Array.from({ length: 200000 }, (_, i) => (i * 7919) % 10007);
console.log("sort  ", profile(() => [...arr].sort((a, b) => a - b)));
console.log("filter", profile(() => arr.filter((x) => x % 2)));`,
      },
      {
        type: "warn",
        body: "Micro-benchmarks lie when the optimiser deletes work whose result you never use, or when the input is too small to matter. Use realistic sizes, use the result, and measure the real bottleneck before rewriting anything.",
      },
    ],
    challenge: {
      id: "two-sum",
      title: "Two-sum in linear time",
      fnName: "twoSum",
      prompt: [
        "Write `twoSum(nums, target)` returning `[i, j]` with `i < j` and `nums[i] + nums[j] === target`. Choose the pair whose `j` is smallest, and for that `j` the smallest `i`.",
        "If no pair exists, return `[]`. An element may not be used twice.",
      ],
      constraints: ["Up to 200,000 numbers: an O(n²) double loop will time out.", "Values may be negative or zero; duplicates are allowed."],
      examples: [
        { input: "twoSum([2, 7, 11, 15], 9)", output: "[0, 1]" },
        { input: "twoSum([3, 2, 4], 6)", output: "[1, 2]" },
      ],
      edgeNotes: ["Check for the complement *before* adding the current value, so an element never pairs with itself.", "Keep the *first* index of repeated values."],
      plan: ["Scan left to right.", "Look up target - current in a Map of earlier values.", "Record the current value after the lookup."],
      starter: {
        js: `// Find indices i < j with nums[i] + nums[j] === target, in O(n).
function twoSum(nums, target) {
  // your code here
}
`,
        ts: `function twoSum(nums: number[], target: number): number[] {
  // your code here
}
`,
      },
      solution: twoSumSolution,
      tests: suite("twosum", [
        ["v", "Pair at the start", "twoSum([2, 7, 11, 15], 9)", "[0, 1]"],
        ["v", "Pair in the middle/end", "twoSum([3, 2, 4], 6)", "[1, 2]"],
        ["v", "No pair", "twoSum([1, 2, 3], 100)", "[]"],
        ["h", "Edge: duplicate values", "twoSum([3, 3], 6)", "[0, 1]"],
        ["h", "Edge: negatives", "twoSum([-3, 4, 3, 90], 0)", "[0, 2]"],
        ["h", "Edge: zeros", "twoSum([0, 4, 3, 0], 0)", "[0, 3]"],
        ["h", "Edge: empty array", "twoSum([], 5)", "[]"],
        ["h", "Edge: one element never pairs with itself", "twoSum([5, 1], 10)", "[]"],
        ["h", "Edge: repeated values keep the first index", "twoSum([1, 1, 1], 2)", "[0, 1]"],
        ["p", "Speed: 200,000 numbers", "twoSum(Array.from({ length: 200000 }, (_, i) => i), 399997)", "[199998, 199999]", 150],
      ]),
      hints: hints(
        "For each number, there is exactly one partner that would complete the sum. Instead of searching for it with a second loop, can you *look it up* in constant time?",
        "Walk the array once. Keep a `Map` from value to the index where you first saw it. For every `nums[j]`, ask the map for `target - nums[j]`, and only afterwards store `nums[j]`.",
        "The lookup happens before the insert, so a number can never pair with itself. `firstSeen.has(nums[j])` guards the insert so repeated values keep their earliest index, which is what makes `[1,1,1]` return `[0,1]`. Total cost: one pass, O(n) time and O(n) space, trading memory for the inner loop you removed.",
        twoSumSolution,
      ),
    },
  },
  {
    id: "graph-traversal",
    tier: "advanced",
    order: 2,
    title: "Graph & Tree Traversal",
    summary: "Walk networks breadth-first and depth-first, avoid cycles, and find shortest routes.",
    topics: ["Graphs", "Tree traversal", "BFS / DFS"],
    minutes: 50,
    prerequisites: ["recursion-structures"],
    lesson: [
      {
        type: "mental",
        title: "Mental model: ripples vs. a maze runner",
        body: "**BFS** (breadth-first) spreads like ripples in a pond: everything one step away, then two steps away. The first time it touches a node is by a shortest route. **DFS** (depth-first) is a maze runner who goes as deep as possible before backing up. It is great for exploring everything, ordering, and detecting cycles.",
      },
      {
        type: "snippet",
        title: "Try it: a graph is just an adjacency map",
        caption: "Add an edge from E back to A and confirm the `seen` set prevents an infinite loop.",
        code: `const graph = {
  A: ["B", "C"],
  B: ["D"],
  C: ["D", "E"],
  D: ["F"],
  E: ["F"],
  F: [],
};

function bfsOrder(start) {
  const seen = new Set([start]);
  const queue = [start];
  const order = [];
  while (queue.length) {
    const node = queue.shift();
    order.push(node);
    for (const next of graph[node] ?? []) {
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return order;
}
console.log(bfsOrder("A").join(" → "));`,
      },
      {
        type: "snippet",
        title: "Try it: DFS, recursive and with a stack",
        code: `const tree = { v: 1, kids: [{ v: 2, kids: [{ v: 4, kids: [] }] }, { v: 3, kids: [] }] };

function dfsRec(n, out = []) {
  out.push(n.v);
  n.kids.forEach((k) => dfsRec(k, out));
  return out;
}
function dfsIter(root) {
  const out = [], stack = [root];
  while (stack.length) {
    const n = stack.pop();
    out.push(n.v);
    for (let i = n.kids.length - 1; i >= 0; i--) stack.push(n.kids[i]);
  }
  return out;
}
console.log(dfsRec(tree), dfsIter(tree));`,
      },
      {
        type: "text",
        title: "The two rules that prevent every traversal bug",
        body: [
          "**Mark nodes as seen when you enqueue them**, not when you dequeue them, or the same node is queued many times. **Never trust the graph to be acyclic:** a `seen` set is what turns an infinite loop into a finished walk.",
          "Remember where you came from: store a `parent` for each node on discovery and you can rebuild the route backwards from the destination.",
        ],
      },
      {
        type: "tip",
        body: "Both BFS and DFS cost O(V + E): each node and each edge is handled once. A grid is also a graph where each cell has up to four neighbours.",
      },
    ],
    challenge: {
      id: "shortest-path",
      title: "Shortest route through a graph",
      fnName: "shortestPath",
      prompt: [
        "Write `shortestPath(graph, start, end)`. `graph` maps each node to an array of neighbours. Return the list of nodes from `start` to `end` using the fewest edges, or `null` if `end` is unreachable.",
        "When several shortest paths exist, explore neighbours in the listed order and return the first one BFS discovers.",
      ],
      constraints: ["Graphs may contain cycles.", "A neighbour may not have its own key in the graph.", "Chains can be 100,000 nodes long, so recursion is not safe."],
      examples: [
        { input: 'shortestPath({A:["B","C"],B:["D"],C:["D","E"],D:["F"],E:["F"],F:[]}, "A", "F")', output: '["A", "B", "D", "F"]' },
        { input: 'shortestPath({A:["B"],B:[],C:[]}, "A", "C")', output: "null" },
      ],
      edgeNotes: ["`start === end` is a path of one node.", "Use `graph[node] ?? []` for nodes without an entry."],
      plan: ["BFS with a queue and a parent Map.", "Record the parent on first discovery.", "When you reach `end`, walk the parents back."],
      starter: {
        js: `// BFS: fewest-edge path from start to end, or null.
function shortestPath(graph, start, end) {
  // your code here
}
`,
        ts: `type Graph = Record<string, string[]>;

function shortestPath(graph: Graph, start: string, end: string): string[] | null {
  // your code here
}
`,
      },
      solution: pathSolution,
      tests: suite("path", [
        ["v", "Finds a shortest route", 'shortestPath({A:["B","C"],B:["D"],C:["D","E"],D:["F"],E:["F"],F:[]}, "A", "F")', '["A", "B", "D", "F"]'],
        ["v", "Unreachable returns null", 'shortestPath({A:["B"],B:[],C:[]}, "A", "C")', "null"],
        ["v", "Start equals end", 'shortestPath({A:["B"],B:[]}, "A", "A")', '["A"]'],
        ["h", "Edge: cycles terminate", 'shortestPath({A:["B"],B:["A","C"],C:["A"]}, "A", "C")', '["A", "B", "C"]'],
        ["h", "Edge: neighbour without its own entry", 'shortestPath({A:["Z"]}, "A", "Z")', '["A", "Z"]'],
        ["h", "Edge: empty graph, different nodes", 'shortestPath({}, "A", "B")', "null"],
        ["h", "Edge: prefers the shorter of two routes", 'shortestPath({A:["B","D"],B:["C"],C:["E"],D:["E"],E:[]}, "A", "E")', '["A", "D", "E"]'],
        ["h", "Edge: self loop is harmless", 'shortestPath({A:["A","B"],B:[]}, "A", "B")', '["A", "B"]'],
        ["p", "Speed + safety: chain of 100,001 nodes", '(() => { const g = {}; for (let i = 0; i < 100000; i++) g["n" + i] = ["n" + (i + 1)]; g.n100000 = []; return shortestPath(g, "n0", "n100000").length; })()', "100001", 600],
      ]),
      hints: hints(
        "Which traversal is guaranteed to touch a node by the fewest number of steps the first time it reaches it: breadth-first or depth-first?",
        "Use BFS with a queue. Keep a `Map` of `node → parent` that doubles as your `seen` set. When you discover `end`, follow parents back to `start` and reverse.",
        "Mark nodes *when discovered* (`parent.set`) so each is queued at most once, which also handles cycles and self-loops. Iterating with a `head` index instead of `shift()` keeps dequeuing O(1). `graph[node] ?? []` tolerates leaf nodes with no key. The path rebuild loop stops when it reaches `start`, whose parent is `null`. Everything is iterative, so a 100,000-node chain cannot overflow the call stack.",
        pathSolution,
      ),
    },
  },
  {
    id: "dp-memoization",
    tier: "advanced",
    order: 3,
    title: "Dynamic Programming & Memoization",
    summary: "Turn exponential recursion into polynomial work by remembering sub-answers.",
    topics: ["Dynamic programming", "Memoization", "Optimal substructure"],
    minutes: 55,
    prerequisites: ["complexity-profiling"],
    lesson: [
      {
        type: "mental",
        title: "Mental model: never solve the same puzzle twice",
        body: "Naive recursion often re-solves identical sub-problems thousands of times. **Memoization** writes each answer on a sticky note the first time (top-down). **Dynamic programming** fills a table from the smallest sub-problems up (bottom-up). Both need the same two ingredients: overlapping sub-problems and an optimal answer built from optimal sub-answers.",
      },
      {
        type: "snippet",
        title: "Try it: exponential vs. memoized Fibonacci",
        caption: "Raise `n` to 40 for the naive version and feel the difference, then let the timeout stop it.",
        code: `let calls = 0;
function fibSlow(n) {
  calls++;
  return n < 2 ? n : fibSlow(n - 1) + fibSlow(n - 2);
}

function memoize(fn) {
  const cache = new Map();
  return (n) => {
    if (!cache.has(n)) cache.set(n, fn(n));
    return cache.get(n);
  };
}
const fibFast = memoize((n) => (n < 2 ? n : fibFast(n - 1) + fibFast(n - 2)));

console.log(fibSlow(25), "needed", calls, "calls");
console.log(fibFast(90));`,
      },
      {
        type: "text",
        title: "From recursion to a table",
        body: [
          "To design a DP: (1) define the sub-problem in words (\"fewest coins to make amount a\"), (2) write the recurrence (`best[a] = 1 + min(best[a - coin])`), (3) choose the order that fills smaller cases first, (4) decide the answer cell.",
          "Greedy shortcuts (always take the biggest coin) look attractive but fail when the optimum needs a smaller piece early. DP checks every option.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: bottom-up table, with a greedy trap",
        caption: "Greedy picks 4+1+1 for 6; DP finds 3+3.",
        code: `function greedy(coins, amount) {
  let n = 0;
  for (const c of [...coins].sort((a, b) => b - a)) {
    n += Math.floor(amount / c);
    amount %= c;
  }
  return amount === 0 ? n : -1;
}

function dp(coins, amount) {
  const best = Array(amount + 1).fill(Infinity);
  best[0] = 0;
  for (let a = 1; a <= amount; a++)
    for (const c of coins)
      if (c <= a) best[a] = Math.min(best[a], best[a - c] + 1);
  return best[amount] === Infinity ? -1 : best[amount];
}
console.log("greedy", greedy([1, 3, 4], 6), "dp", dp([1, 3, 4], 6));`,
      },
      {
        type: "tip",
        body: "Memoization is easier to write (add a cache to a recursive function) but can overflow the stack on deep inputs. Bottom-up tables use a loop, so they scale to bigger inputs and often allow you to keep only the last few rows to save space.",
      },
    ],
    challenge: {
      id: "coin-change",
      title: "Fewest coins",
      fnName: "coinChange",
      prompt: [
        "Write `coinChange(coins, amount)` returning the **fewest** coins needed to make exactly `amount`, using any number of each coin value.",
        "Return `-1` if the amount cannot be made. An amount of 0 needs 0 coins.",
      ],
      constraints: ["Coin values are positive integers.", "`amount` can be up to 100,000, so exponential recursion will time out.", "A greedy approach is wrong for some coin sets."],
      examples: [
        { input: "coinChange([1, 2, 5], 11)", output: "3", note: "5 + 5 + 1" },
        { input: "coinChange([2], 3)", output: "-1" },
      ],
      edgeNotes: ["`[1, 3, 4]` with 6 needs 2 coins (3 + 3), not 3.", "Use `Infinity` to mean \"not reachable yet\"."],
      plan: ["best[a] = fewest coins for amount a; best[0] = 0.", "For each a, try every coin that fits.", "Return -1 if best[amount] is still Infinity."],
      starter: {
        js: `// Fewest coins that sum to amount, or -1.
function coinChange(coins, amount) {
  // your code here
}
`,
        ts: `function coinChange(coins: number[], amount: number): number {
  // your code here
}
`,
      },
      solution: coinSolution,
      tests: suite("coins", [
        ["v", "Classic case", "coinChange([1, 2, 5], 11)", "3"],
        ["v", "Impossible amount", "coinChange([2], 3)", "-1"],
        ["v", "Zero amount", "coinChange([1], 0)", "0"],
        ["h", "Edge: greedy fails here", "coinChange([1, 3, 4], 6)", "2"],
        ["h", "Edge: no coins", "coinChange([], 5)", "-1"],
        ["h", "Edge: large awkward coins", "coinChange([186, 419, 83, 408], 6249)", "20"],
        ["h", "Edge: coin larger than amount", "coinChange([5, 10], 3)", "-1"],
        ["h", "Edge: exact single coin", "coinChange([7], 7)", "1"],
        ["p", "Speed: amount 100,000", "coinChange([1, 2, 5, 10, 20, 50, 100, 200], 100000)", "500", 200],
      ]),
      hints: hints(
        "Suppose you already knew the fewest coins for every smaller amount. How would that tell you the answer for the current amount?",
        "Make an array `best` where `best[a]` is the fewest coins for amount `a`. For each amount, try every coin: `best[a - coin] + 1`. Seed `best[0] = 0` and fill from small to large.",
        "`Infinity` marks amounts not yet reachable; adding 1 to it stays `Infinity`, so unreachable sub-amounts never win the comparison. Checking `coin <= a` avoids negative indexes. Because `a` increases, every `best[a - coin]` is final before it is read. Complexity is O(amount × coins) time and O(amount) space, which handles 100,000 easily where plain recursion would explode.",
        coinSolution,
      ),
    },
  },
  {
    id: "events-concurrency",
    tier: "advanced",
    order: 4,
    title: "Event Emitters & Concurrency",
    summary: "Decouple code with events, and keep many async tasks under control.",
    topics: ["Custom event emitters", "Concurrency patterns", "Async queues"],
    minutes: 55,
    prerequisites: ["async-errors", "closures-state"],
    lesson: [
      {
        type: "mental",
        title: "Mental model: a radio station",
        body: "An **event emitter** is a radio station. Senders broadcast on a channel (`emit`) without knowing who listens; listeners tune in (`on`) and out (`off`). Neither side imports the other, so you can add features by adding listeners instead of editing the sender.",
      },
      {
        type: "snippet",
        title: "Try it: a minimal emitter",
        caption: "Add `once` support: a listener that fires a single time.",
        code: `class Emitter {
  #map = new Map();
  on(event, fn) {
    this.#map.set(event, [...(this.#map.get(event) ?? []), fn]);
    return this;
  }
  emit(event, ...args) {
    const fns = this.#map.get(event) ?? [];
    fns.forEach((fn) => fn(...args));
    return fns.length > 0;
  }
}

const bus = new Emitter();
bus.on("order", (id) => console.log("kitchen got", id));
bus.on("order", (id) => console.log("billing got", id));
console.log(bus.emit("order", 42), bus.emit("nobody"));`,
      },
      {
        type: "text",
        title: "Concurrency is about limits, not speed",
        body: [
          "JavaScript runs one piece of code at a time but can have many async operations *in flight*. Firing 10,000 requests at once would hammer a server; awaiting them one by one wastes time. A **concurrency limit** (a worker pool) is the middle path: always keep up to N tasks running, start the next the moment one finishes.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: a pool that never exceeds its limit",
        caption: "Change `limit` to 1, then 5, and compare total time and peak concurrency.",
        code: `async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0, active = 0, peak = 0;

  async function lane() {
    while (next < items.length) {
      const i = next++;
      active++; peak = Math.max(peak, active);
      results[i] = await worker(items[i], i);
      active--;
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return { results, peak };
}

const t = performance.now();
const { results, peak } = await mapLimit([1, 2, 3, 4, 5, 6], 2, async (n) => {
  await new Promise((r) => setTimeout(r, 50));
  return n * n;
});
console.log(results, "peak:", peak, "time:", Math.round(performance.now() - t) + "ms");`,
      },
      {
        type: "warn",
        body: "Emitters leak. A listener that is never removed keeps its whole closure alive. Return an unsubscribe function or call `off` in cleanup. Also decide what happens when a listener throws or modifies the listener list during `emit`: copy the list before iterating.",
      },
    ],
    challenge: {
      id: "event-emitter",
      title: "Build an EventEmitter",
      fnName: "EventEmitter",
      prompt: [
        "Implement `class EventEmitter` with `on`, `once`, `off`, `emit` and `listenerCount`.",
        "`on`/`once`/`off` return `this` for chaining. `emit(event, ...args)` calls listeners in registration order with the arguments and returns `true` if any listener ran, otherwise `false`.",
      ],
      constraints: [
        "`once` listeners run at most one time; `off(event, fn)` with the original function must also cancel a pending `once`.",
        "The same function may be registered twice; `off` removes one registration.",
        "Listeners added during an `emit` do not run in that emit; listeners removed during it do not stop the others.",
      ],
      examples: [{ input: 'const e = new EventEmitter();\ne.on("hi", (n) => console.log(n));\ne.emit("hi", 1)', output: "true (logs 1)" }],
      edgeNotes: ["Iterate over a copy of the listeners array.", "Wrap `once` entries by flagging them, not by creating a new function, so `off` can still find the original."],
      plan: ["Store listeners per event in a Map of arrays.", "Keep a `once` flag with each entry.", "emit iterates a snapshot and removes once-entries first."],
      starter: {
        js: `// A tiny event emitter.
class EventEmitter {
  // your code here
}
`,
        ts: `type Listener = (...args: any[]) => void;

class EventEmitter {
  // your code here
}
`,
      },
      solution: emitterSolution,
      tests: suite("emitter", [
        ["v", "Calls listeners in order with args", '(() => { const e = new EventEmitter(); const out = []; e.on("x", (a, b) => out.push("1:" + a + b)); e.on("x", (a) => out.push("2:" + a)); e.emit("x", "A", "B"); return out; })()', '["1:AB", "2:A"]'],
        ["v", "once fires a single time", '(() => { const e = new EventEmitter(); let n = 0; e.once("x", () => n++); e.emit("x"); e.emit("x"); return n; })()', "1"],
        ["v", "off removes a listener", '(() => { const e = new EventEmitter(); let n = 0; const f = () => n++; e.on("x", f); e.emit("x"); e.off("x", f); e.emit("x"); return n; })()', "1"],
        ["h", "Edge: emit returns whether anyone listened", '(() => { const e = new EventEmitter(); const none = e.emit("a"); e.on("a", () => {}); return [none, e.emit("a")]; })()', "[false, true]"],
        ["h", "Edge: methods chain", '(() => { const e = new EventEmitter(); const f = () => {}; return [e.on("a", f) === e, e.once("a", f) === e, e.off("a", f) === e]; })()', "[true, true, true]"],
        ["h", "Edge: off cancels a pending once", '(() => { const e = new EventEmitter(); let n = 0; const f = () => n++; e.once("a", f); e.off("a", f); e.emit("a"); return n; })()', "0"],
        ["h", "Edge: same function registered twice", '(() => { const e = new EventEmitter(); let n = 0; const f = () => n++; e.on("a", f).on("a", f); e.emit("a"); e.off("a", f); e.emit("a"); return n; })()', "3"],
        ["h", "Edge: listener added during emit waits for the next one", '(() => { const e = new EventEmitter(); const log = []; e.on("a", () => { log.push("first"); e.on("a", () => log.push("late")); }); e.emit("a"); const afterFirst = log.length; return [afterFirst, log.join()]; })()', '[1, "first"]'],
        ["h", "Edge: removing during emit does not skip a neighbour", '(() => { const e = new EventEmitter(); const calls = []; const a = () => { calls.push("a"); e.off("x", a); }; e.on("x", a); e.on("x", () => calls.push("b")); e.emit("x"); e.emit("x"); return calls; })()', '["a", "b", "b"]'],
        ["h", "Edge: listenerCount tracks once and off", '(() => { const e = new EventEmitter(); const f = () => {}; e.on("a", f); e.once("a", () => {}); const before = e.listenerCount("a"); e.emit("a"); return [before, e.listenerCount("a"), e.listenerCount("nope")]; })()', "[2, 1, 0]"],
      ]),
      hints: hints(
        "An emitter is a lookup from an event name to *a list* of callbacks. What built-in structure maps names to lists?",
        "Keep a `Map<string, Entry[]>` where each entry is `{ listener, once }`. `emit` should loop over a *copy* of that array so additions and removals during the loop cannot confuse it.",
        "Storing a `once` flag (instead of wrapping the function) means `off(event, original)` still finds the registration. In `emit`, a once-entry is removed *before* its listener is invoked, so it cannot fire twice even if the listener re-emits. `[...entries]` is the snapshot: listeners added mid-emit are not in it, and ones removed mid-emit do not shift the indexes you are iterating. `#events` is a private field, so outside code cannot corrupt the registry.",
        emitterSolution,
      ),
    },
  },
];
