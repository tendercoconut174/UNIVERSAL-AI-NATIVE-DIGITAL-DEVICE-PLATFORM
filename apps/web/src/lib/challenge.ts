"use client";

import { CHALLENGES, solves, type Reading } from "@/curriculum/challenges";
import { stored } from "./store";

/** Solved challenges, with the day. Kept in this browser. */
export const solved = stored<Record<string, string>>("nudge:solved", {});
export const useSolved = () => solved.use();

/** The challenge somebody is working on, and the last reading of its bench. */
let active: { id: string; slug: string } | null = null;
let reading: (Reading & { slug: string }) | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
export const listen = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
export const activeId = () => active?.id ?? null;
export const lastReading = () => reading;

export function begin(id: string | null) {
  const c = CHALLENGES.find((x) => x.id === id);
  active = c ? { id: c.id, slug: c.slug } : null;
  tell();
}
/** Called by the bench whenever its readouts or settings change. */
export function read(slug: string, params: Reading["params"], results: Reading["results"]) {
  reading = { slug, params, results };
  if (active?.slug === slug) {
    const c = CHALLENGES.find((x) => x.id === active!.id)!;
    if (solves(c, reading) && !solved.get()[c.id]) solved.set({ ...solved.get(), [c.id]: new Date().toISOString().slice(0, 10) });
  }
  tell();
}
