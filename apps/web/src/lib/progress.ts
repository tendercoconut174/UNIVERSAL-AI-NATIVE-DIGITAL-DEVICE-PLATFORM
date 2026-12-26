"use client";

import { useMemo } from "react";
import type { Place } from "@/domains/compile";
import { merge, type Check, type Progress } from "./backup";
import { solved } from "./challenge";
import { evidence, type Evidence } from "./evidence";
import { marks } from "./marks";
import { runs } from "./runs";
import { stored } from "./store";

/** Everything here is kept in this browser only; there are no accounts. */
const done = stored<string[]>("nudge:done", []);
const seen = stored<string[]>("nudge:seen", []);
const checks = stored<Record<string, Check>>("nudge:checks", {});
const placed = stored<string[]>("nudge:placed", []);
const tried = stored<Record<string, number[]>>("nudge:tried", {});
/** The goal from before there were several domains. */
const goal = stored<string>("nudge:goal", "");
/** Domain → a path of it, or the place somebody wants to reach. */
const goals = stored<Record<string, string>>("nudge:goals", {});
export const setGoal = (domain: string, id: string) => goals.set({ ...goals.get(), [domain]: id });
/** A goal that the domain does not know is ignored by the guide, so the old one can only mean the first domain. */
export const useGoal = (domain: string): string => { const [all, old] = [goals.use(), goal.use()]; return all[domain] ?? old; };
/** Project → the steps that are done. */
const steps = stored<Record<string, number[]>>("nudge:steps", {});
export const useSteps = () => steps.use();
export const setStep = (project: string, i: number, on: boolean) => { const now = (steps.get()[project] ?? []).filter((x) => x !== i); steps.set({ ...steps.get(), [project]: on ? [...now, i] : now }); };

/** The latest visit stands last. Opening a page is not a visit; trying something is. */
export const setSeen = (trail: string) => { const now = seen.get(); if (trail && now.at(-1) !== trail) seen.set([...now.filter((s) => s !== trail), trail]); };
export const useSeen = () => seen.use();
/** Went through to the end of a lesson. Enough to go on, but not a sign of mastery. */
export const setDone = (slug: string) => { if (!done.get().includes(slug)) done.set([...done.get(), slug]); };
export const setTried = (slug: string, i: number) => { const now = tried.get()[slug] ?? []; if (!now.includes(i)) tried.set({ ...tried.get(), [slug]: [...now, i] }); };
export const setPlaced = (slugs: string[], yes = true) => placed.set([...placed.get().filter((s) => !slugs.includes(s)), ...(yes ? slugs : [])]);
export const usePlaced = () => placed.use();

/** What somebody has shown, as far as it matters on the map of one domain. */
export function useEvidence(domain: string, places: Place[]): Evidence {
  const [d, s, c, p, t, m, k, r] = [done.use(), seen.use(), checks.use(), placed.use(), tried.use(), marks.use(), solved.use(), runs.use()];
  return useMemo(() => evidence(domain, places, { done: d, seen: s, checks: c, placed: p, tried: t, marks: m, solved: k, runs: r }), [domain, places, d, s, c, p, t, m, k, r]);
}

export const snapshot = (): Progress => ({ done: done.get(), seen: seen.get(), checks: checks.get(), solved: solved.get(), runs: runs.get(), marks: marks.get(), placed: placed.get(), tried: tried.get(), goals: goals.get(), steps: steps.get(), ...(goal.get() ? { goal: goal.get() } : {}) });
export function restore(file: Progress) {
  const p = merge(snapshot(), file);
  done.set(p.done); seen.set(p.seen); checks.set(p.checks); solved.set(p.solved); runs.set(p.runs);
  marks.set(p.marks!); placed.set(p.placed!); tried.set(p.tried!); goals.set(p.goals!); steps.set(p.steps!);
  if (p.goal) goal.set(p.goal);
}
