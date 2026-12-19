import type { Hint, TestCase } from "../types";

/** [kind, name, input expression, expected expression, perf budget]. v = visible, h = hidden, p = hidden perf. */
export type Row = ["v" | "h" | "p", string, string, string, number?];

export function suite(prefix: string, rows: Row[]): TestCase[] {
  return rows.map(([kind, name, input, expected, budget], i) => ({
    id: `${prefix}-${i + 1}`,
    name,
    input,
    expected,
    hidden: kind !== "v",
    perf: kind === "p",
    budgetMs: kind === "p" ? (budget ?? 200) : undefined,
  }));
}

export function hints(concept: string, structure: string, breakdown: string, solution: string): [Hint, Hint, Hint] {
  return [
    { title: "Conceptual nudge", body: concept },
    { title: "Structural clue", body: structure },
    { title: "Annotated solution", body: breakdown, code: solution },
  ];
}
