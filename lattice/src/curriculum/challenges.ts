import type { Challenge, TestCase } from "@/types";

const s = String.raw;

const t = (id: string, label: string, args: unknown[], expected: unknown, hidden = false): TestCase => ({ id, label, args, expected, hidden });

/* ---------- reference implementations (used to compute expected values for large inputs) ---------- */
const refFizz = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const k = i + 1;
    return k % 15 === 0 ? "FizzBuzz" : k % 3 === 0 ? "Fizz" : k % 5 === 0 ? "Buzz" : String(k);
  });

function refDijkstra(n: number, edges: number[][], src: number, dst: number): number {
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  }
  const dist = new Array<number>(n).fill(Infinity);
  const done = new Array<boolean>(n).fill(false);
  dist[src] = 0;
  for (let r = 0; r < n; r++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i;
    if (u === -1 || dist[u] === Infinity) break;
    done[u] = true;
    for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
  }
  return dist[dst] === Infinity ? -1 : dist[dst];
}

const bigGraphEdges: number[][] = [];
for (let i = 0; i < 119; i++) bigGraphEdges.push([i, i + 1, 3]);
for (let i = 0; i + 7 < 120; i += 2) bigGraphEdges.push([i, i + 7, 20]);

const gridOf = (rows: number, cols: number, f: (r: number, c: number) => number) =>
  Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => f(r, c)));

const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);

