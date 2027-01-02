/**
 * The attempt history under the marks. Marks keep only the latest result per
 * lesson and kind; events keep how somebody got there, so retention, review
 * scheduling and misconceptions have something to work from. Pure: no React,
 * no storage. The log itself lives in marks.ts, next to the marks it explains.
 */
import type { Kind } from "../domains/types.ts";
import type { Marks } from "./guide.ts";

export interface EvidenceEvent {
  id: string;
  /** ISO timestamp of the attempt. Seed events carry midnight of the mark's day. */
  at: string;
  slug: string;
  kind: Kind;
  /** Score of this attempt, 0 to 1. For a miss, the mark score it left behind. */
  outcome: number;
  misses: number;
  firstTry?: boolean;
  /** Quiz question index. Item events are single picks; they never set a mark. */
  item?: number;
  /** The authored option index that was picked, for a quiz item. */
  choice?: number;
  /** Misconception tag for a wrong answer; see misconceptions.ts. */
  tag?: string;
  /** Bench settings at the time, scalars only. */
  bench?: Record<string, string | number | boolean>;
  /** Made up from an old mark when the log began, not a recorded attempt. */
  seed?: boolean;
  /** A failed attempt. `outcome` is the preserved mark score, for folding. */
  miss?: boolean;
  /** A tutor hint was used before this attempt, so it shows less. `hint` is the ladder rung reached. */
  assisted?: boolean;
  hint?: number;
  /** From a generated practice item, not authored content. Weighs less in
   * the learner model and never sets a mark (item is always set with it). */
  generated?: boolean;
  /** The generated item's stable id, so repeats of one item are visible. */
  genItem?: string;
  /** From a mastery exam attempt (its id). Unaided and unseen, so the
   * learner model weighs it more; item is always set with it. */
  exam?: string;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
const dayAt = (on: string) => (/^\d{4}-\d{2}-\d{2}$/.test(on) ? `${on}T00:00:00.000Z` : "1970-01-01T00:00:00.000Z");

/**
 * Old progress as events, one per mark, so nothing shown before the log
 * existed is lost or counted twice. Ids are made from the mark itself, so
 * seeding twice, or merging two files seeded from the same mark, dedupes.
 * `checks` is the pre-marks quiz record and counts only where no questions
 * mark exists, exactly as evidence() projects it. `solved` maps a lesson
 * slug to the day a challenge there was solved before marks existed; the
 * caller resolves challenge ids to lessons, because this file knows no map.
 */
export function seedEvents(
  marks: Marks,
  checks: Record<string, { right: number; of: number; on: string }> = {},
  solved: Record<string, string> = {},
): EvidenceEvent[] {
  const out: EvidenceEvent[] = [];
  const add = (slug: string, kind: Kind, score: number, misses: number, on: string) =>
    out.push({
      id: `seed:${slug}:${kind}:${on}:${score}:${misses}`,
      at: dayAt(on), slug, kind, outcome: clamp01(score), misses: Math.max(0, Math.round(misses)),
      ...(misses === 0 && score === 1 ? { firstTry: true } : {}), seed: true,
    });
  for (const [slug, kinds] of Object.entries(marks))
    for (const [kind, m] of Object.entries(kinds)) if (m) add(slug, kind as Kind, m.score, m.misses, m.on);
  for (const [slug, c] of Object.entries(checks))
    if (!marks[slug]?.questions && c.of > 0) add(slug, "questions", c.right / c.of, c.of - c.right, c.on);
  for (const [slug, on] of Object.entries(solved))
    if (!marks[slug]?.challenge) add(slug, "challenge", 1, 0, on);
  return mergeEvents(out, []);
}

/**
 * The marks the log implies: the latest mark-level event per lesson and kind,
 * which is exactly what setMark/setMiss maintain beside it. Item events are
 * single quiz picks and never set a mark; the completion event does. Later
 * in the list wins a tie on timestamp, so an appended log folds to the marks
 * written with it, and a merged log (sorted by time, then id) folds the same
 * on every device.
 */
export function foldEvents(events: EvidenceEvent[]): Marks {
  const marks: Marks = {};
  const latest = new Map<string, string>();
  for (const e of events) {
    if (e.item !== undefined) continue;
    const key = `${e.slug}\0${e.kind}`;
    if ((latest.get(key) ?? "") > e.at) continue;
    latest.set(key, e.at);
    marks[e.slug] = { ...marks[e.slug], [e.kind]: { score: clamp01(e.outcome), misses: Math.max(0, Math.round(e.misses)), on: e.at.slice(0, 10) } };
  }
  return marks;
}

/**
 * Two logs together. Nothing is lost: the union by id, in a fixed order
 * (time, then id), so merging is idempotent and order-independent. The same
 * id with different contents should not happen; if it does, the larger JSON
 * wins everywhere, so devices still agree.
 */
export function mergeEvents(a: EvidenceEvent[], b: EvidenceEvent[]): EvidenceEvent[] {
  const by = new Map<string, EvidenceEvent>();
  for (const e of [...a, ...b]) {
    const old = by.get(e.id);
    if (!old || JSON.stringify(e) > JSON.stringify(old)) by.set(e.id, e);
  }
  return [...by.values()].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
}

/**
 * The cap on the log. An event is roughly 120–200 bytes of JSON, so 4,000
 * events are well under a megabyte of the browser's ~5 MB, shared with the
 * other progress keys. Within the cap, keep every seed (the only record of
 * pre-log progress), the latest event per lesson and kind, the newest
 * `perKind` per lesson and kind, and everything from the last `recentDays`
 * before the newest event. Pruning must never change the folded marks, so
 * the latest mark-level event per lesson and kind is kept even if that
 * alone would pass the cap; that set is bounded by lessons × kinds.
 */
export const MAX_EVENTS = 4000;
export function pruneEvents(events: EvidenceEvent[], { perKind = 20, recentDays = 90, max = MAX_EVENTS }: { perKind?: number; recentDays?: number; max?: number } = {}): EvidenceEvent[] {
  const all = mergeEvents(events, []);
  if (all.length <= max) return all;
  const keep = new Set<string>();
  const newest = all.at(-1)!.at;
  const recentFrom = new Date(Date.parse(newest) - recentDays * 86400000).toISOString();
  const counts = new Map<string, number>();
  // Newest first: seeds, the latest per lesson/kind, the newest perKind, and
  // the recent window are kept; the rest is history that may go.
  for (const e of [...all].reverse()) {
    const key = `${e.slug}\0${e.kind}`;
    const n = counts.get(key) ?? 0;
    counts.set(key, n + 1);
    if (e.seed || n === 0 || n < perKind || e.at >= recentFrom) keep.add(e.id);
  }
  let kept = all.filter((e) => keep.has(e.id));
  if (kept.length > max) {
    // Still over: drop the oldest droppable events. Seeds and the latest
    // mark-level event per lesson/kind are not droppable, so the folded
    // marks and the pre-log record survive any cap.
    const latestMark = new Map<string, string>();
    for (const e of all) if (e.item === undefined) latestMark.set(`${e.slug}\0${e.kind}`, e.id);
    const safe = new Set([...all.filter((e) => e.seed).map((e) => e.id), ...latestMark.values()]);
    let over = kept.length - max;
    kept = kept.filter((e) => over <= 0 || safe.has(e.id) || (over--, false));
  }
  return kept;
}
