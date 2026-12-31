/**
 * The learning engine. From the knowledge map and what somebody has shown so far, it works out how well each concept is
 * understood, what is ready, what is missing, and what to do next, always with the reason. No React and no storage here.
 */
import type { Place } from "../domains/compile.ts";
import type { Kind } from "../domains/types.ts";
import { basis, leadsTo } from "./graph.ts";

/** The result of the latest attempt, from 0 to 1, and the mistakes since the last clean one. */
export interface Mark { score: number; misses: number; on: string }
export type Marks = Record<string, Partial<Record<Kind, Mark>>>;
export interface Evidence {
  marks: Marks;
  /** Places where something was tried, in the order of the latest visit. */
  seen: string[];
  /** Taken as known from the starting check. */
  placed: string[];
  /** Lessons that somebody went through to the end. */
  finished?: string[];
  /** Labs in which enough was tried. */
  tried: string[];
}

/** What counts for how much. Working something out or writing it says more than picking an answer. */
export const WEIGHT: Record<Kind, number> = { questions: 2, calculation: 2, prediction: 1, code: 2, challenge: 1.5 };
export const KIND: Record<Kind, { name: string; part: string; todo: string }> = {
  questions: { name: "Questions", part: "in-check", todo: "answer the questions" },
  calculation: { name: "Calculation", part: "do-calculation", todo: "work out the calculation" },
  prediction: { name: "Prediction", part: "do-prediction", todo: "predict what the bench will do" },
  code: { name: "Code", part: "do-code", todo: "write the code" },
  challenge: { name: "Challenge", part: "in-challenge", todo: "solve a challenge" },
};
export const ENOUGH = 0.5;
export const SOLID = 0.85;
/** The score for getting it right after this many mistakes. */
export const scoreAfter = (misses: number): number => [1, 0.6, 0.4][misses] ?? 0.25;

/** How well a concept is understood, from 0 to 1. What was not tried counts as not shown. */
export function mastery(p: Place, marks: Marks): number {
  const all = p.shows.reduce((s, k) => s + WEIGHT[k], 0);
  return all ? p.shows.reduce((s, k) => s + WEIGHT[k] * (marks[p.slug]?.[k]?.score ?? 0), 0) / all : 0;
}

export type State = "mastered" | "learned" | "learning" | "ready" | "early";
export const STATE: Record<State, string> = { mastered: "Mastered", learned: "Done", learning: "In progress", ready: "Ready for you", early: "Needs more first" };

export interface Standing { state: State; mastery: number; /** Known without proof here: finished, from the starting check, or because something built on it is mastered. */ assumed: boolean; stuck: boolean; missing: string[] }
export type Standings = Map<string, Standing>;

export function standings(places: Place[], e: Evidence): Standings {
  const by = new Map(places.map((p) => [p.slug, p]));
  const marksOf = (s: string) => Object.values(e.marks[s] ?? {});
  /** Two mistakes in a row at the same thing, and not put right since. */
  const stuck = (s: string) => marksOf(s).some((m) => m.misses >= 2 && m.score < 0.6);
  const own = new Map(places.map((p) => [p.slug, mastery(p, e.marks)]));
  /** At least two different kinds, so that one lucky guess is not enough. */
  const shown = (s: string) => {
    const p = by.get(s)!;
    return p.shows.length === 0 ? e.tried.includes(s) : own.get(s)! >= ENOUGH && marksOf(s).filter((m) => m.score > 0).length >= Math.min(2, p.shows.length);
  };
  const assumed = new Set<string>();
  // From the end to the start, so that knowledge implied by a mastered concept reaches all that it builds on.
  for (const p of [...places].reverse()) {
    const sure = (shown(p.slug) && own.get(p.slug)! >= SOLID) || assumed.has(p.slug);
    if (sure) for (const n of p.needs) if (!shown(n) && !stuck(n)) assumed.add(n);
    if (e.finished?.includes(p.slug) && !shown(p.slug)) assumed.add(p.slug);
    if (e.placed.includes(p.slug) && !shown(p.slug) && !stuck(p.slug)) assumed.add(p.slug);
  }
  const known = (s: string) => shown(s) || assumed.has(s);
  return new Map(places.map((p) => {
    const missing = p.needs.filter((n) => !known(n));
    // A look ahead is not progress: a visit only counts as begun once nothing it needs is missing,
    // or once something was actually tried there. Otherwise it stays "needs more first".
    const begun = marksOf(p.slug).length > 0 || e.tried.includes(p.slug) || (e.seen.includes(p.slug) && missing.length === 0);
    const state: State = shown(p.slug) ? (p.shows.length === 0 || own.get(p.slug)! >= SOLID ? "mastered" : "learned") : assumed.has(p.slug) ? "learned" : begun ? "learning" : missing.length ? "early" : "ready";
    return [p.slug, { state, mastery: own.get(p.slug)!, assumed: assumed.has(p.slug), stuck: stuck(p.slug), missing }];
  }));
}
export const known = (s: Standing | undefined): boolean => s?.state === "mastered" || s?.state === "learned";

