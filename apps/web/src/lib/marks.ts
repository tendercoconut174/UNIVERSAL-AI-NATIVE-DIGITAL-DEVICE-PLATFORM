"use client";

import type { Kind } from "@/curriculum/exercises";
import type { Marks } from "./guide";
import { stored } from "./store";

/** What somebody has shown, by lesson and kind. Kept in this browser. */
export const marks = stored<Marks>("nudge:marks", {});
const today = () => new Date().toISOString().slice(0, 10);
export function setMark(slug: string, kind: Kind, score: number, misses: number) {
  const all = marks.get();
  marks.set({ ...all, [slug]: { ...all[slug], [kind]: { score, misses, on: today() } } });
}
/** One more mistake. What was shown before stays until the attempt is over. */
export function setMiss(slug: string, kind: Kind) {
  const old = marks.get()[slug]?.[kind];
  setMark(slug, kind, old?.score === 1 ? 0.6 : (old?.score ?? 0), (old?.misses ?? 0) + 1);
}
