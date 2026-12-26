"use client";

import { useMemo } from "react";
import { CHALLENGES } from "@/curriculum/challenges";
import { merge, type Check, type Progress } from "./backup";
import { solved } from "./challenge";
import { runs } from "./runs";
import { stored } from "./store";

/** Which lessons are done, begun, and how the questions went. Kept in this browser only; there are no accounts. */
const done = stored<string[]>("nudge:done", []);
const seen = stored<string[]>("nudge:seen", []);
const checks = stored<Record<string, Check>>("nudge:checks", {});

export const setDone = (slug: string, yes: boolean) => done.set([...done.get().filter((s) => s !== slug), ...(yes ? [slug] : [])]);
export function useDone(): ReadonlySet<string> {
  const list = done.use();
  return useMemo(() => new Set(list), [list]);
}
export const setSeen = (slug: string) => { if (!seen.get().includes(slug)) seen.set([...seen.get(), slug]); };
export const setCheck = (slug: string, right: number, of: number) => { const old = checks.get()[slug]; if (!old || right > old.right) checks.set({ ...checks.get(), [slug]: { right, of, on: new Date().toISOString().slice(0, 10) } }); };

export type Stage = "new" | "begun" | "done" | "mastered";
export const STAGES: Record<Stage, string> = { new: "Not begun", begun: "Begun", done: "Done", mastered: "Mastered" };
/** Mastered means: every question right at the first try and, where the lesson has a challenge, one solved. */
export function useStages(): (slug: string) => Stage {
  const [d, s, c, k, r] = [useDone(), seen.use(), checks.use(), solved.use(), runs.use()];
  return useMemo(() => {
    const begun = new Set([...s, ...Object.keys(r)]);
    return (slug) => {
      const tasks = CHALLENGES.filter((x) => x.slug === slug);
      if (d.has(slug)) return c[slug] && c[slug].right === c[slug].of && (!tasks.length || tasks.some((x) => k[x.id])) ? "mastered" : "done";
      return begun.has(slug) || tasks.some((x) => k[x.id]) ? "begun" : "new";
    };
  }, [d, s, c, k, r]);
}

export const snapshot = (): Progress => ({ done: done.get(), seen: seen.get(), checks: checks.get(), solved: solved.get(), runs: runs.get() });
export function restore(file: Progress) {
  const p = merge(snapshot(), file);
  done.set(p.done); seen.set(p.seen); checks.set(p.checks); solved.set(p.solved); runs.set(p.runs);
}
