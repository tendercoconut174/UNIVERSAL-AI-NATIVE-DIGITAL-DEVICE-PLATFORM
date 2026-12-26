import { known, type Standings, type State } from "./guide.ts";

/** How far somebody has come in a list of lessons. The one way in which the whole site counts. */
export interface Tally { total: number; done: number; begun: number; open: number; percent: number }

/** Rounded down, so that 100% means everything and 0% means nothing. */
export const percent = (done: number, total: number): number => (done <= 0 || !total ? 0 : done >= total ? 100 : Math.max(1, Math.floor((100 * done) / total)));
const pack = (total: number, done: number, begun: number): Tally => ({ total, done, begun, open: total - done - begun, percent: percent(done, total) });

/** Always counted from the lessons that exist now. A new one makes the share smaller, and nothing that was done gets lost. */
export function tally(slugs: string[], st: Standings): Tally {
  const done = slugs.filter((s) => known(st.get(s))).length;
  return pack(slugs.length, done, slugs.filter((s) => st.get(s)?.state === "learning").length);
}
/** Several together, as a part of `total` lessons. */
export const together = (all: Tally[], total = all.reduce((s, t) => s + t.total, 0)): Tally => pack(total, all.reduce((s, t) => s + t.done, 0), all.reduce((s, t) => s + t.begun, 0));

export type Stage = "done" | "begun" | "open";
export const stageOf = (state: State | undefined): Stage => (state === "mastered" || state === "learned" ? "done" : state === "learning" ? "begun" : "open");
export const STAGE: Record<Stage, string> = { done: "Done", begun: "In progress", open: "Not started" };
export const counted = (n: number, what = "lesson"): string => `${n} ${what}${n === 1 ? "" : "s"}`;
export const inWords = (t: Tally, what = "lessons"): string => `${t.done} of ${t.total} ${what} done, ${t.percent}%`;
