import type { Challenge, Compare, Goal, Rule, Setting } from "../domains/types.ts";

/** The first number in a readout: "5 of 5" is 5, "1,440" is 1440, "38%" is 38 and "3e-4" is 0.0003. */
export const firstNumber = (text: string): number => { const m = /[-−]?\d[\d,]*(?:\.\d+)?(?:e[-+]?\d+)?/i.exec(text); return m ? Number(m[0].replace("−", "-").replace(/,/g, "")) : NaN; };
const holds = (have: Setting | undefined, is: Compare, want: Setting): boolean => {
  if (typeof want === "number") { const v = typeof have === "string" ? firstNumber(have) : Number(have); return is === "at least" ? v >= want : is === "at most" ? v <= want : v === want; }
  return have === want;
};
export interface Reading { params: Record<string, Setting>; results: [string, string][] }
export const met = (g: Goal, r: Reading): boolean => holds(r.results.find((x) => x[0] === g.what)?.[1], g.is, g.value);
export const kept = (q: Rule, r: Reading): boolean => holds(r.params[q.set], q.is, q.value);
export const solves = (c: Challenge, r: Reading): boolean => c.goals.every((g) => met(g, r)) && (c.rules ?? []).every((q) => kept(q, r));

