"use client";

import type { Challenge } from "@/domains/types";
import { marks, setMark } from "./marks";
import { solves, type Reading } from "./rules";
import { stored } from "./store";

/** Solved challenges, with the day. Kept in this browser. */
export const solved = stored<Record<string, string>>("nudge:solved", {});
export const useSolved = () => solved.use();

/** The challenge somebody is working on, and the last reading of its bench. */
let active: { task: Challenge; shown: boolean; hinted: boolean; others: string[] } | null = null;
let reading: (Reading & { slug: string }) | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
export const listen = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
export const activeId = () => active?.task.id ?? null;
export const lastReading = () => reading;

/** `shown` when the solution is being demonstrated. That solves the task, but it does not show understanding. `others` are all tasks of the same lesson. */
export function begin(task: Challenge | null, others: string[] = [], shown = false, hinted = false) {
  active = task && { task, shown, hinted: hinted || shown, others };
  tell();
}
/** Called by the bench whenever its readouts or settings change. */
export function read(slug: string, params: Reading["params"], results: Reading["results"]) {
  reading = { slug, params, results };
  if (active?.task.slug === slug && solves(active.task, reading)) {
    const { task, shown, hinted, others } = active;
    // A task solved before marks existed counts in full.
    const old = marks.get()[slug]?.challenge?.score ?? (others.some((id) => solved.get()[id]) ? 1 : 0);
    const now = shown ? 0.25 : hinted ? 0.6 : 1;
    if (now > old) setMark(slug, "challenge", now, 0, { bench: { ...params }, ...(hinted ? { assisted: true, hint: shown ? 3 : 2 } : {}) });
    if (!solved.get()[task.id]) solved.set({ ...solved.get(), [task.id]: new Date().toISOString().slice(0, 10) });
  }
  tell();
}