/**
 * Where to go on in a course or path: the earliest lesson in the order that is not done yet.
 * Peeking ahead, or stopping in a later lesson, never skips what is still open before it.
 * Null at the end. `begun` says whether anything in the list has been started or finished.
 */
export function resume(order: string[], st: Standings, seen: string[]): { slug: string; begun: boolean } | null {
  const open = order.filter((s) => !known(st.get(s)));
  const begun = open.length < order.length || order.some((s) => seen.includes(s) || st.get(s)?.state === "learning");
  return open[0] ? { slug: open[0], begun } : null;
}

/** Everything still open on the way to the goals, in an order in which each step is prepared by the ones before. */
export function route(places: Place[], st: Standings, goals: string[]): string[] {
  const on = new Set(goals.flatMap((g) => [...basis(places, g), g]));
  return places.filter((p) => on.has(p.slug) && !known(st.get(p.slug))).map((p) => p.slug);
}
/** The branches that lead to a place: each open prerequisite with the steps it still takes. They can be taken in any order. */
export function branches(places: Place[], st: Standings, slug: string): { slug: string; steps: string[] }[] {
  const open = places.find((p) => p.slug === slug)!.needs.filter((n) => !known(st.get(n)));
  return open.filter((n) => !open.some((m) => m !== n && basis(places, m).includes(n))).map((n) => ({ slug: n, steps: route(places, st, [n]) }));
}

/** Which prerequisite to go back to: the one the mistake points to, or else the least certain one. */
export function gap(places: Place[], st: Standings, slug: string, leans: (string | undefined)[]): string | null {
  const weak = (s: string) => { const x = st.get(s); return !!x && (x.assumed || x.mastery < SOLID); };
  const pointed = leans.find((l) => l && weak(l));
  if (pointed) return pointed;
  return places.find((p) => p.slug === slug)!.needs.filter(weak).sort((a, b) => st.get(a)!.mastery - st.get(b)!.mastery)[0] ?? null;
}

export type Advice =
  | { do: "repair"; slug: string; because: string; /** The thing that went wrong. */ kind: Kind }
  | { do: "support"; slug: string; kind: Kind }
  | { do: "finish"; slug: string; todo: Kind[] }
  | { do: "learn"; slug: string; /** Known concepts it builds on. */ from: string[]; /** Steps on the route that it opens. */ opens: string[]; quick: boolean }
  | { do: "prepare"; slug: string; for: string }
  | { do: "arrived"; slug: string | null };

export interface Guidance { advice: Advice; others: string[]; left: number; total: number }

