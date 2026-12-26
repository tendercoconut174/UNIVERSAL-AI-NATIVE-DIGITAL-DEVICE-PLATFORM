"use client";

import { CHALLENGES, solves, type Reading } from "@/curriculum/challenges";
import { marks, setMark } from "./marks";
import { stored } from "./store";

/** Solved challenges, with the day. Kept in this browser. */
export const solved = stored<Record<string, string>>("nudge:solved", {});
export const useSolved = () => solved.use();

/** The challenge somebody is working on, and the last reading of its bench. */
let active: { id: string; slug: string; shown: boolean } | null = null;
let reading: (Reading & { slug: string }) | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
export const listen = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
export const activeId = () => active?.id ?? null;
export const lastReading = () => reading;

/** `shown` when the solution is being demonstrated. That solves the task, but it does not show understanding. */
export function begin(id: string | null, shown = false) {
  const c = CHALLENGES.find((x) => x.id === id);
  active = c ? { id: c.id, slug: c.slug, shown } : null;
  tell();
}
/** Called by the bench whenever its readouts or settings change. */
export function read(slug: string, params: Reading["params"], results: Reading["results"]) {
  reading = { slug, params, results };
  if (active?.slug === slug) {
    const c = CHALLENGES.find((x) => x.id === active!.id)!;
    if (solves(c, reading)) {
      const old = marks.get()[slug]?.challenge?.score ?? (CHALLENGES.some((x) => x.slug === slug && solved.get()[x.id]) ? 1 : 0);
      const now = active.shown ? 0.25 : 1;
      if (now > old) setMark(slug, "challenge", now, 0);
      if (!solved.get()[c.id]) solved.set({ ...solved.get(), [c.id]: new Date().toISOString().slice(0, 10) });
    }
  }
  tell();
}
