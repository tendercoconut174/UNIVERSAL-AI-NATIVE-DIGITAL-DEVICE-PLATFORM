"use client";

import { useMemo } from "react";
import { CHALLENGES } from "@/curriculum/challenges";
import { merge, type Check, type Progress } from "./backup";
import { solved } from "./challenge";
import type { Evidence, Marks } from "./guide";
import { marks } from "./marks";
import { runs, type Run } from "./runs";
import { stored } from "./store";

/** Everything here is kept in this browser only; there are no accounts. */
const done = stored<string[]>("nudge:done", []);
const seen = stored<string[]>("nudge:seen", []);
const checks = stored<Record<string, Check>>("nudge:checks", {});
const placed = stored<string[]>("nudge:placed", []);
const tried = stored<Record<string, number[]>>("nudge:tried", {});
/** A path, or the lesson somebody wants to reach. */
export const goal = stored<string>("nudge:goal", "from-zero");

/** The latest visit stands last. Opening a page is not a visit; trying something is. */
export const setSeen = (slug: string) => { const now = seen.get(); if (slug && now.at(-1) !== slug) seen.set([...now.filter((s) => s !== slug), slug]); };
export const setTried = (slug: string, i: number) => { setSeen(slug); const now = tried.get()[slug] ?? []; if (!now.includes(i)) tried.set({ ...tried.get(), [slug]: [...now, i] }); };
export const setPlaced = (slugs: string[], yes = true) => placed.set([...placed.get().filter((s) => !slugs.includes(s)), ...(yes ? slugs : [])]);
export const usePlaced = () => placed.use();

export function collect(p: { done: string[]; seen: string[]; checks: Record<string, Check>; placed: string[]; tried: Record<string, number[]>; marks: Marks; solved: Record<string, string>; runs: Record<string, Run[]> }): Evidence {
  const all: Marks = { ...p.marks };
  // Results from before marks existed count too.
  for (const [s, c] of Object.entries(p.checks)) if (!all[s]?.questions) all[s] = { ...all[s], questions: { score: c.right / c.of, misses: c.of - c.right, on: c.on } };
  for (const c of CHALLENGES) if (p.solved[c.id] && !all[c.slug]?.challenge) all[c.slug] = { ...all[c.slug], challenge: { score: 1, misses: 0, on: p.solved[c.id] } };
  const visits = [...new Set([...p.done, ...Object.keys(p.runs), ...p.seen].reverse())].reverse();
  return { marks: all, seen: visits, placed: p.placed, tried: [...new Set([...Object.keys(p.runs), ...Object.keys(p.tried).filter((s) => p.tried[s].length >= 3)])] };
}
export function useEvidence(): Evidence {
  const [d, s, c, p, t, m, k, r] = [done.use(), seen.use(), checks.use(), placed.use(), tried.use(), marks.use(), solved.use(), runs.use()];
  return useMemo(() => collect({ done: d, seen: s, checks: c, placed: p, tried: t, marks: m, solved: k, runs: r }), [d, s, c, p, t, m, k, r]);
}

export const snapshot = (): Progress => ({ done: done.get(), seen: seen.get(), checks: checks.get(), solved: solved.get(), runs: runs.get(), marks: marks.get(), placed: placed.get(), tried: tried.get(), goal: goal.get() });
export function restore(file: Progress) {
  const p = merge(snapshot(), file);
  done.set(p.done); seen.set(p.seen); checks.set(p.checks); solved.set(p.solved); runs.set(p.runs);
  marks.set(p.marks!); placed.set(p.placed!); tried.set(p.tried!);
  if (p.goal) goal.set(p.goal);
}
