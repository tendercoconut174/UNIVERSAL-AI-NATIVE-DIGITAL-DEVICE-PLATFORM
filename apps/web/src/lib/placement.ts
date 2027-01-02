/**
 * Placement, honestly. The old starting check let one right calculation
 * settle every concept below it — a single probe could place somebody
 * past dozens of concepts. Here a right answer is only a claim: a
 * course-sized cluster (the place's group) is trusted after two right
 * probes inside it, or one right probe when the cluster on this route
 * is small. Until then the next probe confirms the claim inside the
 * same cluster. Placement is assumed knowledge, never mastery: placed
 * lessons carry no marks and stay open to review. Pure.
 */
import type { Place } from "../domains/compile.ts";
import { basis } from "./graph.ts";

export interface ProbeAnswer { slug: string; right: boolean }
export interface Placement {
  /** Concepts taken as known: confirmed clusters only, plus probed lessons. */
  placed: string[];
  /** Clusters with a claim still needing a confirming probe. */
  confirming: string[];
  /** 0..1 — share of route clusters settled either way. */
  confidence: number;
  /** Next lesson to probe, or null when placement is settled or capped. */
  next: string | null;
  asked: number;
}

/** A cluster this small on the route can be trusted on one right probe. */
export const SMALL_CLUSTER = 6;
/** Nobody should face an endless check; stop and keep what is confirmed. */
export const MAX_PROBES = 24;

export function placement(places: Place[], among: string[], answers: ProbeAnswer[]): Placement {
  const by = new Map(places.map((p) => [p.slug, p]));
  const bases = new Map(among.map((s) => [s, basis(places, s)]));
  const basisOf = (s: string) => bases.get(s) ?? basis(places, s);
  const groupOf = (s: string) => by.get(s)?.group ?? "";
  const routeSet = new Set(among);
  const clusterSize = new Map<string, number>();
  for (const s of among) clusterSize.set(groupOf(s), (clusterSize.get(groupOf(s)) ?? 0) + 1);

  const right = answers.filter((a) => a.right).map((a) => a.slug);
  const wrong = answers.filter((a) => !a.right).map((a) => a.slug);
  const rightIn = new Map<string, number>();
  for (const s of right) rightIn.set(groupOf(s), (rightIn.get(groupOf(s)) ?? 0) + 1);
  const trusted = (group: string) => {
    const r = rightIn.get(group) ?? 0;
    return r >= 2 || (r === 1 && (clusterSize.get(group) ?? 0) <= SMALL_CLUSTER);
  };

  // A right answer claims itself and everything below it, but only the
  // parts inside trusted clusters are placed. The probed lesson itself
  // was shown directly, so it is placed either way.
  const claimed = new Set(right.flatMap((s) => [s, ...basisOf(s)]));
  const placed = [...claimed].filter((s) => routeSet.has(s) && (right.includes(s) || trusted(groupOf(s))));
  const confirming = [...new Set(right.map(groupOf))].filter((g) => !trusted(g));

  const settledGroups = new Set<string>();
  for (const s of among) {
    const g = groupOf(s);
    if (trusted(g) || wrong.some((w) => groupOf(w) === g) && !right.some((r) => groupOf(r) === g)) settledGroups.add(g);
  }
  const groups = new Set(among.map(groupOf));
  const confidence = groups.size ? settledGroups.size / groups.size : 1;

  let next: string | null = null;
  if (answers.length < MAX_PROBES) {
    const asked = new Set(answers.map((a) => a.slug));
    // Confirm an open claim first: another probe inside its cluster,
    // preferring one that also settles the most below it.
    const confirmPool = among.filter((s) => confirming.includes(groupOf(s)) && !asked.has(s)
      && !wrong.some((w) => basisOf(s).includes(w)));
    if (confirmPool.length) {
      const gain = (s: string) => basisOf(s).filter((b) => routeSet.has(b)).length;
      next = [...confirmPool].sort((a, b) => gain(b) - gain(a))[0];
    } else {
      // Otherwise bisect as before, but only trusted claims settle the
      // search; an unconfirmed claim must not hide its own cluster.
      const trustedYes = right.filter((s) => trusted(groupOf(s)));
      const settled = new Set([...trustedYes.flatMap((s) => [s, ...basisOf(s)]), ...wrong]);
      const open = among.filter((s) => !asked.has(s) && !settled.has(s)
        && !wrong.some((w) => basisOf(s).includes(w)));
      const gain = (s: string) => Math.min(
        basisOf(s).filter((b) => open.includes(b)).length + 1,
        open.filter((o) => o === s || basisOf(o).includes(s)).length);
      next = open.length ? [...open].sort((a, b) => gain(b) - gain(a))[0] : null;
    }
  }
  return { placed, confirming, confidence, next, asked: answers.length };
}
