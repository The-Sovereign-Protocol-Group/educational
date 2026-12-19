import type { CurriculumModule } from "../types";
import { hints, suite } from "./helpers";

const classifySolution = `function classify(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (typeof value === "number" && Number.isNaN(value)) return "nan";
  return typeof value;
}`;

const fizzSolution = `function fizzBuzz(n) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    if (i % 15 === 0) out.push("FizzBuzz");
    else if (i % 3 === 0) out.push("Fizz");
    else if (i % 5 === 0) out.push("Buzz");
    else out.push(String(i));
  }
  return out;
}`;

const wordSolution = `function wordFrequency(text) {
  const counts = {};
  const words = text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
  for (const word of words) {
    counts[word] = (Object.hasOwn(counts, word) ? counts[word] : 0) + 1;
  }
  return counts;
}`;

export const basicModules: CurriculumModule[] = [
  {
    id: "values-types",
    tier: "basic",
    order: 1,
    title: "Values, Types & Decisions",
    summary: "Name values, know what kind of value you hold, and make your program choose a path.",
    topics: ["Variables", "Types", "Conditionals"],
    minutes: 25,
    prerequisites: [],
    lesson: [
      {
        type: "text",
        title: "Programs are values flowing through names",
        body: [
          "Every program is a pipeline of **values** (a number, some text, a yes/no) that you give **names** so you can reuse them. `const` makes a name that always points at the same value. `let` makes a name you may re-point later.",
          "Prefer `const` by default. When you reach for `let`, you are telling the reader: this will change.",
        ],
      },
      {
        type: "mental",
        title: "Mental model: a name tag, not a box",
        body: "A variable is a sticky note attached to a value. Re-assigning with `let` moves the sticky note to a different value; it never changes the value itself. That is why `const` can still hold an array you push into: the note stays put, the thing it points at can still change.",
      },
      {
        type: "snippet",
        title: "Try it: names and re-pointing",
        caption: "Change `price` to a string and watch what `+` does.",
        code: `const price = 19.99;
let quantity = 2;
quantity = quantity + 1;

console.log("total:", price * quantity);
console.log(typeof price, typeof quantity);

const tags = ["new"];
tags.push("sale"); // the note stays, the array changes
console.log(tags);`,
      },
      {
        type: "text",
        title: "The seven shapes of data",
        body: [
          "JavaScript values come in a handful of types: `number`, `string`, `boolean`, `undefined`, `null`, `bigint`, `symbol`, and everything else is an `object` (arrays and functions included).",
          "The operator `typeof` tells you which one you hold, but it has famous blind spots.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: where typeof lies",
        code: `console.log(typeof 42);
console.log(typeof "hi");
console.log(typeof undefined);
console.log(typeof null);      // surprise
console.log(typeof [1, 2]);    // surprise
console.log(typeof NaN);       // surprise
console.log(Array.isArray([1, 2]), Number.isNaN(NaN));`,
      },
      {
        type: "warn",
        body: "`typeof null` is `\"object\"` and `typeof NaN` is `\"number\"`. These are historical accidents, so handle them explicitly instead of trusting `typeof` alone.",
      },
      {
        type: "text",
        title: "Making decisions",
        body: [
          "`if / else if / else` picks exactly one branch. Conditions are coerced to true or false: **falsy** values are `false`, `0`, `\"\"`, `null`, `undefined` and `NaN`. Everything else is truthy, including `\"0\"` and `[]`.",
          "Use `===` (strict equality). The double-equals `==` quietly converts types and causes bugs.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: truthiness and early returns",
        caption: "Add a branch for scores of 70 or more that returns \"pass\".",
        code: `function grade(score) {
  if (typeof score !== "number" || Number.isNaN(score)) return "invalid";
  if (score >= 90) return "distinction";
  return "keep going";
}

console.log(grade(95), grade(40), grade("x"));
console.log(Boolean(""), Boolean("0"), Boolean([]), Boolean(0));
const label = grade(95) === "distinction" ? "star" : "learner";
console.log(label);`,
      },
      {
        type: "tip",
        body: "Handle the odd cases first with an early `return`, then let the main path read cleanly at the bottom. That pattern powers the challenge.",
      },
    ],
    challenge: {
      id: "classify",
      title: "Classify any value",
      fnName: "classify",
      prompt: [
        "Write `classify(value)` that returns a lowercase label describing what kind of value it received.",
        "Return one of: `\"number\"`, `\"nan\"`, `\"string\"`, `\"boolean\"`, `\"null\"`, `\"undefined\"`, `\"array\"`, `\"object\"`, `\"function\"`.",
      ],
      constraints: [
        "`NaN` is not a normal number here: return `\"nan\"`.",
        "`Infinity` is still a `\"number\"`.",
        "Class instances such as `new Date()` are plain `\"object\"`.",
      ],
      examples: [
        { input: 'classify(42)', output: '"number"' },
        { input: 'classify([1, 2])', output: '"array"', note: "typeof would say object." },
        { input: 'classify(null)', output: '"null"' },
      ],
      edgeNotes: ["null, NaN and arrays all fool `typeof`.", "The empty string and 0 are real values, not missing ones."],
      plan: ["Handle null before anything else.", "Detect arrays with Array.isArray.", "Special-case NaN, then fall back to typeof."],
      starter: {
        js: `// Return a label for any JavaScript value.
// "number" | "nan" | "string" | "boolean" | "null" | "undefined" | "array" | "object" | "function"
function classify(value) {
  // your code here
}
`,
        ts: `// Return a label for any JavaScript value.
type Label = "number" | "nan" | "string" | "boolean" | "null" | "undefined" | "array" | "object" | "function";

function classify(value: unknown): Label {
  // your code here
}
`,
      },
      solution: classifySolution,
      tests: suite("classify", [
        ["v", "Integer is a number", "classify(42)", '"number"'],
        ["v", "String", 'classify("hi")', '"string"'],
        ["v", "Array is not just an object", "classify([1, 2])", '"array"'],
        ["v", "Plain object", "classify({ a: 1 })", '"object"'],
        ["v", "Boolean", "classify(true)", '"boolean"'],
        ["h", "Edge: null", "classify(null)", '"null"'],
        ["h", "Edge: NaN", "classify(NaN)", '"nan"'],
        ["h", "Edge: undefined", "classify(undefined)", '"undefined"'],
        ["h", "Edge: function", "classify(() => 1)", '"function"'],
        ["h", "Edge: Infinity stays a number", "classify(Infinity)", '"number"'],
        ["h", "Edge: empty array", "classify([])", '"array"'],
        ["h", "Edge: Date instance is an object", "classify(new Date())", '"object"'],
        ["h", "Edge: empty string", 'classify("")', '"string"'],
      ]),
      hints: hints(
        "`typeof` answers most cases correctly, but it mislabels three kinds of values for this spec. Which ones? Start by listing them.",
        "Check the special cases first using early returns: `null`, then arrays, then `NaN`. After those are out of the way, `typeof` is safe for everything else.",
        "Order matters. `null` must be tested before anything that would read a property off the value. `Array.isArray` separates arrays from objects. `Number.isNaN` only returns true for the actual NaN value. The fallback `typeof` then covers strings, booleans, undefined, functions, numbers and objects.",
        classifySolution,
      ),
    },
  },
  {
    id: "loops-functions",
    tier: "basic",
    order: 2,
    title: "Loops & Functions",
    summary: "Repeat work safely and package logic into reusable, testable functions.",
    topics: ["Loops", "Functions"],
    minutes: 30,
    prerequisites: ["values-types"],
    lesson: [
      {
        type: "text",
        title: "Functions: name a piece of logic",
        body: [
          "A function takes **inputs** (parameters), does work, and gives back one **output** with `return`. If you forget `return`, you get `undefined`.",
          "Keep functions small and honest: the same inputs should give the same output. Those are the functions that are easy to test.",
        ],
      },
      {
        type: "mental",
        title: "Mental model: a recipe card",
        body: "Defining a function writes the recipe on a card. Calling it cooks the dish. Each call gets fresh ingredients (arguments) and its own tiny kitchen (local variables) that is cleaned up when the call returns.",
      },
      {
        type: "snippet",
        title: "Try it: parameters, defaults and arrows",
        code: `function greet(name, punctuation = "!") {
  return "Hello, " + name + punctuation;
}
const double = (n) => n * 2;

console.log(greet("Ada"));
console.log(greet("Grace", "."));
console.log(double(21));
console.log(greet()); // what happens with no argument?`,
      },
      {
        type: "text",
        title: "Loops: repeat without copy-pasting",
        body: [
          "`for (let i = 0; i < n; i++)` is a counter-driven loop: set up, test, step. `for...of` walks the items of an array. `while` repeats until its condition turns false.",
          "`continue` skips to the next round; `break` leaves the loop entirely.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: three ways to loop",
        caption: "Change `limit` and predict the output before you run.",
        code: `const limit = 6;
let evens = [];
for (let i = 1; i <= limit; i++) {
  if (i % 2 !== 0) continue;
  evens.push(i);
}
console.log("evens:", evens);

let total = 0;
for (const n of evens) total += n;
console.log("sum:", total);

let steps = 0;
let n = 27;
while (n !== 1 && steps < 200) {
  n = n % 2 === 0 ? n / 2 : 3 * n + 1;
  steps++;
}
console.log("collatz steps:", steps);`,
      },
      {
        type: "warn",
        body: "A loop whose condition never becomes false runs forever. Every run here is sandboxed and stopped after 2 seconds, but production code has no such safety net. Always ask: what makes this loop end?",
      },
      {
        type: "snippet",
        title: "Try it: break a runaway loop",
        caption: "Uncomment the bug on purpose, run it, and read the timeout message.",
        code: `let i = 0;
// while (i < 3) { console.log(i); }   // forgot i++ → never ends
while (i < 3) {
  console.log("round", i);
  i++;
}`,
      },
    ],
    challenge: {
      id: "fizzbuzz",
      title: "FizzBuzz, the honest version",
      fnName: "fizzBuzz",
      prompt: [
        "Write `fizzBuzz(n)` that returns an array of strings for the numbers 1 through n.",
        "Multiples of 3 become `\"Fizz\"`, multiples of 5 become `\"Buzz\"`, multiples of both become `\"FizzBuzz\"`. Everything else is the number as a string.",
      ],
      constraints: ["Return an array; do not print.", "`n` can be 0 or negative: return an empty array.", "n can be as large as 100,000."],
      examples: [
        { input: "fizzBuzz(5)", output: '["1", "2", "Fizz", "4", "Buzz"]' },
        { input: "fizzBuzz(0)", output: "[]" },
      ],
      edgeNotes: ["Check the multiple-of-15 case before 3 and 5.", "Numbers must be strings, so `\"1\"`, not `1`."],
      plan: ["Create an empty result array.", "Loop i from 1 to n, checking 15 first.", "Return the array."],
      starter: {
        js: `// Return an array of strings for 1..n following the FizzBuzz rules.
function fizzBuzz(n) {
  // your code here
}
`,
        ts: `// Return an array of strings for 1..n following the FizzBuzz rules.
function fizzBuzz(n: number): string[] {
  // your code here
}
`,
      },
      solution: fizzSolution,
      tests: suite("fizz", [
        ["v", "First five", "fizzBuzz(5)", '["1", "2", "Fizz", "4", "Buzz"]'],
        ["v", "Reaches FizzBuzz at 15", "fizzBuzz(15)[14]", '"FizzBuzz"'],
        ["v", "Length matches n", "fizzBuzz(30).length", "30"],
        ["h", "Edge: n = 0", "fizzBuzz(0)", "[]"],
        ["h", "Edge: n = 1", "fizzBuzz(1)", '["1"]'],
        ["h", "Edge: negative n", "fizzBuzz(-4)", "[]"],
        ["h", "Edge: every value is a string", "fizzBuzz(2).every((x) => typeof x === 'string')", "true"],
        ["h", "Edge: 9, 10 and 12", "[fizzBuzz(12)[8], fizzBuzz(12)[9], fizzBuzz(12)[11]]", '["Fizz", "Buzz", "Fizz"]'],
        ["p", "Speed: n = 100,000", "fizzBuzz(100000).length", "100000", 150],
      ]),
      hints: hints(
        "Think about which number is a multiple of both 3 and 5. If you test for 3 first, will you ever reach a branch for \"both\"?",
        "One loop from 1 to n. Inside it, an if / else-if chain ordered from most specific to least: both, then 3, then 5, then the plain number. Push each answer into an array.",
        "The order of the chain is the whole trick: `i % 15 === 0` catches FizzBuzz before the 3 and 5 branches can steal it. `String(i)` converts the number. When n is 0 or negative the loop body never runs, so the empty array falls out for free.",
        fizzSolution,
      ),
    },
  },
  {
    id: "arrays-objects",
    tier: "basic",
    order: 3,
    title: "Arrays & Objects",
    summary: "Store lists and records, read them safely, and count things with plain objects.",
    topics: ["Arrays", "Objects"],
    minutes: 35,
    prerequisites: ["loops-functions"],
    lesson: [
      {
        type: "mental",
        title: "Mental model: a shelf and a filing cabinet",
        body: "An **array** is a shelf of numbered slots, so order and position matter. An **object** is a filing cabinet with labelled drawers, so the label matters and order mostly does not. Use arrays for lists of similar things and objects for one thing with named parts.",
      },
      {
        type: "snippet",
        title: "Try it: working with arrays",
        code: `const scores = [72, 88, 95];
scores.push(60);
console.log(scores.length, scores[0], scores[scores.length - 1]);
console.log(scores.includes(88), scores.indexOf(95));
console.log(scores.slice(1, 3)); // copy, original untouched
console.log(scores.join(" | "));

for (const [index, score] of scores.entries()) {
  console.log(index, score);
}`,
      },
      {
        type: "snippet",
        title: "Try it: working with objects",
        caption: "Add a `skills` array to `learner` and print its length.",
        code: `const learner = { name: "Ada", level: 2 };
learner.level += 1;
learner["streak"] = 7;
delete learner.level;

console.log(learner);
console.log(Object.keys(learner), Object.values(learner));
console.log("name" in learner, learner.missing);
console.log(learner.address?.city ?? "no address");`,
      },
      {
        type: "text",
        title: "Counting with an object",
        body: [
          "A classic pattern: loop over a list, use each item as a key, and keep a running count. First time you see a key its value is `undefined`, so fall back to 0 with `?? 0`.",
          "Because plain objects inherit keys like `constructor` and `toString`, look up with `Object.hasOwn(obj, key)` when the keys come from user data.",
        ],
      },
      {
        type: "snippet",
        title: "Try it: tally votes",
        code: `const votes = ["red", "blue", "red", "green", "red"];
const tally = {};
for (const v of votes) {
  tally[v] = (tally[v] ?? 0) + 1;
}
console.log(tally);

const plain = {};
console.log(plain["constructor"]);   // not undefined!
console.log(Object.hasOwn(plain, "constructor"));`,
      },
      {
        type: "warn",
        body: "Arrays and objects are passed by reference. `const copy = original` does not duplicate anything; both names point at the same data. Use `[...arr]` or `{ ...obj }` for a shallow copy.",
      },
    ],
    challenge: {
      id: "word-frequency",
      title: "Word frequency counter",
      fnName: "wordFrequency",
      prompt: [
        "Write `wordFrequency(text)` that returns an object mapping each word to how many times it appears.",
        "Words are case-insensitive runs of letters, digits and apostrophes. Punctuation and extra whitespace only separate words.",
      ],
      constraints: [
        "Keys are lowercase.",
        "An empty string returns an empty object `{}`.",
        "Text may contain words like `constructor` that exist on every object.",
        "Text can be up to 50,000 words.",
      ],
      examples: [
        { input: 'wordFrequency("the cat and the hat")', output: "{ the: 2, cat: 1, and: 1, hat: 1 }" },
        { input: 'wordFrequency("Hello, hello!")', output: "{ hello: 2 }", note: "Case and punctuation ignored." },
      ],
      edgeNotes: ["`match` returns `null` when nothing matches.", "`counts[word] ?? 0` is not safe for inherited names."],
      plan: ["Lowercase and split the text into words.", "Loop through the words.", "Increase each word's count in an object."],
      starter: {
        js: `// Count how often each word appears (case-insensitive).
function wordFrequency(text) {
  const counts = {};
  // your code here
  return counts;
}
`,
        ts: `// Count how often each word appears (case-insensitive).
function wordFrequency(text: string): Record<string, number> {
  const counts: Record<string, number> = {};
  // your code here
  return counts;
}
`,
      },
      solution: wordSolution,
      tests: suite("words", [
        ["v", "Counts repeats", 'wordFrequency("the cat and the hat")', "({ the: 2, cat: 1, and: 1, hat: 1 })"],
        ["v", "Ignores case and punctuation", 'wordFrequency("Hello, hello! HELLO?")', "({ hello: 3 })"],
        ["v", "Single word", 'wordFrequency("solo")', "({ solo: 1 })"],
        ["h", "Edge: empty string", 'wordFrequency("")', "({})"],
        ["h", "Edge: only punctuation", 'wordFrequency("... !!! ,,,")', "({})"],
        ["h", "Edge: messy whitespace", 'wordFrequency("  spaced   out \\n words\\t")', "({ spaced: 1, out: 1, words: 1 })"],
        ["h", "Edge: apostrophes stay inside words", `wordFrequency("It's it's IT'S")`, `({ "it's": 3 })`],
        ["h", "Edge: words named like built-ins", 'wordFrequency("constructor constructor toString")', "({ constructor: 2, tostring: 1 })"],
        ["h", "Edge: digits count as word characters", 'wordFrequency("r2d2 R2D2 c3po")', "({ r2d2: 2, c3po: 1 })"],
        ["p", "Speed: 60,000 words", 'wordFrequency("a b c ".repeat(20000))', "({ a: 20000, b: 20000, c: 20000 })", 200],
      ]),
      hints: hints(
        "You need a running tally per word. What data structure lets you look something up by its name and update a number next to it?",
        "Normalize first (lowercase, find the words with a regular expression such as `/[a-z0-9']+/g`). Then loop over the words and bump `counts[word]`. Remember `match` can return `null`.",
        "`text.toLowerCase().match(/[a-z0-9']+/g)` extracts words; `?? []` guards the no-match case so the loop simply does nothing. The ternary with `Object.hasOwn` starts a count at 0 only for genuinely new words, which keeps names like `constructor` from picking up an inherited function.",
        wordSolution,
      ),
    },
  },
];
