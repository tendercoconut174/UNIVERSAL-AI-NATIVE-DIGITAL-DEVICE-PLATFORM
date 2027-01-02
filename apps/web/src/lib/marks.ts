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

/**
 * Recent conversational-tutor help, per lesson. Help before evidence is
 * recorded as assisted, like a hint: a general conversation is a nudge
 * (level 1, no cap); help during the check beat is a stronger hint
 * (level 2, capped at 0.6 by setMark). Expires after two hours so a
 * chat yesterday does not tax today's honest attempt.
 */
export const tutorHelp = stored<Record<string, { at: number; level: number }>>("nudge:tutor-help", {});
export function noteTutorHelp(slug: string, level: number) {
  const all = tutorHelp.get();
  const old = all[slug];
  tutorHelp.set({ ...all, [slug]: { at: Date.now(), level: Math.max(level, old && Date.now() - old.at < 2 * 3600_000 ? old.level : 0) } });
}
const recentHelp = (slug: string) => {
  const help = tutorHelp.get()[slug];
  return help && Date.now() - help.at < 2 * 3600_000 ? help.level : 0;
};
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
  attempt: Pick<EvidenceEvent, "outcome" | "misses" | "firstTry" | "item" | "choice" | "tag" | "bench" | "assisted" | "hint" | "generated" | "genItem" | "exam">,
) {
  append({ slug, kind, ...attempt });
}

export function setMark(
  slug: string, kind: Kind, score: number, misses: number,
  extra: Pick<EvidenceEvent, "firstTry" | "tag" | "bench" | "miss" | "assisted" | "hint"> = {},
) {
  // Conversational help before this attempt counts as assisted, honestly.
  const help = extra.miss ? 0 : recentHelp(slug);
  const hint = Math.max(extra.hint ?? 0, help);
  if (help >= 2) score = Math.min(score, 0.6);
  // Seed before the old mark is overwritten, or it would be lost to the log.
  append({
    slug, kind, outcome: score, misses,
    firstTry: extra.firstTry ?? (score === 1 && misses === 0 ? true : misses > 0 ? false : undefined),
    ...(extra.tag ? { tag: extra.tag } : {}),
    ...(extra.bench ? { bench: extra.bench } : {}),
    ...(extra.miss ? { miss: true } : {}),
    ...(extra.assisted || help ? { assisted: true, hint: hint || 1 } : {}),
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
