"use client";

import { MOST_RUNS } from "./backup";
import { stored } from "./store";
import type { Params } from "@/labs/kit/params";

/** One kept experiment: how the bench was set, and what it measured. */
export interface Run { id: number; params: Params; settings: [string, string][]; results: [string, string][] }

/** Lesson slug → its kept runs, newest last. */
export const runs = stored<Record<string, Run[]>>("nudge:runs", {});

export function keepRun(slug: string, run: Omit<Run, "id">) {
  const mine = runs.get()[slug] ?? [];
  runs.set({ ...runs.get(), [slug]: [...mine, { ...run, id: (mine.at(-1)?.id ?? 0) + 1 }].slice(-MOST_RUNS) });
}
export function dropRuns(slug: string) {
  runs.set(Object.fromEntries(Object.entries(runs.get()).filter(([s]) => s !== slug)));
}
export function dropRun(slug: string, id: number) {
  const { [slug]: mine = [], ...rest } = runs.get();
  const left = mine.filter((r) => r.id !== id);
  runs.set(left.length ? { ...rest, [slug]: left } : rest);
}
