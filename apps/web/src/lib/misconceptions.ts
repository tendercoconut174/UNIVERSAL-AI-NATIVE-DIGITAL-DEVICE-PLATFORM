/**
 * A name for a wrong answer, derived from the content that already exists
 * rather than hand-tagging every question. A distractor is matched, in
 * order, against the lesson's authored mistakes, its glossary terms, the
 * distinctive word it shares with the explanation, and a small lexicon of
 * wrong-answer shapes. What matches nothing is still identified by lesson,
 * question and choice, so it can be counted; it is just not named. The
 * coverage is measured in tests/learner.test.ts and reported honestly:
 * most distractors get the item tag, a minority a specific one. Pure.
 */
import type { Place } from "../domains/compile.ts";
import type { Kind } from "../domains/types.ts";
import type { EvidenceEvent } from "./events.ts";

const STOP = new Set("the a an and or of to in is it its that this with for on as are be by not no does do if then than so from into at can will would one two".split(" "));
const tokens = (text: string) =>
  new Set((text.toLowerCase().match(/[a-z][a-z-]{3,}/g) ?? []).filter((w) => !STOP.has(w)));
const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Shapes a wrong answer takes across subjects, whatever the lesson. */
const SHAPES: [string, RegExp][] = [
  ["absolute", /\b(always|never|nothing|no effect|every|any)\b/i],
  ["scale", /\b(double|half|twice|percent|ten times)\b|%/i],
  ["no-change", /\b(stays the same|unchanged|the same)\b/i],
  ["direction", /\b(increase|decrease|faster|slower|higher|lower|more|less)\b/i],
  ["chance", /\b(random|chance|guess)\b/i],
];

export interface Distractor {
  slug: string;
  kind?: Kind;
  item: number;
  choice: number;
  /** The wrong option's text. */
  option: string;
  /** The question's explanation of the right answer. */
  why?: string;
  /** The lesson's authored "what goes wrong" list, if it has one. */
  mistakes?: { see: string; fix: string }[];
  /** The lesson's glossary terms, if it has them. */
  terms?: string[];
}

/**
 * The tag for one wrong pick. Prefixes say how specific it is: `mistake:`
 * and `term:` name authored content, `topic:` the shared distinctive word,
 * `shape:` a cross-subject pattern, and `item:` only the distractor itself.
 */
export function misconceptionTag(d: Distractor): string {
  const option = tokens(d.option);
  let best = -1, bestOverlap = 1;
  (d.mistakes ?? []).forEach((m, i) => {
    const overlap = [...option].filter((t) => tokens(m.see).has(t)).length;
    if (overlap > bestOverlap) { best = i; bestOverlap = overlap; }
  });
  if (best >= 0) return `mistake:${d.slug}:${best}`;
  const term = (d.terms ?? []).find((t) => t.length >= 3 && d.option.toLowerCase().includes(t.toLowerCase()));
  if (term) return `term:${d.slug}:${slugify(term)}`;
  const shared = [...option].filter((t) => tokens(d.why ?? "").has(t)).sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  if (shared[0]) return `topic:${d.slug}:${shared[0]}`;
  const shape = SHAPES.find(([, re]) => re.test(d.option));
  if (shape) return `shape:${shape[0]}`;
  return `item:${d.slug}:q${d.item}:c${d.choice}`;
}

/** Whether a tag names something more specific than the distractor itself. */
export const isSpecificTag = (tag: string): boolean => !tag.startsWith("item:");

export interface Misconception {
  slug: string;
  kind: Kind;
  tag: string;
  count: number;
  /** ISO timestamp of the most recent occurrence. */
  lastAt: string;
  /** Where to go to repair it: the lesson this kind leans on, else itself. */
  repair: string;
}

/**
 * Recent misconceptions, counted per lesson and tag. Repair follows the
 * map's `leans` for the kind that went wrong. Questions lean on nothing in
 * the compiled map today, so a quiz misconception repairs at its own
 * lesson; calculation, prediction and code point back as advise() does.
 */
export function misconceptionSummary(
  events: EvidenceEvent[], places: Place[] = [],
  { now = new Date(), windowDays = 90 }: { now?: Date | string; windowDays?: number } = {},
): Misconception[] {
  const from = new Date((now instanceof Date ? now.getTime() : Date.parse(now)) - windowDays * 86400000).toISOString();
  const by = new Map(places.map((p) => [p.slug, p]));
  const counted = new Map<string, Misconception>();
  for (const e of events) {
    if (!e.tag || e.at < from || (!e.miss && e.outcome >= 1)) continue;
    const key = `${e.slug}\0${e.kind}\0${e.tag}`;
    const old = counted.get(key);
    if (old) { old.count++; if (e.at > old.lastAt) old.lastAt = e.at; }
    else counted.set(key, { slug: e.slug, kind: e.kind, tag: e.tag, count: 1, lastAt: e.at, repair: by.get(e.slug)?.leans[e.kind] ?? e.slug });
  }
  return [...counted.values()].sort((a, b) => b.count - a.count || (a.lastAt < b.lastAt ? 1 : -1));
}