/** Somebody who got the last lessons right at the first try can go faster. */
export function quick(st: Standings, e: Evidence, places: Place[]): boolean {
  const last = e.seen.filter((s) => (places.find((p) => p.slug === s)?.shows.length ?? 0) > 0).slice(-3).filter((s) => known(st.get(s)));
  return last.length >= 2 && last.slice(-2).every((s) => e.marks[s] && Object.values(e.marks[s]).every((m) => m.score === 1) && st.get(s)!.state !== "learning");
}

export function advise(places: Place[], e: Evidence, goals: string[], st = standings(places, e)): Guidance {
  const by = new Map(places.map((p) => [p.slug, p]));
  const way = route(places, st, goals);
  const total = new Set(goals.flatMap((g) => [...basis(places, g), g])).size;
  const recent = [...e.seen].reverse().filter((s) => by.has(s));
  const open = way.filter((s) => st.get(s)!.missing.length === 0);
  const lastKnown = recent.find((s) => known(st.get(s)));
  /** Beginners follow the course. After that, prefer what follows from the latest lesson, then what opens most of the way. */
  const worth = (s: string) => (!lastKnown ? -way.indexOf(s) : (by.get(s)!.needs.includes(lastKnown) ? 100 : 0) + leadsTo(places, s).filter((n) => way.includes(n)).length * 3 - way.indexOf(s) / 10);
  const best = [...open].sort((a, b) => worth(b) - worth(a));
  const pack = (advice: Advice): Guidance => ({ advice, others: best.filter((s) => s !== ("slug" in advice ? advice.slug : null)).slice(0, 2), left: way.length, total });

  for (const s of recent.slice(0, 3)) {
    const x = st.get(s)!;
    if (!x.stuck) continue;
    const kinds = (Object.entries(e.marks[s] ?? {}) as [Kind, Mark][]).filter(([, m]) => m.misses >= 2 && m.score < 0.6).map(([k]) => k);
    const to = gap(places, st, s, kinds.map((k) => by.get(s)!.leans[k]));
    return pack(to ? { do: "repair", slug: to, because: s, kind: kinds[0] } : { do: "support", slug: s, kind: kinds[0] });
  }
  const now = recent[0];
  // A recent look ahead (state "early") is answered with its first missing concept, like a begun lesson.
  if (now && (st.get(now)!.state === "learning" || st.get(now)!.state === "early")) {
    const x = st.get(now)!;
    if (x.missing.length) return pack({ do: "prepare", slug: route(places, st, x.missing).find((s) => st.get(s)!.missing.length === 0)!, for: now });
    return pack({ do: "finish", slug: now, todo: by.get(now)!.shows.filter((k) => (e.marks[now]?.[k]?.score ?? 0) < 0.6) });
  }
  if (!best.length) {
    const further = places.find((p) => p.needs.length > 0 && st.get(p.slug)!.state === "ready") ?? places.find((p) => st.get(p.slug)!.state === "ready");
    return pack({ do: "arrived", slug: further?.slug ?? null });
  }
  const to = best[0];
  return pack({ do: "learn", slug: to, from: by.get(to)!.needs.filter((n) => known(st.get(n))), opens: leadsTo(places, to).filter((s) => way.includes(s)), quick: quick(st, e, places) });
}

/**
 * The starting check: a search through the map. A right answer means that everything below is known too,
 * a wrong one that nothing above is. The next question is the one that settles most.
 */
export function nextProbe(places: Place[], among: string[], yes: string[], no: string[]): string | null {
  const settled = new Set([...yes.flatMap((s) => [s, ...basis(places, s)]), ...no]);
  const above = (s: string) => basis(places, s).some((b) => no.includes(b));
  const open = among.filter((s) => !settled.has(s) && !above(s));
  if (!open.length) return null;
  const gain = (s: string) => { const below = basis(places, s).filter((b) => open.includes(b)).length + 1; const over = open.filter((o) => o === s || basis(places, o).includes(s)).length; return Math.min(below, over); };
  return [...open].sort((a, b) => gain(b) - gain(a))[0];
}