export const CHALLENGES: Challenge[] = [
  /* =============================== BASIC =============================== */
  {
    id: "fizz-buzz",
    title: "FizzBuzz Ledger",
    tier: "basic",
    topic: "Loops & conditionals",
    minutes: 10,
    summary: "Build the FizzBuzz sequence from 1 to n as a list of strings.",
    statement: [
      "Return a list with one entry for every number from 1 to n (inclusive). Multiples of 3 become \"Fizz\", multiples of 5 become \"Buzz\", and multiples of both become \"FizzBuzz\". Every other number is converted to its decimal string.",
      "This is the classic first test of loops, the modulo operator, and branch ordering.",
    ],
    constraints: ["0 ≤ n ≤ 10,000", "Return strings only — even for plain numbers"],
    examples: [
      { input: "n = 5", output: '["1", "2", "Fizz", "4", "Buzz"]' },
      { input: "n = 0", output: "[]", note: "An empty range is not an error." },
    ],
    edgeNotes: ["n = 0 must return an empty list", "15 is divisible by 3 and 5 — which branch should be checked first?"],
    idioms: {
      js: "Use `for (let i = 1; i <= n; i++)` and `String(i)`; push into a const array.",
      ts: "Annotate the accumulator: `const out: string[] = []`.",
      py: "`range(1, n + 1)` is half-open, so the upper bound needs +1.",
      rs: "Ranges are expressive: `(1..=n).map(...).collect()` — `.to_string()` converts numbers.",
    },
    hints: {
      nudge: "Ask: which number belongs to more than one rule? The order you test the rules decides the output.",
      clue: "Loop i from 1 to n. Check `i % 15` first, then `% 3`, then `% 5`, else the number itself. Collect results in a list and return it after the loop.",
    },
    fn: "fizzBuzz",
    params: [{ name: "n", type: "int" }],
    returns: "str[]",
    solutions: {
      js: s`function fizzBuzz(n) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    // 15 must be tested first: it is divisible by both 3 and 5
    if (i % 15 === 0) out.push("FizzBuzz");
    else if (i % 3 === 0) out.push("Fizz");
    else if (i % 5 === 0) out.push("Buzz");
    else out.push(String(i)); // the tests expect strings, not numbers
  }
  return out; // n = 0 never enters the loop -> []
}`,
      ts: s`function fizzBuzz(n: number): string[] {
  const out: string[] = []; // the annotation prevents an inferred never[]
  for (let i = 1; i <= n; i++) {
    // 15 must be tested first: it is divisible by both 3 and 5
    if (i % 15 === 0) out.push("FizzBuzz");
    else if (i % 3 === 0) out.push("Fizz");
    else if (i % 5 === 0) out.push("Buzz");
    else out.push(String(i));
  }
  return out;
}`,
      py: s`def fizz_buzz(n: int) -> list[str]:
    out = []
    for i in range(1, n + 1):  # range is half-open: n + 1 includes n
        # 15 must be tested first: it is divisible by both 3 and 5
        if i % 15 == 0:
            out.append("FizzBuzz")
        elif i % 3 == 0:
            out.append("Fizz")
        elif i % 5 == 0:
            out.append("Buzz")
        else:
            out.append(str(i))
    return out`,
      rs: s`fn fizz_buzz(n: i64) -> Vec<String> {
    // (1..=n) is inclusive; for n = 0 the range is empty
    (1..=n)
        .map(|i| {
            if i % 15 == 0 { "FizzBuzz".to_string() }      // most specific rule first
            else if i % 3 == 0 { "Fizz".to_string() }
            else if i % 5 == 0 { "Buzz".to_string() }
            else { i.to_string() }
        })
        .collect() // the return type tells collect() to build a Vec<String>
}`,
    },
    tests: [
      t("fb1", "n = 5", [5], refFizz(5)),
      t("fb2", "n = 3", [3], refFizz(3)),
      t("fb3", "Hidden · n = 0 (empty range)", [0], [], true),
      t("fb4", "Hidden · n = 1", [1], ["1"], true),
      t("fb5", "Hidden · n = 15 (FizzBuzz ordering)", [15], refFizz(15), true),
      t("fb6", "Hidden · n = 100", [100], refFizz(100), true),
    ],
    budgetMs: 20,
    bigO: { time: "O(n)", space: "O(n)" },
  },
  {
    id: "sum-even-squares",
    title: "Even Squares Sum",
    tier: "basic",
    topic: "Arrays & functions",
    minutes: 10,
    summary: "Sum the squares of every even number in a list.",
    statement: [
      "Given a list of integers, square every even number and return the total. Odd numbers are ignored. An empty list sums to 0.",
      "You can solve this with a plain loop, or with a filter → map → reduce pipeline. Both are correct; the pipeline is the idiom you will use for the rest of your career.",
    ],
    constraints: ["0 ≤ length ≤ 10,000", "−10,000 ≤ value ≤ 10,000"],
    examples: [
      { input: "nums = [1, 2, 3, 4]", output: "20", note: "2² + 4² = 4 + 16" },
      { input: "nums = [5, 7]", output: "0" },
    ],
    edgeNotes: ["Negative evens count: (−2)² = 4", "Check evenness with `% 2 === 0`, not `> 0`"],
    idioms: {
      js: "Chain `.filter().map().reduce((a, b) => a + b, 0)` — always give reduce a seed.",
      ts: "Callback params are inferred from `number[]`; no annotations needed inside the chain.",
      py: "A generator expression inside `sum(...)` reads like the problem statement.",
      rs: "`nums.iter().filter(|&&x| ...)` — iterators over slices yield references.",
    },
    hints: {
      nudge: "Break it into three tiny questions: which items qualify, what do I do to each, and how do I combine the results?",
      clue: "Start a total at 0. For each number, if `x % 2 == 0`, add `x * x` to the total. Return the total — the empty list falls out naturally.",
    },
    fn: "sumEvenSquares",
    params: [{ name: "nums", type: "int[]" }],
    returns: "int",
    solutions: {
      js: s`function sumEvenSquares(nums) {
  return nums
    .filter((x) => x % 2 === 0) // keep evens; -2 % 2 is -0, and -0 === 0
    .map((x) => x * x)          // square each
    .reduce((sum, x) => sum + x, 0); // the 0 seed makes [] return 0
}`,
      ts: s`function sumEvenSquares(nums: number[]): number {
  return nums
    .filter((x) => x % 2 === 0)
    .map((x) => x * x)
    .reduce((sum, x) => sum + x, 0); // without the seed an empty array throws
}`,
      py: s`def sum_even_squares(nums: list[int]) -> int:
    # Python's % always yields a non-negative result for a positive divisor
    return sum(x * x for x in nums if x % 2 == 0)`,
      rs: s`fn sum_even_squares(nums: &[i64]) -> i64 {
    nums.iter()
        .filter(|&&x| x % 2 == 0) // iter() yields &i64, so we destructure the reference
        .map(|&x| x * x)
        .sum() // sum() picks its type from the return type: i64
}`,
    },
    tests: [
      t("se1", "[1, 2, 3, 4]", [[1, 2, 3, 4]], 20),
      t("se2", "[5, 7] (no evens)", [[5, 7]], 0),
      t("se3", "Hidden · empty list", [[]], 0, true),
      t("se4", "Hidden · negative evens", [[-2, -4, 3]], 20, true),
      t("se5", "Hidden · large values", [[1000, 2000, 3001]], 5000000, true),
      t("se6", "Hidden · 1..200", [range(1, 201)], range(1, 201).filter((x) => x % 2 === 0).reduce((a, x) => a + x * x, 0), true),
    ],
    budgetMs: 20,
    bigO: { time: "O(n)", space: "O(1)" },
  },
  {
    id: "is-palindrome",
    title: "Clean Palindrome",
    tier: "basic",
    topic: "Strings",
    minutes: 12,
    summary: "Decide if text reads the same forwards and backwards, ignoring case and punctuation.",
    statement: [
      "Return true if the text is a palindrome when you keep only letters and digits and ignore upper/lower case. The empty string counts as a palindrome.",
    ],
    constraints: ["0 ≤ length ≤ 10,000", "Input is ASCII"],
    examples: [
      { input: 'text = "level"', output: "true" },
      { input: 'text = "A man, a plan, a canal: Panama"', output: "true", note: "after cleaning: amanaplanacanalpanama" },
    ],
    edgeNotes: ['"" is a palindrome', "Digits count: \"0P\" is not a palindrome", "Punctuation and spaces are removed before comparing"],
    idioms: {
      js: "`text.toLowerCase().replace(/[^a-z0-9]/g, \"\")` cleans a string in one line.",
      ts: "String methods are fully typed — use two indexes `i`, `j` to avoid allocating a reversed copy.",
      py: "`str.isalnum()` filters characters; slicing `[::-1]` reverses.",
      rs: "Work with `chars()`; `is_ascii_alphanumeric()` and `to_ascii_lowercase()` do the cleaning.",
    },
    hints: {
      nudge: "Separate the problem into two steps: first clean the text, then compare it with itself reversed.",
      clue: "Build a cleaned lowercase string of only letters/digits. Walk two pointers (start and end) toward the middle; any mismatch returns false.",
    },
    fn: "isPalindrome",
    params: [{ name: "text", type: "str" }],
    returns: "bool",
    solutions: {
      js: s`function isPalindrome(text) {
  // keep only [a-z0-9] after lower-casing
  const cleaned = text.toLowerCase().replace(/[^a-z0-9]/g, "");
  let i = 0;
  let j = cleaned.length - 1;
  while (i < j) {
    if (cleaned[i] !== cleaned[j]) return false; // first mismatch ends it
    i++;
    j--;
  }
  return true; // "" and single characters fall through here
}`,
      ts: s`function isPalindrome(text: string): boolean {
  const cleaned = text.toLowerCase().replace(/[^a-z0-9]/g, "");
  let i = 0;
  let j = cleaned.length - 1;
  while (i < j) {
    if (cleaned[i] !== cleaned[j]) return false;
    i++;
    j--;
  }
  return true;
}`,
      py: s`def is_palindrome(text: str) -> bool:
    cleaned = [c.lower() for c in text if c.isalnum()]  # filter + normalize
    return cleaned == cleaned[::-1]  # a reversed copy; fine for 10k chars`,
      rs: s`fn is_palindrome(text: &str) -> bool {
    let cleaned: Vec<char> = text
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .map(|c| c.to_ascii_lowercase())
        .collect();
    // compare the forward iterator with the reversed iterator, element by element
    cleaned.iter().eq(cleaned.iter().rev())
}`,
    },
    tests: [
      t("pa1", '"level"', ["level"], true),
      t("pa2", '"Hello"', ["Hello"], false),
      t("pa3", 'Hidden · "" (empty)', [""], true, true),
      t("pa4", "Hidden · sentence with punctuation", ["A man, a plan, a canal: Panama"], true, true),
      t("pa5", "Hidden · quotes and spaces", ["No 'x' in Nixon"], true, true),
      t("pa6", 'Hidden · "0P" (digits are kept)', ["0P"], false, true),
      t("pa7", 'Hidden · "ab"', ["ab"], false, true),
    ],
    budgetMs: 20,
    bigO: { time: "O(n)", space: "O(n)" },
  },

  /* ============================ INTERMEDIATE ============================ */
  {
    id: "balanced-brackets",
    title: "Bracket Inspector",
    tier: "intermediate",
    topic: "Stacks",
    minutes: 15,
    summary: "Check that (), [] and {} are properly nested and closed.",
    statement: [
      "Given text containing brackets ( ) [ ] { } and possibly other characters, return true when every opening bracket is closed by the matching bracket in the correct order.",
      "Characters that are not brackets are ignored. The empty string is balanced.",
    ],
    constraints: ["0 ≤ length ≤ 10,000", "Nesting depth can reach 5,000 — avoid recursion"],
    examples: [
      { input: 'text = "([]{})"', output: "true" },
      { input: 'text = "([)]"', output: "false", note: "closing order is wrong" },
    ],
    edgeNotes: ["A closer with an empty stack (\"]\") is unbalanced", "Leftover openers (\"((\") are unbalanced", "Deeply nested input should not blow the call stack"],
    idioms: {
      js: "A plain array is a stack: `push` and `pop`. `pop()` on empty returns `undefined`.",
      ts: "`Record<string, string>` makes the closer → opener lookup table explicit.",
      py: "Use a list as a stack; `if not stack` is the idiomatic emptiness check.",
      rs: "`Vec<char>` with `pop()` returning `Option<char>`; compare with `Some(open)`.",
    },
    hints: {
      nudge: "The most recent unclosed opener must be the first one closed. Which data structure is last-in, first-out?",
      clue: "Push every opener. On a closer, pop and compare with its matching opener; mismatch or empty stack → false. At the end the stack must be empty.",
    },
    fn: "balancedBrackets",
    params: [{ name: "text", type: "str" }],
    returns: "bool",
    solutions: {
      js: s`function balancedBrackets(text) {
  const pairs = { ")": "(", "]": "[", "}": "{" }; // closer -> opener
  const stack = [];
  for (const ch of text) {
    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
    } else if (ch in pairs) {
      // pop() on an empty array gives undefined, which never equals an opener
      if (stack.pop() !== pairs[ch]) return false;
    }
  }
  return stack.length === 0; // leftovers mean unclosed openers
}`,
      ts: s`function balancedBrackets(text: string): boolean {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: string[] = [];
  for (const ch of text) {
    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
    } else if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false; // string | undefined vs string
    }
  }
  return stack.length === 0;
}`,
      py: s`def balanced_brackets(text: str) -> bool:
    pairs = {")": "(", "]": "[", "}": "{"}  # closer -> opener
    stack = []
    for ch in text:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            # check emptiness first: pop() on an empty list raises IndexError
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack`,
      rs: s`fn balanced_brackets(text: &str) -> bool {
    let mut stack: Vec<char> = Vec::new();
    for ch in text.chars() {
        match ch {
            '(' | '[' | '{' => stack.push(ch),
            ')' | ']' | '}' => {
                let open = match ch {
                    ')' => '(',
                    ']' => '[',
                    _ => '{',
                };
                // pop() returns Option<char>: None (empty) never equals Some(open)
                if stack.pop() != Some(open) {
                    return false;
                }
            }
            _ => {} // ignore every other character
        }
    }
    stack.is_empty()
}`,
    },
    tests: [
      t("bb1", '"([]{})"', ["([]{})"], true),
      t("bb2", '"([)]"', ["([)]"], false),
      t("bb3", "Hidden · empty string", [""], true, true),
      t("bb4", 'Hidden · unclosed "(("', ["(("], false, true),
      t("bb5", 'Hidden · closer first "]"', ["]"], false, true),
      t("bb6", "Hidden · mixed text", ["{[()()]} foo(bar)[baz]"], true, true),
      t("bb7", "Hidden · depth 5,000 (no recursion)", ["(".repeat(5000) + ")".repeat(5000)], true, true),
    ],
    budgetMs: 30,
    bigO: { time: "O(n)", space: "O(n)" },
  },
  {
    id: "two-sum",
    title: "Two-Sum Index Finder",
    tier: "intermediate",
    topic: "Hash maps",
    minutes: 15,
    summary: "Find the two indices whose values add up to a target.",
    statement: [
      "Given a list of integers and a target, return the indices [i, j] with i < j such that nums[i] + nums[j] = target. At most one valid pair exists. If no pair exists, return an empty list.",
      "A double loop works, but a hash map turns an O(n²) search into O(n).",
    ],
    constraints: ["0 ≤ length ≤ 4,000", "Values may be negative or repeated", "Return indices in ascending order"],
    examples: [
      { input: "nums = [2, 7, 11, 15], target = 9", output: "[0, 1]" },
      { input: "nums = [3, 3], target = 6", output: "[0, 1]", note: "duplicates are different indices" },
    ],
    edgeNotes: ["You cannot use the same element twice", "No pair → []", "Remember to look up the complement before storing the current value"],
    idioms: {
      js: "`Map` preserves any key type and has O(1) `get`/`has`/`set`.",
      ts: "`new Map<number, number>()` documents value → index.",
      py: "A `dict` of value → index; `if need in seen` is O(1).",
      rs: "`HashMap<i64, usize>`; `seen.get(&need)` returns `Option<&usize>`.",
    },
    hints: {
      nudge: "For each number x you only need to ask one question: have I already seen target − x?",
      clue: "Walk the list once. Keep a map of value → index for numbers already visited. If target − x is in the map, return [map[target − x], i]; otherwise store x.",
    },
    fn: "twoSum",
    params: [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }],
    returns: "int[]",
    solutions: {
      js: s`function twoSum(nums, target) {
  const seen = new Map(); // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i]; // earlier index first
    seen.set(nums[i], i); // store AFTER the lookup so an element never pairs with itself
  }
  return [];
}`,
      ts: s`function twoSum(nums: number[], target: number): number[] {
  const seen = new Map<number, number>(); // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    const j = seen.get(need); // number | undefined — narrow before using
    if (j !== undefined) return [j, i];
    seen.set(nums[i], i);
  }
  return [];
}`,
      py: s`def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}  # value -> index
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:  # O(1) average lookup
            return [seen[need], i]
        seen[x] = i  # store after the lookup
    return []`,
      rs: s`use std::collections::HashMap;

fn two_sum(nums: &[i64], target: i64) -> Vec<i64> {
    let mut seen: HashMap<i64, usize> = HashMap::new(); // value -> index
    for (i, &x) in nums.iter().enumerate() {
        // get() returns Option<&usize>; "if let" unwraps it when present
        if let Some(&j) = seen.get(&(target - x)) {
            return vec![j as i64, i as i64];
        }
        seen.insert(x, i);
    }
    Vec::new()
}`,
    },
    tests: [
      t("ts1", "[2, 7, 11, 15], target 9", [[2, 7, 11, 15], 9], [0, 1]),
      t("ts2", "[3, 2, 4], target 6", [[3, 2, 4], 6], [1, 2]),
      t("ts3", "Hidden · duplicates [3, 3]", [[3, 3], 6], [0, 1], true),
      t("ts4", "Hidden · no pair", [[1, 2], 10], [], true),
      t("ts5", "Hidden · negatives", [[-3, 4, 3, 90], 0], [0, 2], true),
      t("ts6", "Hidden · single element", [[5], 10], [], true),
      t("ts7", "Hidden · 3,000 elements", [range(0, 3000), 5997], [2998, 2999], true),
    ],
    budgetMs: 40,
    bigO: { time: "O(n)", space: "O(n)" },
  },
  {
    id: "parse-and-sum",
    title: "Forgiving Parser",
    tier: "intermediate",
    topic: "Error handling",
    minutes: 15,
    summary: "Sum the strings that are valid integers and skip the ones that are not.",
    statement: [
      "Given a list of strings, parse each as a base-10 integer (an optional + or − sign followed by digits) and return the sum of the valid ones. Strings that are not integers are skipped — they must never crash your function.",
      "Each language gives you a different failure model: exceptions in JS/TS/Python, and Result in Rust. This problem is about handling failure as a normal part of the data.",
    ],
    constraints: ["0 ≤ length ≤ 1,000", "Valid: \"12\", \"-5\", \"+4\"", "Invalid: \"\", \"1.5\", \"abc\", \"--1\""],
    examples: [
      { input: 'items = ["1", "2", "x", "4"]', output: "7" },
      { input: 'items = ["1.5", "2"]', output: "2", note: '"1.5" is not an integer' },
    ],
    edgeNotes: ['JS: Number("") is 0 — an empty string must be skipped', 'JS: parseInt("1.5") is 1 — it silently truncates', "Decide what valid means first, then implement it"],
    idioms: {
      js: "Validate with a regex `/^[+-]?\\d+$/` instead of trusting `Number()` or `parseInt()`.",
      ts: "Same regex check; the return type documents that bad input never throws.",
      py: "`try: int(x) except ValueError: continue` — the EAFP style.",
      rs: "`s.parse::<i64>()` returns `Result`; `.ok()` turns it into an `Option`, and `filter_map` drops the `None`s.",
    },
    hints: {
      nudge: "Treat 'is this string an integer?' as its own question. Answer it first, then add.",
      clue: "Loop over the items. Parse or validate each one inside a guarded block (try/except, regex test, or Result). Add only the successes to the running total.",
    },
    fn: "parseAndSum",
    params: [{ name: "items", type: "str[]" }],
    returns: "int",
    solutions: {
      js: s`function parseAndSum(items) {
  let total = 0;
  for (const item of items) {
    // Number("") === 0 and parseInt("1.5") === 1, so neither is a safe validator.
    // A regex states exactly what "valid" means.
    if (/^[+-]?\d+$/.test(item)) total += Number(item);
  }
  return total;
}`,
      ts: s`function parseAndSum(items: string[]): number {
  let total = 0;
  for (const item of items) {
    if (/^[+-]?\d+$/.test(item)) total += Number(item); // validated, so Number() is safe
  }
  return total;
}`,
      py: s`def parse_and_sum(items: list[str]) -> int:
    total = 0
    for item in items:
        try:
            total += int(item)  # raises ValueError for "", "1.5", "abc"
        except ValueError:
            continue  # bad input is data, not a crash
    return total`,
      rs: s`fn parse_and_sum(items: &[&str]) -> i64 {
    items
        .iter()
        .filter_map(|s| s.parse::<i64>().ok()) // Result -> Option; None values are dropped
        .sum()
}`,
    },
    tests: [
      t("ps1", '["1", "2", "x", "4"]', [["1", "2", "x", "4"]], 7),
      t("ps2", '["1.5", "2"]', [["1.5", "2"]], 2),
      t("ps3", "Hidden · empty list", [[]], 0, true),
      t("ps4", 'Hidden · empty string is invalid ["", "7"]', [["", "7"]], 7, true),
      t("ps5", 'Hidden · signs ["+4", "-1"]', [["+4", "-1"]], 3, true),
      t("ps6", 'Hidden · all invalid ["abc", "--1"]', [["abc", "--1"]], 0, true),
      t("ps7", "Hidden · big values", [["1000000", "-250000", "n/a"]], 750000, true),
    ],
    budgetMs: 30,
    bigO: { time: "O(n·k)", space: "O(1)" },
  },

  /* ============================== ADVANCED ============================== */
  {
    id: "fib-memo",
    title: "Memoized Fibonacci",
    tier: "advanced",
    topic: "Dynamic programming",
    minutes: 20,
    summary: "Compute the nth Fibonacci number fast enough that exponential recursion fails.",
    statement: [
      "Return F(n) where F(0) = 0, F(1) = 1 and F(n) = F(n−1) + F(n−2). The hidden tests use n up to 78, which is far beyond what naive recursion can finish in the time limit.",
      "Overlapping sub-problems are the signature of dynamic programming: store each answer once, reuse it forever.",
    ],
    constraints: ["0 ≤ n ≤ 78 (results fit in a 64-bit integer and in a JS safe integer)"],
    examples: [
      { input: "n = 10", output: "55" },
      { input: "n = 50", output: "12586269025", note: "naive recursion needs ~40 billion calls" },
    ],
    edgeNotes: ["F(0) = 0 and F(1) = 1 are base cases", "Naive recursion is O(2ⁿ) — a timeout is the grader teaching you complexity"],
    idioms: {
      js: "A `Map` cache closed over by an inner function is memoization in four lines.",
      ts: "Type the cache: `Map<number, number>` and the recursive arrow's return type.",
      py: "`functools.lru_cache` memoizes any pure function with one decorator.",
      rs: "Bottom-up with a `Vec<i64>` table avoids recursion and borrow-checker friction.",
    },
    hints: {
      nudge: "Notice fib(30) asks for fib(29) and fib(28), and fib(29) asks for fib(28) again. How could you remember an answer?",
      clue: "Top-down: keep a cache keyed by k. Return the cached value if present, otherwise compute from k−1 and k−2 and store it. Or bottom-up: fill a table from 0 to n.",
    },
    fn: "fibMemo",
    params: [{ name: "n", type: "int" }],
    returns: "int",
    solutions: {
      js: s`function fibMemo(n) {
  const memo = new Map(); // k -> F(k)
  const fib = (k) => {
    if (k < 2) return k; // base cases F(0)=0, F(1)=1
    if (memo.has(k)) return memo.get(k); // cache hit: O(1)
    const v = fib(k - 1) + fib(k - 2);
    memo.set(k, v); // each k is computed exactly once -> O(n) total
    return v;
  };
  return fib(n);
}`,
      ts: s`function fibMemo(n: number): number {
  const memo = new Map<number, number>();
  // recursive arrows need an explicit return type
  const fib = (k: number): number => {
    if (k < 2) return k;
    const cached = memo.get(k);
    if (cached !== undefined) return cached;
    const v = fib(k - 1) + fib(k - 2);
    memo.set(k, v);
    return v;
  };
  return fib(n);
}`,
      py: s`from functools import lru_cache


def fib_memo(n: int) -> int:
    @lru_cache(maxsize=None)  # remembers every (k) -> result pair
    def fib(k: int) -> int:
        return k if k < 2 else fib(k - 1) + fib(k - 2)

    return fib(n)  # recursion depth is only n (<= 78), well under Python's limit`,
      rs: s`fn fib_memo(n: i64) -> i64 {
    let n = n as usize;
    // bottom-up table: table[i] = F(i). max(1) keeps room for table[1] when n = 0
    let mut table = vec![0i64; n.max(1) + 1];
    table[1] = 1;
    for i in 2..=n {
        table[i] = table[i - 1] + table[i - 2]; // reads only already-computed cells
    }
    table[n]
}`,
    },
    tests: [
      t("fm1", "n = 10", [10], 55),
      t("fm2", "n = 20", [20], 6765),
      t("fm3", "Hidden · n = 0", [0], 0, true),
      t("fm4", "Hidden · n = 1", [1], 1, true),
      t("fm5", "Hidden · n = 50 (exponential recursion times out)", [50], 12586269025, true),
      t("fm6", "Hidden · n = 78 (largest safe integer result)", [78], 8944394323791464, true),
    ],
    budgetMs: 40,
    bigO: { time: "O(n)", space: "O(n)" },
  },
  {
    id: "shortest-path",
    title: "Dijkstra Route Planner",
    tier: "advanced",
    topic: "Graph algorithms",
    minutes: 30,
    summary: "Find the cheapest path in an undirected weighted graph.",
    statement: [
      "There are n nodes numbered 0..n−1 and a list of undirected edges [u, v, w] with positive weight w. Return the minimum total weight of any path from src to dst, or −1 when dst is unreachable.",
      "BFS minimizes the number of hops, not the total weight. You need Dijkstra's algorithm: always settle the closest unvisited node next.",
    ],
    constraints: ["1 ≤ n ≤ 400", "1 ≤ w ≤ 1,000", "src = dst is allowed (distance 0)"],
    examples: [
      { input: "n=5, edges=[[0,1,4],[0,2,1],[2,1,2],[1,3,1],[2,3,5]], src=0, dst=3", output: "4", note: "0 → 2 → 1 → 3 = 1 + 2 + 1" },
      { input: "n=4, edges=[[0,1,1]], src=0, dst=3", output: "-1" },
    ],
    edgeNotes: ["The cheapest path can have more hops than a pricier one", "Unreachable nodes keep an infinite distance", "Edges are undirected: add both directions"],
    idioms: {
      js: "No built-in heap: an O(V²) scan for the closest node is fine at n ≤ 400.",
      ts: "Model adjacency as `[number, number][][]` — (neighbor, weight) tuples.",
      py: "`heapq` is a binary min-heap; push `(distance, node)` tuples and skip stale entries.",
      rs: "`BinaryHeap` is a max-heap — wrap entries in `Reverse` to get a min-heap.",
    },
    hints: {
      nudge: "Keep a best-known distance for every node. Which node's distance can you trust forever, right now?",
      clue: "Build an adjacency list. Start with dist[src] = 0 and everything else infinite. Repeatedly take the unsettled node with the smallest dist, then relax each neighbor: dist[v] = min(dist[v], dist[u] + w).",
    },
    fn: "shortestPath",
    params: [{ name: "n", type: "int" }, { name: "edges", type: "int[][]" }, { name: "src", type: "int" }, { name: "dst", type: "int" }],
    returns: "int",
    solutions: {
      js: s`function shortestPath(n, edges, src, dst) {
  // adjacency list of [neighbor, weight]
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    adj[v].push([u, w]); // undirected
  }
  const dist = new Array(n).fill(Infinity);
  const done = new Array(n).fill(false);
  dist[src] = 0;
  for (let round = 0; round < n; round++) {
    // pick the closest unsettled node (O(V); a heap would make it O(log V))
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity) break; // the rest is unreachable
    done[u] = true; // dist[u] is final: all weights are positive
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w; // relax
    }
  }
  return dist[dst] === Infinity ? -1 : dist[dst];
}`,
      ts: s`function shortestPath(n: number, edges: number[][], src: number, dst: number): number {
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  }
  const dist: number[] = new Array(n).fill(Infinity);
  const done: boolean[] = new Array(n).fill(false);
  dist[src] = 0;
  for (let round = 0; round < n; round++) {
    let u = -1;
    for (let i = 0; i < n; i++) {
      if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity) break;
    done[u] = true;
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  return dist[dst] === Infinity ? -1 : dist[dst];
}`,
      py: s`import heapq


def shortest_path(n: int, edges: list[list[int]], src: int, dst: int) -> int:
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))  # undirected
    dist = [float("inf")] * n
    dist[src] = 0
    heap = [(0, src)]  # (distance, node): tuples compare by distance first
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue  # stale entry: a shorter route was already found
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                heapq.heappush(heap, (nd, v))
    return -1 if dist[dst] == float("inf") else dist[dst]`,
      rs: s`use std::cmp::Reverse;
use std::collections::BinaryHeap;

fn shortest_path(n: i64, edges: &[Vec<i64>], src: i64, dst: i64) -> i64 {
    let n = n as usize;
    let mut adj: Vec<Vec<(usize, i64)>> = vec![Vec::new(); n];
    for e in edges {
        let (u, v, w) = (e[0] as usize, e[1] as usize, e[2]);
        adj[u].push((v, w));
        adj[v].push((u, w)); // undirected
    }
    let mut dist = vec![i64::MAX; n];
    let mut heap = BinaryHeap::new(); // max-heap, so we store Reverse(...) to pop the minimum
    dist[src as usize] = 0;
    heap.push(Reverse((0i64, src as usize)));
    while let Some(Reverse((d, u))) = heap.pop() {
        if d > dist[u] {
            continue; // stale entry
        }
        for &(v, w) in &adj[u] {
            let nd = d + w;
            if nd < dist[v] {
                dist[v] = nd;
                heap.push(Reverse((nd, v)));
            }
        }
    }
    if dist[dst as usize] == i64::MAX { -1 } else { dist[dst as usize] }
}`,
    },
    tests: [
      t("sp1", "Weighted detour 0 → 3", [5, [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 1], [2, 3, 5]], 0, 3], 4),
      t("sp2", "Unreachable node", [4, [[0, 1, 1]], 0, 3], -1),
      t("sp3", "Hidden · src = dst", [3, [[0, 1, 5], [1, 2, 5]], 2, 2], 0, true),
      t("sp4", "Hidden · fewest hops ≠ cheapest (BFS trap)", [4, [[0, 3, 10], [0, 1, 1], [1, 2, 1], [2, 3, 1]], 0, 3], 3, true),
      t("sp5", "Hidden · parallel edges keep the cheapest", [2, [[0, 1, 9], [0, 1, 2]], 1, 0], 2, true),
      t("sp6", "Hidden · 120 nodes / 180 edges", [120, bigGraphEdges, 0, 119], refDijkstra(120, bigGraphEdges, 0, 119), true),
      t("sp7", "Hidden · 120 nodes, far corner", [120, bigGraphEdges, 5, 100], refDijkstra(120, bigGraphEdges, 5, 100), true),
    ],
    budgetMs: 60,
    bigO: { time: "O((V+E) log V)", space: "O(V+E)" },
  },
  {
    id: "count-islands",
    title: "Island Census",
    tier: "advanced",
    topic: "Graph traversal",
    minutes: 25,
    summary: "Count connected groups of land cells in a grid with DFS/BFS.",
    statement: [
      "The grid contains 1 for land and 0 for water. An island is a group of land cells connected horizontally or vertically (diagonals do not connect). Return the number of islands.",
      "A grid is just an implicit graph: every cell is a node with up to four neighbors. Visit each land cell exactly once.",
    ],
    constraints: ["0 ≤ rows, cols ≤ 40", "Cells are 0 or 1", "Rows all have equal length"],
    examples: [
      { input: "grid = [[1,1,0],[0,1,0],[1,0,1]]", output: "3" },
      { input: "grid = [[0,0]]", output: "0" },
    ],
    edgeNotes: ["An empty grid has 0 islands", "A 40×40 grid of land is one island with a 1,600-cell snake: recursive DFS can overflow Python's ~1,000 frame limit", "Diagonal neighbors do not count"],
    idioms: {
      js: "An explicit stack array replaces recursion; `grid[r][c]` indexing with bounds checks.",
      ts: "Type direction offsets as `[number, number][]` and the stack as `[number, number][]`.",
      py: "Use `sys.setrecursionlimit` sparingly — an iterative stack is safer and faster.",
      rs: "Convert indices to `i64` for neighbor math, then back to `usize` after the bounds check.",
    },
    hints: {
      nudge: "When you find a land cell you have not seen, you have found a new island. What should happen to all the land connected to it?",
      clue: "Scan every cell. On unseen land: count += 1, then flood fill (stack or queue) marking every connected land cell as seen using the four neighbor offsets.",
    },
    fn: "countIslands",
    params: [{ name: "grid", type: "int[][]" }],
    returns: "int",
    solutions: {
      js: s`function countIslands(grid) {
  const rows = grid.length;
  const seen = grid.map((row) => row.map(() => false));
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== 1 || seen[r][c]) continue;
      count++; // an unseen land cell starts a brand new island
      seen[r][c] = true;
      const stack = [[r, c]]; // iterative DFS: no call-stack depth limit
      while (stack.length) {
        const [y, x] = stack.pop();
        for (const [dy, dx] of dirs) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny >= 0 && ny < rows && nx >= 0 && nx < grid[ny].length && grid[ny][nx] === 1 && !seen[ny][nx]) {
            seen[ny][nx] = true; // mark when pushing so a cell is never queued twice
            stack.push([ny, nx]);
          }
        }
      }
    }
  }
  return count;
}`,
      ts: s`function countIslands(grid: number[][]): number {
  const rows = grid.length;
  const seen: boolean[][] = grid.map((row) => row.map(() => false));
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== 1 || seen[r][c]) continue;
      count++;
      seen[r][c] = true;
      const stack: [number, number][] = [[r, c]];
      while (stack.length > 0) {
        const [y, x] = stack.pop()!; // non-null: we just checked length
        for (const [dy, dx] of dirs) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny >= 0 && ny < rows && nx >= 0 && nx < grid[ny].length && grid[ny][nx] === 1 && !seen[ny][nx]) {
            seen[ny][nx] = true;
            stack.push([ny, nx]);
          }
        }
      }
    }
  }
  return count;
}`,
      py: s`def count_islands(grid: list[list[int]]) -> int:
    rows = len(grid)
    seen = [[False] * len(row) for row in grid]
    count = 0
    for r in range(rows):
        for c in range(len(grid[r])):
            if grid[r][c] != 1 or seen[r][c]:
                continue
            count += 1  # unseen land = a new island
            seen[r][c] = True
            stack = [(r, c)]  # iterative DFS: recursion would hit Python's depth limit
            while stack:
                y, x = stack.pop()
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < rows and 0 <= nx < len(grid[ny]) and grid[ny][nx] == 1 and not seen[ny][nx]:
                        seen[ny][nx] = True
                        stack.append((ny, nx))
    return count`,
      rs: s`fn count_islands(grid: &[Vec<i64>]) -> i64 {
    let rows = grid.len();
    let mut seen: Vec<Vec<bool>> = grid.iter().map(|row| vec![false; row.len()]).collect();
    let dirs: [(i64, i64); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];
    let mut count = 0;
    for r in 0..rows {
        for c in 0..grid[r].len() {
            if grid[r][c] != 1 || seen[r][c] {
                continue;
            }
            count += 1; // new island
            seen[r][c] = true;
            let mut stack = vec![(r, c)];
            while let Some((y, x)) = stack.pop() {
                for (dy, dx) in dirs {
                    let ny = y as i64 + dy; // signed math so -1 is representable
                    let nx = x as i64 + dx;
                    if ny < 0 || nx < 0 {
                        continue;
                    }
                    let (ny, nx) = (ny as usize, nx as usize);
                    if ny < rows && nx < grid[ny].len() && grid[ny][nx] == 1 && !seen[ny][nx] {
                        seen[ny][nx] = true;
                        stack.push((ny, nx));
                    }
                }
            }
        }
    }
    count
}`,
    },
    tests: [
      t("ci1", "3 islands (diagonal does not connect)", [[[1, 1, 0], [0, 1, 0], [1, 0, 1]]], 3),
      t("ci2", "All water", [[[0, 0]]], 0),
      t("ci3", "Hidden · empty grid", [[]], 0, true),
      t("ci4", "Hidden · single land cell", [[[1]]], 1, true),
      t("ci5", "Hidden · 40×40 all land (one island, deep DFS)", [gridOf(40, 40, () => 1)], 1, true),
      t("ci6", "Hidden · 40×40 checkerboard", [gridOf(40, 40, (r, c) => ((r + c) % 2 === 0 ? 1 : 0))], 800, true),
      t("ci7", "Hidden · rings", [[[1, 1, 1, 1, 1], [1, 0, 0, 0, 1], [1, 0, 1, 0, 1], [1, 0, 0, 0, 1], [1, 1, 1, 1, 1]]], 2, true),
    ],
    budgetMs: 60,
    bigO: { time: "O(R·C)", space: "O(R·C)" },
  },
];

export const CHALLENGE_BY_ID: Record<string, Challenge> = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));
