import type { CurriculumModule } from "../types";
import { hints, suite } from "./helpers";

const storeSolution = `function createStore(reducer, initialState) {
  let state = initialState;
  const listeners = new Set();
  return {
    getState: () => state,
    dispatch(action) {
      state = reducer(state, action);
      [...listeners].forEach((listener) => listener());
      return action;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}`;

const ordersSolution = `function summarizeOrders(orders) {
  const totals = orders
    .filter((order) => order.status === "paid")
    .reduce((acc, { customer, amount }) => {
      acc.set(customer, (acc.get(customer) ?? 0) + amount);
      return acc;
    }, new Map());

  return [...totals]
    .map(([customer, total]) => ({ customer, total: Math.round(total * 100) / 100 }))
    .sort((a, b) => b.total - a.total || a.customer.localeCompare(b.customer));
}`;

const retrySolution = `async function retry(task, attempts) {
  if (attempts < 1) throw new RangeError("attempts must be >= 1");
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await task(attempt);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}`;

const balancedSolution = `function isBalanced(text) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const ch of text) {
    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
    } else if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false;
    }
  }
  return stack.length === 0;
}`;

export const intermediateModules: CurriculumModule[] = [
  {
    id: "closures-state",
    tier: "intermediate",
    order: 1,
    title: "Closures & State Patterns",
    summary: "Make functions remember, then use that memory to build predictable state containers.",
    topics: ["Closures", "Higher-order functions", "DOM/state patterns"],
    minutes: 40,
    prerequisites: ["loops-functions"],
    lesson: [
      {
        type: "mental",
        title: "Mental model: a function with a backpack",
        body: "When a function is created it packs the variables it can see into an invisible backpack and carries it forever. Call it later, anywhere, and it still opens the same backpack. That backpack is a **closure**, and it is how you get private state without classes.",
      },
      {
        type: "snippet",
        title: "Try it: a counter with private state",
        caption: "Create a second counter and prove the two never share `count`.",
        code: `function makeCounter(step = 1) {
  let count = 0;             // lives in the backpack
  return () => (count += step);
}

const a = makeCounter();
const b = makeCounter(10);
console.log(a(), a(), a());
console.log(b(), b());
console.log(typeof count);   // the outside world cannot see it`,
      },
      {
        type: "snippet",
        title: "Try it: the classic loop trap",
        code: `const withVar = [];
for (var i = 0; i < 3; i++) withVar.push(() => i);

const withLet = [];
for (let j = 0; j < 3; j++) withLet.push(() => j);

console.log(withVar.map((f) => f()));  // one shared i
console.log(withLet.map((f) => f()));  // a fresh j per round`,
      },
      {
        type: "text",
        title: "Functions that take and return functions",
        body: [
          "A **higher-order function** accepts a function or returns one. `once(fn)`, `debounce(fn)` and `memoize(fn)` all follow one shape: capture some state in a closure, return a wrapper.",
        ],
      },
      {
        type: "text",
        title: "State patterns: UI is a function of state",
        body: [
          "Most UI bugs come from state being changed from ten places. The fix is a **store**: one closure holds the state; the only way to change it is to `dispatch` an action through a pure **reducer**; interested code `subscribe`s to be told after each change.",
          "The browser DOM is not available inside the sandbox, so we model rendering as a pure function from state to a string. The pattern is identical for a real DOM.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: a tiny store and a render function",
        caption: "Add a `\"reset\"` action to the reducer.",
        code: `function reducer(state, action) {
  if (action.type === "add") return { ...state, items: [...state.items, action.item] };
  return state;
}
const render = (s) => "[" + s.items.join(", ") + "] (" + s.items.length + ")";

let state = { items: [] };
const listeners = [];
const dispatch = (action) => {
  state = reducer(state, action);
  listeners.forEach((l) => l());
};

listeners.push(() => console.log(render(state)));
dispatch({ type: "add", item: "milk" });
dispatch({ type: "add", item: "eggs" });`,
      },
      {
        type: "tip",
        body: "If a listener unsubscribes itself while the store is notifying, iterate over a snapshot copy of the listeners. Mutating a collection while looping over it skips entries.",
      },
    ],
    challenge: {
      id: "create-store",
      title: "Build a mini state store",
      fnName: "createStore",
      prompt: [
        "Implement `createStore(reducer, initialState)` returning an object with `getState()`, `dispatch(action)` and `subscribe(listener)`.",
        "`dispatch` runs the reducer to compute the next state, notifies every subscriber, and returns the action. `subscribe` returns an unsubscribe function.",
      ],
      constraints: [
        "Listeners are called with no arguments, after the state has updated.",
        "Unsubscribing must be safe to call twice.",
        "A listener that unsubscribes during a dispatch must not cause other listeners to be skipped.",
      ],
      examples: [
        { input: "const s = createStore((n, a) => n + a.by, 0);\ns.dispatch({ by: 2 });\ns.getState()", output: "2" },
      ],
      edgeNotes: ["Closures hold the state; do not expose it as a property.", "Notify using a copy of the listener list."],
      plan: ["Keep `state` and a listener collection in the closure.", "dispatch: reduce, then notify a snapshot.", "subscribe: add and return a remover."],
      starter: {
        js: `// Create a store with getState, dispatch and subscribe.
function createStore(reducer, initialState) {
  // your code here
}
`,
        ts: `type Listener = () => void;
interface Store<S, A> {
  getState(): S;
  dispatch(action: A): A;
  subscribe(listener: Listener): () => void;
}

function createStore<S, A>(reducer: (state: S, action: A) => S, initialState: S): Store<S, A> {
  // your code here
}
`,
      },
      solution: storeSolution,
      tests: suite("store", [
        ["v", "Initial state", "createStore((s) => s, { a: 1 }).getState()", "({ a: 1 })"],
        ["v", "Dispatch updates state", "(() => { const s = createStore((n, a) => n + a.by, 0); s.dispatch({ by: 2 }); s.dispatch({ by: 3 }); return s.getState(); })()", "5"],
        ["v", "Subscribers see each new state", "(() => { const s = createStore((n, a) => n + a.by, 0); const seen = []; s.subscribe(() => seen.push(s.getState())); s.dispatch({ by: 2 }); s.dispatch({ by: 3 }); return seen; })()", "[2, 5]"],
        ["h", "Edge: unsubscribe stops notifications", "(() => { const s = createStore((n, a) => n + a.by, 0); const seen = []; const off = s.subscribe(() => seen.push(s.getState())); s.dispatch({ by: 1 }); off(); s.dispatch({ by: 1 }); return seen; })()", "[1]"],
        ["h", "Edge: dispatch returns the action", "createStore((s) => s, 0).dispatch({ type: 'x' })", "({ type: 'x' })"],
        ["h", "Edge: unsubscribing twice is safe", "(() => { const s = createStore((x) => x, 0); const off = s.subscribe(() => {}); off(); off(); return 'ok'; })()", "'ok'"],
        ["h", "Edge: self-unsubscribe does not skip the next listener", "(() => { const s = createStore((x) => x, 0); const calls = []; const off = s.subscribe(() => { calls.push('a'); off(); }); s.subscribe(() => calls.push('b')); s.dispatch({}); s.dispatch({}); return calls; })()", "['a', 'b', 'b']"],
        ["h", "Edge: state is not exposed for direct mutation", "Object.keys(createStore((s) => s, 1)).sort()", "['dispatch', 'getState', 'subscribe']"],
        ["h", "Edge: stores are independent", "(() => { const a = createStore((n) => n + 1, 0); const b = createStore((n) => n + 1, 0); a.dispatch({}); a.dispatch({}); return [a.getState(), b.getState()]; })()", "[2, 0]"],
      ]),
      hints: hints(
        "Where can you keep a variable so that only your three functions can reach it, and it survives after `createStore` has returned?",
        "Declare `let state` and a collection of listeners inside `createStore`, then return an object whose methods read and write them. `subscribe` should return a function that deletes that listener.",
        "A `Set` makes add and remove cheap and idempotent (deleting twice is harmless). In `dispatch`, spread the set into an array first: `[...listeners]` is a snapshot, so a listener that unsubscribes mid-loop cannot make the loop skip a neighbour. The reducer is pure: it receives the old state and returns the new one.",
        storeSolution,
      ),
    },
  },
  {
    id: "array-pipelines",
    tier: "intermediate",
    order: 2,
    title: "Array Pipelines: map, filter, reduce",
    summary: "Transform data in clear, chainable steps without mutating what you were given.",
    topics: ["map / filter / reduce", "Immutability", "Sorting"],
    minutes: 40,
    prerequisites: ["arrays-objects"],
    lesson: [
      {
        type: "mental",
        title: "Mental model: an assembly line",
        body: "`filter` is quality control (keep or drop each item), `map` is a machine that reshapes every item one-to-one, and `reduce` is the packing station that folds the whole line into a single result. Chain them and read the pipeline top to bottom like a recipe.",
      },
      {
        type: "snippet",
        title: "Try it: one pipeline, three stations",
        caption: "Change the filter to keep only prices above 5.",
        code: `const cart = [
  { item: "pen", price: 2, qty: 10 },
  { item: "book", price: 12, qty: 1 },
  { item: "bag", price: 30, qty: 0 },
];

const total = cart
  .filter((line) => line.qty > 0)
  .map((line) => line.price * line.qty)
  .reduce((sum, n) => sum + n, 0);

console.log(total);`,
      },
      {
        type: "text",
        title: "reduce is the general one",
        body: [
          "`reduce((acc, item) => nextAcc, initial)` can build sums, objects, Maps, even other arrays. Always pass an initial value; without it, an empty array throws.",
          "Group-and-total is the pattern you will use constantly: reduce into a `Map` keyed by category.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: group and sum with a Map",
        code: `const sales = [
  { who: "ana", n: 3 }, { who: "bo", n: 1 }, { who: "ana", n: 4 },
];
const byPerson = sales.reduce((m, { who, n }) => m.set(who, (m.get(who) ?? 0) + n), new Map());
console.log(byPerson);
console.log([...byPerson].sort((a, b) => b[1] - a[1]));`,
      },
      {
        type: "warn",
        body: "`sort` mutates the array in place, and by default compares values as strings, so `[10, 9, 1].sort()` gives `[1, 10, 9]`. Copy first with `[...arr].sort(...)` and always pass a comparator for numbers.",
      },
      {
        type: "snippet",
        title: "Try it: sort without surprises",
        code: `const nums = [10, 9, 1];
console.log([...nums].sort());                 // string order
console.log([...nums].sort((a, b) => a - b));  // numeric order
console.log(nums);                             // untouched`,
      },
      {
        type: "text",
        title: "Floating-point money",
        body: ["`0.1 + 0.2` is `0.30000000000000004`. When you total decimals, round the final result to the precision you need, for example `Math.round(x * 100) / 100` for cents."],
      },
    ],
    challenge: {
      id: "summarize-orders",
      title: "Summarize paid orders",
      fnName: "summarizeOrders",
      prompt: [
        "Write `summarizeOrders(orders)`. Each order is `{ customer, amount, status }`.",
        "Return an array of `{ customer, total }` using only orders whose status is `\"paid\"`. Totals are per customer, rounded to 2 decimals. Sort by total descending; break ties by customer name A→Z.",
      ],
      constraints: [
        "Do not mutate the input array or its objects.",
        "Customers with no paid orders do not appear.",
        "Up to 50,000 orders.",
      ],
      examples: [
        {
          input: 'summarizeOrders([{customer:"ana",amount:20,status:"paid"},{customer:"bo",amount:5,status:"paid"},{customer:"ana",amount:15,status:"paid"}])',
          output: '[{ customer: "ana", total: 35 }, { customer: "bo", total: 5 }]',
        },
      ],
      edgeNotes: ["Floating-point sums like 0.1 + 0.1 + 0.1 need rounding.", "`sort` mutates; only sort arrays you created."],
      plan: ["Filter to paid orders.", "Reduce into a total per customer.", "Map to objects, round, then sort."],
      starter: {
        js: `// Total paid orders per customer, highest total first.
function summarizeOrders(orders) {
  // your code here
}
`,
        ts: `interface Order { customer: string; amount: number; status: string }
interface Summary { customer: string; total: number }

function summarizeOrders(orders: Order[]): Summary[] {
  // your code here
}
`,
      },
      solution: ordersSolution,
      tests: suite("orders", [
        ["v", "Sums per customer, sorted by total", '(summarizeOrders([{customer:"ana",amount:20,status:"paid"},{customer:"bo",amount:5,status:"paid"},{customer:"ana",amount:15,status:"paid"}]))', '[{ customer: "ana", total: 35 }, { customer: "bo", total: 5 }]'],
        ["v", "Ignores non-paid orders", 'summarizeOrders([{customer:"ana",amount:20,status:"refunded"},{customer:"bo",amount:5,status:"paid"}])', '[{ customer: "bo", total: 5 }]'],
        ["v", "Ties sort by name", 'summarizeOrders([{customer:"zed",amount:5,status:"paid"},{customer:"amy",amount:5,status:"paid"}]).map((r) => r.customer)', '["amy", "zed"]'],
        ["h", "Edge: empty input", "summarizeOrders([])", "[]"],
        ["h", "Edge: nothing paid", 'summarizeOrders([{customer:"a",amount:1,status:"pending"}])', "[]"],
        ["h", "Edge: float totals are rounded to cents", 'summarizeOrders([{customer:"a",amount:0.1,status:"paid"},{customer:"a",amount:0.1,status:"paid"},{customer:"a",amount:0.1,status:"paid"}])', '[{ customer: "a", total: 0.3 }]'],
        ["h", "Edge: input is not mutated", '(() => { const o = [{customer:"b",amount:1,status:"paid"},{customer:"a",amount:2,status:"paid"}]; summarizeOrders(o); return o.map((x) => x.customer).join(); })()', '"b,a"'],
        ["h", "Edge: returns plain {customer,total} objects", 'Object.keys(summarizeOrders([{customer:"a",amount:1,status:"paid"}])[0]).sort()', '["customer", "total"]'],
        ["p", "Speed: 50,000 orders", 'summarizeOrders(Array.from({ length: 50000 }, (_, i) => ({ customer: "c" + (i % 100), amount: 1, status: i % 5 === 0 ? "refunded" : "paid" }))).length', "80", 250],
      ]),
      hints: hints(
        "Break the problem into three stations: which orders count, how to combine them per customer, and how to present the answer.",
        "`filter` for status, `reduce` into a `Map` keyed by customer, then spread the Map into an array and `map` it into `{ customer, total }` objects before sorting.",
        "The Map accumulator avoids mutating the input and gives O(1) updates per order. `Math.round(total * 100) / 100` removes float noise after summing. The comparator `b.total - a.total || a.customer.localeCompare(b.customer)` uses the second rule only when the first returns 0 (a tie). The spread `[...totals]` creates a fresh array, so `sort` never touches your input.",
        ordersSolution,
      ),
    },
  },
  {
    id: "async-errors",
    tier: "intermediate",
    order: 3,
    title: "Promises, async/await & Errors",
    summary: "Wait for slow things without freezing, and fail in ways you can recover from.",
    topics: ["Promises", "async/await", "Error handling"],
    minutes: 45,
    prerequisites: ["closures-state"],
    lesson: [
      {
        type: "mental",
        title: "Mental model: a receipt for a future value",
        body: "A **promise** is the receipt you get when ordering something slow. It is *pending* until the kitchen finishes, then *fulfilled* with the dish or *rejected* with a reason. `await` means: pause this function at this line until the receipt resolves; everything else keeps running meanwhile.",
      },
      {
        type: "snippet",
        title: "Try it: await a timer",
        caption: "Change the delay and watch the order of the logs.",
        code: `const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log("start");
  await sleep(100);
  console.log("100ms later");
  return "done";
}

main().then((v) => console.log(v));
console.log("this prints before 'done'");`,
      },
      {
        type: "snippet",
        title: "Try it: sequential vs parallel",
        code: `const sleep = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));

const t0 = performance.now();
const a = await sleep(120, "a");
const b = await sleep(120, "b");
console.log("sequential:", Math.round(performance.now() - t0), "ms");

const t1 = performance.now();
const both = await Promise.all([sleep(120, "a"), sleep(120, "b")]);
console.log("parallel:  ", Math.round(performance.now() - t1), "ms", both);`,
      },
      {
        type: "text",
        title: "Failing on purpose",
        body: [
          "`throw` stops normal flow. `try / catch / finally` lets you recover; `finally` always runs. Rejected promises behave the same way under `await`: wrap the `await` in `try`.",
          "Throw `Error` objects (not strings) so you get a stack trace, and create specific subclasses when callers need to tell failures apart.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: catch, finally and custom errors",
        caption: "Make `fetchUser(0)` succeed by changing the id check.",
        code: `class NotFoundError extends Error {
  name = "NotFoundError";
}

async function fetchUser(id) {
  await new Promise((r) => setTimeout(r, 20));
  if (id !== 1) throw new NotFoundError("no user " + id);
  return { id, name: "Ada" };
}

try {
  console.log(await fetchUser(1));
  console.log(await fetchUser(2));
} catch (err) {
  console.log(err instanceof NotFoundError, err.message);
} finally {
  console.log("cleanup always runs");
}`,
      },
      {
        type: "warn",
        body: "Forgetting `await` gives you a pending promise instead of its value (`user.name` is `undefined`), and an un-awaited rejection becomes an *unhandled rejection*. Both are silent bugs. The sandbox surfaces unhandled rejections in the console.",
      },
    ],
    challenge: {
      id: "retry",
      title: "Retry with grace",
      fnName: "retry",
      prompt: [
        "Write `async function retry(task, attempts)`. It calls `task(attemptNumber)` (starting at 1), waits for the result, and returns the first success.",
        "If every attempt fails, throw the **last** error. If `attempts` is less than 1, throw a `RangeError`.",
      ],
      constraints: [
        "Attempts run one at a time, never in parallel.",
        "Stop calling `task` as soon as one attempt succeeds.",
        "`task` may be synchronous (return a value or throw) or return a promise.",
      ],
      examples: [{ input: 'await retry(async (n) => { if (n < 3) throw new Error("no"); return n; }, 5)', output: "3" }],
      edgeNotes: ["A synchronous `throw` inside `task` must be caught too.", "`await` inside `try` is what catches rejections."],
      plan: ["Validate attempts.", "Loop up to `attempts` times with try/catch around `await task(n)`.", "After the loop, rethrow the last error."],
      starter: {
        js: `// Call task(attempt) until it succeeds or attempts run out.
async function retry(task, attempts) {
  // your code here
}
`,
        ts: `async function retry<T>(task: (attempt: number) => T | Promise<T>, attempts: number): Promise<T> {
  // your code here
}
`,
      },
      solution: retrySolution,
      timeoutMs: 2000,
      tests: suite("retry", [
        ["v", "Succeeds on the first try", 'retry(async () => "ok", 3)', '"ok"'],
        ["v", "Recovers after failures", '(async () => { let n = 0; return retry(async () => { n++; if (n < 3) throw new Error("fail " + n); return "done after " + n; }, 5); })()', '"done after 3"'],
        ["v", "Throws the last error", '(async () => { try { await retry(async (i) => { throw new Error("boom " + i); }, 3); } catch (e) { return e.message; } return "no error"; })()', '"boom 3"'],
        ["h", "Edge: passes 1-based attempt numbers", "(async () => { const seen = []; try { await retry(async (i) => { seen.push(i); throw new Error('x'); }, 3); } catch {} return seen; })()", "[1, 2, 3]"],
        ["h", "Edge: stops calling after success", "(async () => { let calls = 0; await retry(async () => { calls++; if (calls < 2) throw new Error('x'); return 1; }, 10); return calls; })()", "2"],
        ["h", "Edge: attempts < 1 throws RangeError", "(async () => { try { await retry(async () => 1, 0); } catch (e) { return e instanceof RangeError; } return false; })()", "true"],
        ["h", "Edge: synchronous throw is retried", "(async () => { let n = 0; return retry(() => { n++; if (n < 2) throw new Error('sync'); return n; }, 3); })()", "2"],
        ["h", "Edge: plain values are accepted", "retry(() => 7, 1)", "7"],
        ["h", "Edge: attempts never overlap", "(async () => { let active = 0, max = 0; const task = async () => { active++; max = Math.max(max, active); await new Promise((r) => setTimeout(r, 5)); active--; throw new Error('x'); }; try { await retry(task, 3); } catch {} return max; })()", "1"],
      ]),
      hints: hints(
        "Which language feature lets you write \"try this slow thing, and if it fails, try again\" as straight-line code with a loop?",
        "A `for` loop from 1 to `attempts`. Inside, `try { return await task(attempt) } catch (error) { remember it }`. After the loop ends, you know every attempt failed.",
        "`await` inside `try` turns a rejection into a catchable exception, and `return await` ensures the catch block sees failures from the same attempt. Storing `lastError` lets you rethrow the final failure after the loop. The guard at the top produces the `RangeError` before any work happens. A synchronous throw from `task` lands in the same catch, so no special handling is needed.",
        retrySolution,
      ),
    },
  },
  {
    id: "recursion-structures",
    tier: "intermediate",
    order: 4,
    title: "Recursion & Data Structures",
    summary: "Solve self-similar problems, then pick the right container: Map, Set, stack or queue.",
    topics: ["Recursion", "Maps & Sets", "Stacks & queues"],
    minutes: 45,
    prerequisites: ["array-pipelines"],
    lesson: [
      {
        type: "mental",
        title: "Mental model: Russian dolls",
        body: "A recursive function solves one doll and hands the smaller doll to itself. It needs two things: a **base case** (the smallest doll, answered directly) and a **step** that makes the problem strictly smaller. Miss either and the calls never stop.",
      },
      {
        type: "snippet",
        title: "Try it: recursion with a base case",
        caption: "Call `sumTo(100000)` and read the stack-overflow error.",
        code: `function sumTo(n) {
  if (n <= 0) return 0;          // base case
  return n + sumTo(n - 1);       // smaller problem
}

function depth(tree) {
  if (!tree) return 0;
  return 1 + Math.max(depth(tree.left), depth(tree.right));
}

console.log(sumTo(10));
console.log(depth({ left: { left: null, right: null }, right: null }));`,
      },
      {
        type: "warn",
        body: "Every call uses stack memory. Recursing ~10,000+ levels deep throws `RangeError: Maximum call stack size exceeded`. For very deep inputs, switch to an explicit stack (an array you `push` and `pop`).",
      },
      {
        type: "text",
        title: "Four containers worth knowing",
        body: [
          "**Map**: key → value for any key type, remembers insertion order. **Set**: unique values with O(1) membership. **Stack**: last in, first out (`push` / `pop`), used for undo, parsing and depth-first work. **Queue**: first in, first out, used for breadth-first work and scheduling.",
          "A JavaScript array is a fine stack. As a queue, `shift()` is O(n); keep a moving head index instead when the queue gets big.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: Map, Set, stack and queue",
        code: `const seen = new Set([1, 2, 2, 3]);
console.log(seen.size, seen.has(2));

const ages = new Map([["ada", 36]]);
ages.set("alan", 41);
console.log(ages.get("ada"), [...ages.keys()]);

const stack = [];
stack.push("a"); stack.push("b");
console.log(stack.pop(), stack);

const queue = ["first", "second"];
console.log(queue.shift(), queue);`,
      },
      {
        type: "snippet",
        title: "Try it: recursion becomes a stack",
        code: `function flatten(list) {          // recursive
  return list.reduce((acc, x) => acc.concat(Array.isArray(x) ? flatten(x) : x), []);
}
function flattenIter(list) {      // same job with an explicit stack
  const out = [], stack = [...list];
  while (stack.length) {
    const x = stack.pop();
    if (Array.isArray(x)) stack.push(...x); else out.push(x);
  }
  return out.reverse();
}
console.log(flatten([1, [2, [3]]]), flattenIter([1, [2, [3]]]));`,
      },
    ],
    challenge: {
      id: "is-balanced",
      title: "Balanced brackets",
      fnName: "isBalanced",
      prompt: [
        "Write `isBalanced(text)` that returns `true` when every `(`, `[` and `{` in the text is closed by the matching bracket in the correct order.",
        "Characters that are not brackets are ignored.",
      ],
      constraints: ["The empty string is balanced.", "Inputs can contain 100,000 characters, so avoid recursion."],
      examples: [
        { input: 'isBalanced("(a[b]{c})")', output: "true" },
        { input: 'isBalanced("([)]")', output: "false", note: "Closed in the wrong order." },
      ],
      edgeNotes: ["A closer with an empty stack is a failure.", "Leftover openers at the end are a failure."],
      plan: ["Use an array as a stack of openers.", "On a closer, pop and compare.", "Balanced only if the stack ends empty."],
      starter: {
        js: `// Are all brackets (), [], {} properly matched and nested?
function isBalanced(text) {
  // your code here
}
`,
        ts: `function isBalanced(text: string): boolean {
  // your code here
}
`,
      },
      solution: balancedSolution,
      tests: suite("balanced", [
        ["v", "Mixed bracket types", 'isBalanced("(a[b]{c})")', "true"],
        ["v", "Mismatched closer", 'isBalanced("(]")', "false"],
        ["v", "Unclosed opener", 'isBalanced("((")', "false"],
        ["h", "Edge: empty string", 'isBalanced("")', "true"],
        ["h", "Edge: closer first", 'isBalanced(")(")', "false"],
        ["h", "Edge: interleaved pairs", 'isBalanced("([)]")', "false"],
        ["h", "Edge: deep valid nesting", 'isBalanced("{[()()]}")', "true"],
        ["h", "Edge: text with no brackets", 'isBalanced("no brackets here")', "true"],
        ["h", "Edge: lone closer", 'isBalanced("}")', "false"],
        ["p", "Speed: 100,000 characters", 'isBalanced("(".repeat(50000) + ")".repeat(50000))', "true", 150],
      ]),
      hints: hints(
        "When you see a closing bracket, which opening bracket must be the most recent one still waiting? Which structure gives you the most recent item first?",
        "Use an array as a stack. Push every opener. For each closer, pop and check that it pairs with the closer. Decide what \"balanced\" means for the stack at the end.",
        "A lookup object `{ \")\": \"(\", ... }` maps each closer to the opener it needs. `stack.pop()` returns `undefined` on an empty stack, which never equals a real opener, so a closer with nothing open fails automatically. Finally `stack.length === 0` catches openers that were never closed. It is a single pass with no recursion, so 100,000 characters is fine.",
        balancedSolution,
      ),
    },
  },
];
