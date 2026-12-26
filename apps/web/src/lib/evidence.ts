import type { Place } from "../domains/compile.ts";
import type { Progress } from "./backup.ts";
import type { Evidence, Marks } from "./guide.ts";

export type { Evidence };
export type Saved = Required<Pick<Progress, "done" | "seen" | "checks" | "placed" | "tried" | "marks" | "solved" | "runs">>;

/**
 * Sorts saved progress for the map of one domain. What was shown about a shared lesson counts in every domain,
 * but a visit counts only where it took place: working on AI does not change what comes next in networking.
 */
export function evidence(domain: string, places: Place[], p: Saved): Evidence {
  const at = new Map(places.map((x) => [x.slug, x]));
  const here = <T>(r: Record<string, T>) => Object.entries(r).filter(([s]) => at.has(s));
  const marks: Marks = Object.fromEntries(here(p.marks).map(([s, m]) => [s, { ...m }]));
  // Results from before marks existed count too.
  for (const [s, c] of here(p.checks)) if (!marks[s]?.questions) marks[s] = { ...marks[s], questions: { score: c.right / c.of, misses: c.of - c.right, on: c.on } };
  for (const x of places) for (const id of x.challenges) if (p.solved[id] && !marks[x.slug]?.challenge) marks[x.slug] = { ...marks[x.slug], challenge: { score: 1, misses: 0, on: p.solved[id] } };
  const mine = (s: string) => at.get(s)?.home === domain;
  const via = `${domain}>`;
  const visits = [...p.done, ...Object.keys(p.runs), ...p.seen].flatMap((s) => (mine(s) ? [s] : s.startsWith(via) && at.has(s.slice(via.length)) ? [s.slice(via.length)] : []));
  return {
    marks, seen: [...new Set(visits.reverse())].reverse(), placed: p.placed.filter((s) => at.has(s)),
    finished: p.done.filter((s) => at.has(s)),
    tried: [...new Set([...Object.keys(p.runs), ...Object.keys(p.tried).filter((s) => p.tried[s].length >= 3)])].filter((s) => at.has(s)),
  };
}
/** The domains in which something was done, the latest first. Names without a domain belong to the one with bare keys. */
export function visited(seen: string[], bare: string | undefined): string[] {
  return [...new Set([...seen].reverse().map((s) => (/[>:]/.exec(s) ? s.split(/[>:]/)[0] : bare)).filter((d) => d !== undefined))];
}
