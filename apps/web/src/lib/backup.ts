import { mergeEvents, pruneEvents, seedEvents, type EvidenceEvent } from "./events.ts";
import type { Marks } from "./guide";
import type { Run } from "./runs";

/** Best result on a lesson's questions: how many were right at the first try. */
export interface Check { right: number; of: number; on: string }
export interface Progress { done: string[]; seen: string[]; checks: Record<string, Check>; solved: Record<string, string>; runs: Record<string, Run[]>;
  // Files from before the learning engine lack these.
  marks?: Marks; placed?: string[]; tried?: Record<string, number[]>; goal?: string;
  // And files from before there were several domains lack these.
  goals?: Record<string, string>; steps?: Record<string, number[]>;
  /** Lesson → the step that was open last. */
  at?: Record<string, string>;
  /** The attempt log under the marks. Files from before it lack this. */
  events?: EvidenceEvent[];
}
/** The first format, still read forever. New files are written as FORMAT2. */
export const FORMAT = "nudge-progress-1";
export const FORMAT2 = "nudge-progress-2";
export const MOST_RUNS = 6;

const words = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const pairs = (v: unknown): v is [string, string][] => Array.isArray(v) && v.every((x) => words(x) && x.length === 2);
const isRun = (v: unknown): v is Run => record(v) && typeof v.id === "number" && record(v.params) && Object.values(v.params).every((x) => ["string", "number", "boolean"].includes(typeof x)) && pairs(v.settings) && pairs(v.results);
const scalar = (v: unknown) => ["string", "number", "boolean"].includes(typeof v);
const maybe = (v: unknown, ok: (x: unknown) => boolean) => v === undefined || ok(v);
const isEvent = (v: unknown): v is EvidenceEvent => record(v)
  && typeof v.id === "string" && typeof v.at === "string" && typeof v.slug === "string" && typeof v.kind === "string"
  && typeof v.outcome === "number" && v.outcome >= 0 && v.outcome <= 1
  && typeof v.misses === "number" && v.misses >= 0
  && maybe(v.firstTry, (x) => typeof x === "boolean") && maybe(v.seed, (x) => typeof x === "boolean") && maybe(v.miss, (x) => typeof x === "boolean")
  && maybe(v.assisted, (x) => typeof x === "boolean") && maybe(v.hint, (x) => typeof x === "number" && x >= 0 && x <= 3)
  && maybe(v.item, (x) => typeof x === "number") && maybe(v.choice, (x) => typeof x === "number")
  && maybe(v.generated, (x) => typeof x === "boolean") && maybe(v.genItem, (x) => typeof x === "string" && x.length <= 80) && maybe(v.exam, (x) => typeof x === "string" && x.length <= 80)
  && maybe(v.tag, (x) => typeof x === "string")
  && maybe(v.bench, (x) => record(x) && Object.values(x).every(scalar));

/**
 * A saved file, in the new format with the attempt log. The log comes from
 * snapshot(), which seeds it from the marks first; a Progress built without
 * one writes an empty log, and merging such a file seeds it from its marks
 * rather than inventing history here.
 */
export const write = (p: Progress, day: string): string => JSON.stringify({ format: FORMAT2, saved: day, ...p, events: p.events ?? [] }, null, 1);
/** Reads a saved file and refuses anything that does not look like one. */
export function parse(text: string): Progress {
  let d: unknown;
  try { d = JSON.parse(text); } catch { throw new Error("This file cannot be read. Choose the .json file that you saved here."); }
  if (!record(d) || (d.format !== FORMAT && d.format !== FORMAT2)) throw new Error("This is not a progress file from this site.");
  const { done, seen, checks, solved, runs, marks = {}, placed = [], tried = {}, goal, goals = {}, steps = {}, at = {}, events } = d;
  const fine = words(done) && words(seen) && record(checks) && record(solved) && record(runs)
    && Object.values(checks).every((c) => record(c) && typeof c.right === "number" && typeof c.of === "number" && typeof c.on === "string")
    && Object.values(solved).every((s) => typeof s === "string")
    && Object.values(runs).every((r) => Array.isArray(r) && r.every(isRun));
  const extra = record(marks) && words(placed) && record(tried) && record(goals) && record(steps) && record(at) && Object.values(at).every((s) => typeof s === "string") && Object.values(goals).every((g) => typeof g === "string") && (goal === undefined || typeof goal === "string")
    && Object.values(marks).every((m) => record(m) && Object.values(m).every((x) => record(x) && typeof x.score === "number" && typeof x.misses === "number" && typeof x.on === "string"))
    && [...Object.values(tried), ...Object.values(steps)].every((t) => Array.isArray(t) && t.every((n) => typeof n === "number"))
    && (events === undefined || (Array.isArray(events) && events.every(isEvent)));
  if (!fine || !extra) throw new Error("The file is damaged, so nothing was changed.");
  // A file from before the log gets seed events from its marks and checks,
  // so importing it honours that progress in the learner model too.
  const log = events?.length ? events : d.format === FORMAT ? seedEvents(marks as Marks, checks as Record<string, Check>) : [];
  return { done, seen, checks, solved, runs, marks, placed, tried, goals, steps, ...(log.length ? { events: log } : {}), ...(Object.keys(at).length ? { at } : {}), ...(goal ? { goal } : {}) } as Progress;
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
  const marks: Marks = { ...file.marks };
  for (const [s, kinds] of Object.entries(here.marks ?? {})) for (const [k, m] of Object.entries(kinds) as ["code", NonNullable<Marks[string]["code"]>][]) if (!marks[s]?.[k] || m.score >= marks[s][k].score) marks[s] = { ...marks[s], [k]: m };
  const tried = { ...file.tried };
  for (const [s, t] of Object.entries(here.tried ?? {})) tried[s] = [...new Set([...t, ...(tried[s] ?? [])])];
  const steps = { ...file.steps };
  for (const [s, t] of Object.entries(here.steps ?? {})) steps[s] = [...new Set([...t, ...(steps[s] ?? [])])];
  const goal = here.goal && here.goal !== "from-zero" ? here.goal : file.goal ?? here.goal;
  const at = { ...file.at, ...here.at };
  // Logs union by id and never lose an attempt, up to the documented cap.
  // A side with no log is seeded from its marks, so old progress joins in.
  const logOf = (p: Progress) => (p.events?.length ? p.events : seedEvents(p.marks ?? {}, p.checks));
  const events = pruneEvents(mergeEvents(logOf(here), logOf(file)));
  return { ...(Object.keys(at).length ? { at } : {}), ...(events.length ? { events } : {}), marks, tried, steps, goals: { ...file.goals, ...here.goals }, placed: [...new Set([...(here.placed ?? []), ...(file.placed ?? [])])], ...(goal ? { goal } : {}), done: [...new Set([...here.done, ...file.done])], seen: [...new Set([...file.seen.filter((s) => !here.seen.includes(s)), ...here.seen])], checks, solved: { ...file.solved, ...here.solved }, runs };
}
