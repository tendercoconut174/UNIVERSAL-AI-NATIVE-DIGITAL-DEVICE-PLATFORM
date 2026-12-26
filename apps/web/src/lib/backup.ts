import type { Run } from "./runs";

/** Best result on a lesson's questions: how many were right at the first try. */
export interface Check { right: number; of: number; on: string }
export interface Progress { done: string[]; seen: string[]; checks: Record<string, Check>; solved: Record<string, string>; runs: Record<string, Run[]> }
export const FORMAT = "nudge-progress-1";
export const MOST_RUNS = 6;

const words = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const pairs = (v: unknown): v is [string, string][] => Array.isArray(v) && v.every((x) => words(x) && x.length === 2);
const isRun = (v: unknown): v is Run => record(v) && typeof v.id === "number" && record(v.params) && Object.values(v.params).every((x) => ["string", "number", "boolean"].includes(typeof x)) && pairs(v.settings) && pairs(v.results);

export const write = (p: Progress, day: string): string => JSON.stringify({ format: FORMAT, saved: day, ...p }, null, 1);
/** Reads a saved file and refuses anything that does not look like one. */
export function parse(text: string): Progress {
  let d: unknown;
  try { d = JSON.parse(text); } catch { throw new Error("This file cannot be read. Choose the .json file that you saved here."); }
  if (!record(d) || d.format !== FORMAT) throw new Error("This is not a progress file from this site.");
  const { done, seen, checks, solved, runs } = d;
  const fine = words(done) && words(seen) && record(checks) && record(solved) && record(runs)
    && Object.values(checks).every((c) => record(c) && typeof c.right === "number" && typeof c.of === "number" && typeof c.on === "string")
    && Object.values(solved).every((s) => typeof s === "string")
    && Object.values(runs).every((r) => Array.isArray(r) && r.every(isRun));
  if (!fine) throw new Error("The file is damaged, so nothing was changed.");
  return { done, seen, checks, solved, runs } as Progress;
}
/** Puts two states together. Nothing that is already here gets lost. */
export function merge(here: Progress, file: Progress): Progress {
  const checks = { ...file.checks };
  for (const [s, c] of Object.entries(here.checks)) if (!checks[s] || c.right >= checks[s].right) checks[s] = c;
  const runs = { ...here.runs };
  for (const [s, list] of Object.entries(file.runs)) {
    const mine = runs[s] ?? [];
    const same = (r: Run) => JSON.stringify([r.params, r.settings, r.results]);
    const known = new Set(mine.map(same));
    const all = [...list.filter((r) => !known.has(same(r))), ...mine].slice(-MOST_RUNS);
    if (all.length) runs[s] = all.map((r, i) => ({ ...r, id: i + 1 }));
  }
  return { done: [...new Set([...here.done, ...file.done])], seen: [...new Set([...here.seen, ...file.seen])], checks, solved: { ...file.solved, ...here.solved }, runs };
}
