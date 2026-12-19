import type { AssessmentItem } from "../types";
import { suite } from "./helpers";

export const ASSESSMENT_MINUTES = 30;

export const assessmentItems: AssessmentItem[] = [
  {
    id: "as-palindrome",
    tier: "basic",
    topic: "Types & conditionals",
    moduleId: "values-types",
    challenge: {
      id: "as-palindrome",
      title: "Palindrome check",
      fnName: "isPalindrome",
      prompt: ["Write `isPalindrome(text)` returning `true` if the text reads the same forwards and backwards, ignoring case and anything that is not a letter or digit."],
      constraints: ["The empty string is a palindrome.", "Up to 200,000 characters."],
      examples: [{ input: 'isPalindrome("Racecar")', output: "true" }, { input: 'isPalindrome("hello")', output: "false" }],
      edgeNotes: ["Strip punctuation and spaces before comparing."],
      starter: {
        js: `function isPalindrome(text) {
  // your code here
}
`,
        ts: `function isPalindrome(text: string): boolean {
  // your code here
}
`,
      },
      solution: `function isPalindrome(text) {
  const s = text.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (let i = 0, j = s.length - 1; i < j; i++, j--) {
    if (s[i] !== s[j]) return false;
  }
  return true;
}`,
      tests: suite("as-pal", [
        ["v", "Mixed case", 'isPalindrome("Racecar")', "true"],
        ["v", "Not a palindrome", 'isPalindrome("hello")', "false"],
        ["v", "Phrase with punctuation", 'isPalindrome("A man, a plan, a canal: Panama")', "true"],
        ["h", "Edge: empty string", 'isPalindrome("")', "true"],
        ["h", "Edge: two different letters", 'isPalindrome("ab")', "false"],
        ["h", "Edge: digits matter", 'isPalindrome("0P")', "false"],
        ["h", "Edge: only punctuation", 'isPalindrome("?!?")', "true"],
        ["p", "Speed: 200,000 characters", 'isPalindrome("a".repeat(200000))', "true", 120],
      ]),
    },
  },
  {
    id: "as-second-largest",
    tier: "basic",
    topic: "Arrays & objects",
    moduleId: "arrays-objects",
    challenge: {
      id: "as-second-largest",
      title: "Second largest",
      fnName: "secondLargest",
      prompt: ["Write `secondLargest(nums)` returning the second largest **distinct** value, or `null` when there are fewer than two distinct values."],
      constraints: ["Do not mutate the input.", "Up to 300,000 numbers."],
      examples: [{ input: "secondLargest([3, 1, 4, 1, 5])", output: "4" }, { input: "secondLargest([10, 10, 9])", output: "9" }],
      edgeNotes: ["Duplicates of the maximum do not count as the second."],
      starter: {
        js: `function secondLargest(nums) {
  // your code here
}
`,
        ts: `function secondLargest(nums: number[]): number | null {
  // your code here
}
`,
      },
      solution: `function secondLargest(nums) {
  let first = -Infinity;
  let second = -Infinity;
  for (const n of nums) {
    if (n > first) { second = first; first = n; }
    else if (n < first && n > second) second = n;
  }
  return second === -Infinity ? null : second;
}`,
      tests: suite("as-second", [
        ["v", "Duplicates inside", "secondLargest([3, 1, 4, 1, 5])", "4"],
        ["v", "Duplicate maximum", "secondLargest([10, 10, 9])", "9"],
        ["v", "Single element", "secondLargest([2])", "null"],
        ["h", "Edge: empty array", "secondLargest([])", "null"],
        ["h", "Edge: all equal", "secondLargest([5, 5, 5])", "null"],
        ["h", "Edge: negatives", "secondLargest([-1, -5, -3])", "-3"],
        ["h", "Edge: does not mutate", "(() => { const a = [3, 9, 1]; secondLargest(a); return a; })()", "[3, 9, 1]"],
        ["p", "Speed: 300,000 numbers", "secondLargest(Array.from({ length: 300000 }, (_, i) => (i * 7919) % 100003))", "100001", 120],
      ]),
    },
  },
  {
    id: "as-group-by",
    tier: "intermediate",
    topic: "Array transformations",
    moduleId: "array-pipelines",
    challenge: {
      id: "as-group-by",
      title: "groupBy",
      fnName: "groupBy",
      prompt: ["Write `groupBy(items, keyFn)` returning an object whose keys are `keyFn(item, index)` results and whose values are arrays of the matching items, in original order."],
      constraints: ["Do not mutate `items`.", "Keys may be numbers (they become strings) or names like `constructor`.", "Up to 200,000 items."],
      examples: [{ input: "groupBy([1, 2, 3, 4], (n) => (n % 2 ? 'odd' : 'even'))", output: "{ odd: [1, 3], even: [2, 4] }" }],
      edgeNotes: ["Inherited property names must not break the grouping."],
      starter: {
        js: `function groupBy(items, keyFn) {
  // your code here
}
`,
        ts: `function groupBy<T>(items: T[], keyFn: (item: T, index: number) => string | number): Record<string, T[]> {
  // your code here
}
`,
      },
      solution: `function groupBy(items, keyFn) {
  const out = {};
  items.forEach((item, i) => {
    const key = keyFn(item, i);
    if (!Object.hasOwn(out, key)) out[key] = [];
    out[key].push(item);
  });
  return out;
}`,
      tests: suite("as-group", [
        ["v", "Parity", "groupBy([1, 2, 3, 4, 5], (n) => (n % 2 ? 'odd' : 'even'))", "({ odd: [1, 3, 5], even: [2, 4] })"],
        ["v", "First letter", "groupBy(['apple', 'avocado', 'banana'], (w) => w[0])", "({ a: ['apple', 'avocado'], b: ['banana'] })"],
        ["v", "Empty input", "groupBy([], (x) => x)", "({})"],
        ["h", "Edge: index is passed to keyFn", "groupBy(['a', 'b', 'c'], (x, i) => i % 2)", "({ 0: ['a', 'c'], 1: ['b'] })"],
        ["h", "Edge: key named constructor", "groupBy(['x', 'y'], () => 'constructor')", "({ constructor: ['x', 'y'] })"],
        ["h", "Edge: input not mutated", "(() => { const a = [3, 1, 2]; groupBy(a, (n) => n); return a; })()", "[3, 1, 2]"],
        ["p", "Speed: 200,000 items", "Object.keys(groupBy(Array.from({ length: 200000 }, (_, i) => i), (n) => n % 50)).length", "50", 150],
      ]),
    },
  },
  {
    id: "as-flatten",
    tier: "intermediate",
    topic: "Recursion",
    moduleId: "recursion-structures",
    challenge: {
      id: "as-flatten",
      title: "flattenDeep",
      fnName: "flattenDeep",
      prompt: ["Write `flattenDeep(arr)` returning a new one-dimensional array with all nested arrays flattened to any depth. Non-array values (including objects) are kept as they are."],
      constraints: ["Do not mutate the input.", "Nesting may be 3,000 levels deep; the result may have 200,000 items."],
      examples: [{ input: "flattenDeep([1, [2, [3, [4]]]])", output: "[1, 2, 3, 4]" }],
      edgeNotes: ["Repeated `concat` or spreading in a loop is O(n²). Push into one result array."],
      starter: {
        js: `function flattenDeep(arr) {
  // your code here
}
`,
        ts: `function flattenDeep(arr: unknown[]): unknown[] {
  // your code here
}
`,
      },
      solution: `function flattenDeep(arr) {
  const out = [];
  const walk = (list) => {
    for (const item of list) {
      if (Array.isArray(item)) walk(item);
      else out.push(item);
    }
  };
  walk(arr);
  return out;
}`,
      tests: suite("as-flat", [
        ["v", "Deeply nested", "flattenDeep([1, [2, [3, [4]]]])", "[1, 2, 3, 4]"],
        ["v", "Already flat", "flattenDeep([1, 2, 3])", "[1, 2, 3]"],
        ["v", "Empty", "flattenDeep([])", "[]"],
        ["h", "Edge: empty nested arrays vanish", "flattenDeep([[], [[]], [[[]]]])", "[]"],
        ["h", "Edge: objects are kept, not flattened", "flattenDeep([{ a: [1] }, [2]])", "[{ a: [1] }, 2]"],
        ["h", "Edge: input not mutated", "(() => { const a = [1, [2]]; flattenDeep(a); return a; })()", "[1, [2]]"],
        ["h", "Edge: 3,000 levels deep", "(() => { let a = [1]; for (let i = 0; i < 3000; i++) a = [a]; return flattenDeep(a); })()", "[1]"],
        ["p", "Speed: 200,000 items", "flattenDeep(Array.from({ length: 100000 }, (_, i) => [i, [i]])).length", "200000", 200],
      ]),
    },
  },
  {
    id: "as-unique-substring",
    tier: "advanced",
    topic: "Complexity & speed",
    moduleId: "complexity-profiling",
    challenge: {
      id: "as-unique-substring",
      title: "Longest unique substring",
      fnName: "longestUniqueSubstring",
      prompt: ["Write `longestUniqueSubstring(s)` returning the **length** of the longest substring that contains no repeated character."],
      constraints: ["Up to 260,000 characters: an O(n²) scan will time out."],
      examples: [{ input: 'longestUniqueSubstring("abcabcbb")', output: "3" }, { input: 'longestUniqueSubstring("bbbb")', output: "1" }],
      edgeNotes: ["Never move the window start backwards (see \"abba\")."],
      starter: {
        js: `function longestUniqueSubstring(s) {
  // your code here
}
`,
        ts: `function longestUniqueSubstring(s: string): number {
  // your code here
}
`,
      },
      solution: `function longestUniqueSubstring(s) {
  const lastSeen = new Map();
  let start = 0;
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const prev = lastSeen.get(s[i]);
    if (prev !== undefined && prev >= start) start = prev + 1;
    lastSeen.set(s[i], i);
    best = Math.max(best, i - start + 1);
  }
  return best;
}`,
      tests: suite("as-uniq", [
        ["v", "Classic", 'longestUniqueSubstring("abcabcbb")', "3"],
        ["v", "All the same", 'longestUniqueSubstring("bbbb")', "1"],
        ["v", "Window in the middle", 'longestUniqueSubstring("pwwkew")', "3"],
        ["h", "Edge: empty string", 'longestUniqueSubstring("")', "0"],
        ["h", "Edge: stale index (abba)", 'longestUniqueSubstring("abba")', "2"],
        ["h", "Edge: dvdf", 'longestUniqueSubstring("dvdf")', "3"],
        ["h", "Edge: single space", 'longestUniqueSubstring(" ")', "1"],
        ["p", "Speed: 260,000 characters", 'longestUniqueSubstring("abcdefghijklmnopqrstuvwxyz".repeat(10000))', "26", 120],
      ]),
    },
  },
  {
    id: "as-islands",
    tier: "advanced",
    topic: "Graph traversal",
    moduleId: "graph-traversal",
    challenge: {
      id: "as-islands",
      title: "Count islands",
      fnName: "countIslands",
      prompt: ["Write `countIslands(grid)`. `grid` is an array of rows of `0` (water) and `1` (land). Return how many islands exist; land connects horizontally and vertically, not diagonally."],
      constraints: ["Do not mutate the grid.", "Grids up to 700×700, a single island can be that large, so recursion will overflow the stack."],
      examples: [{ input: "countIslands([[1,1,0],[0,1,0],[0,0,1]])", output: "2" }],
      edgeNotes: ["Empty grids and empty rows are valid."],
      starter: {
        js: `function countIslands(grid) {
  // your code here
}
`,
        ts: `function countIslands(grid: number[][]): number {
  // your code here
}
`,
      },
      solution: `function countIslands(grid) {
  const rows = grid.length;
  const cols = rows ? grid[0].length : 0;
  const seen = new Uint8Array(rows * cols);
  let islands = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1 || seen[r * cols + c]) continue;
      islands++;
      const stack = [r * cols + c];
      seen[r * cols + c] = 1;
      while (stack.length) {
        const cell = stack.pop();
        const cr = Math.floor(cell / cols);
        const cc = cell % cols;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
          const id = nr * cols + nc;
          if (grid[nr][nc] === 1 && !seen[id]) { seen[id] = 1; stack.push(id); }
        }
      }
    }
  }
  return islands;
}`,
      tests: suite("as-isl", [
        ["v", "Two islands", "countIslands([[1, 1, 0], [0, 1, 0], [0, 0, 1]])", "2"],
        ["v", "All water", "countIslands([[0]])", "0"],
        ["v", "One cell", "countIslands([[1]])", "1"],
        ["h", "Edge: empty grid", "countIslands([])", "0"],
        ["h", "Edge: empty row", "countIslands([[]])", "0"],
        ["h", "Edge: diagonals are not connected", "countIslands([[1, 0], [0, 1]])", "2"],
        ["h", "Edge: grid is not mutated", "(() => { const g = [[1, 1], [0, 1]]; countIslands(g); return g; })()", "[[1, 1], [0, 1]]"],
        ["p", "Speed + safety: one 700×700 island", "countIslands(Array.from({ length: 700 }, () => Array(700).fill(1)))", "1", 300],
      ]),
    },
  },
];
