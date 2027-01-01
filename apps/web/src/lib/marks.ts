"use client";

import type { Kind } from "@/domains/types";
import { MAX_EVENTS, pruneEvents, seedEvents, type EvidenceEvent } from "./events";
import type { Marks } from "./guide";
import { stored } from "./store";

/** What somebody has shown, by lesson and kind. Kept in this browser. */
export const marks = stored<Marks>("nudge:marks", {});
/**
 * How they got there: the append-only attempt log under the marks, kept
 * beside them in local storage. IndexedDB was considered and set aside:
 * everything here is synchronous (stored() over localStorage, read during
 * render, snapshot/restore in one step), and making every mark write async
 * would change that architecture for a log that is capped well under a
 * megabyte (see MAX_EVENTS). If keeping it fails, the storage notice that
 * already covers the marks covers this too, and the marks still stand.
 */
export const events = stored<EvidenceEvent[]>("nudge:events", []);

const today = () => new Date().toISOString().slice(0, 10);
let seq = 0;
const nextId = (at: string) =>
  `e${Date.parse(at).toString(36)}-${(++seq).toString(36).padStart(4, "0")}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Migration, once: marks from before the log existed become seed events.
 * Idempotent — seed ids are made from the marks, and a log that already
 * has anything in it is left alone. Legacy quiz checks and solved
 * challenges are not seeded here (their records live elsewhere); evidence()
 * still projects them into marks, and the learner model fills them in.
 */
export function ensureSeeded(): EvidenceEvent[] {
  const log = events.get();
  if (log.length) return log;
  const seed = seedEvents(marks.get());
  if (seed.length) events.set(seed);
  return seed;
}

function append(partial: Omit<EvidenceEvent, "id" | "at">) {
  ensureSeeded();
  const at = new Date().toISOString();
  const next = [...events.get(), { ...partial, id: nextId(at), at }];
  events.set(next.length > MAX_EVENTS ? pruneEvents(next) : next);
}

/**
 * One attempt that does not set a mark: a single quiz pick, right or wrong.
 * The mark still comes from setMark when the attempt as a whole ends.
 */
export function recordAttempt(
  slug: string, kind: Kind,
  attempt: Pick<EvidenceEvent, "outcome" | "misses" | "firstTry" | "item" | "choice" | "tag" | "bench" | "assisted" | "hint">,
) {
  append({ slug, kind, ...attempt });
}

export function setMark(
  slug: string, kind: Kind, score: number, misses: number,
  extra: Pick<EvidenceEvent, "firstTry" | "tag" | "bench" | "miss" | "assisted" | "hint"> = {},
) {
  // Seed before the old mark is overwritten, or it would be lost to the log.
  append({
    slug, kind, outcome: score, misses,
    firstTry: extra.firstTry ?? (score === 1 && misses === 0 ? true : misses > 0 ? false : undefined),
    ...(extra.tag ? { tag: extra.tag } : {}),
    ...(extra.bench ? { bench: extra.bench } : {}),
    ...(extra.miss ? { miss: true } : {}),
    ...(extra.assisted ? { assisted: true, hint: extra.hint ?? 1 } : {}),
  });
  const all = marks.get();
  marks.set({ ...all, [slug]: { ...all[slug], [kind]: { score, misses, on: today() } } });
}
/** One more mistake. What was shown before stays until the attempt is over. */
export function setMiss(slug: string, kind: Kind, extra: Pick<EvidenceEvent, "tag" | "bench" | "assisted" | "hint"> = {}) {
  const old = marks.get()[slug]?.[kind];
  // The event records the failure and the misses so far; its outcome is the
  // preserved score, so folding the log still gives exactly these marks.
  setMark(slug, kind, old?.score === 1 ? 0.6 : (old?.score ?? 0), (old?.misses ?? 0) + 1, { ...extra, miss: true, firstTry: false });
}
