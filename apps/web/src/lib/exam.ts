/**
 * Mastery exams: one sampled, interleaved form per course.
 *
 * An exam is not practice. There are no hints, no tutor and no feedback
 * until the form is submitted, because the result is meant to show what
 * somebody can do unaided. It is also not proctored and makes no such
 * claim: sampling, order and calculation numbers are randomised so a
 * memorised form does not transfer, and that is the whole of the
 * integrity story until capstones add proof of work. See
 * docs/exam-validity.md for the blueprint, the pass standard and what
 * this does and does not prove. Pure: no React, no storage.
 */
import { rng, seedOf, shuffle } from "./num.ts";

export type ExamKind = "mcq" | "calculation" | "explain";

/** One lesson's contribution to the item bank, serialisable. */
export interface ExamLesson {
  /** Progress key (bare for AI, `domain:slug` elsewhere). */
  slug: string;
  title: string;
  chapter: string;
  href: string;
  quiz: { q: string; options: string[]; answer: number; why: string }[];
  /** Precomputed number-set variants of the lesson's calculation. */
  calculations: { ask: string; answer: number; how: string }[];
  /** Explain-in-your-own-words prompt with a keyword rubric, if authored material supports one. */
  explain?: { ask: string; points: { label: string; any: string[] }[] };
}

export interface ExamItem {
  id: string;
  slug: string;
  title: string;
  chapter: string;
  href: string;
  kind: ExamKind;
  ask: string;
  /** MCQ only, already shuffled for this form. */
  options?: string[];
  /** MCQ: index into `options`. Calculation: the numeric answer. Explain: unused. */
  answer?: number;
  /** Calculation worked solution / MCQ why. Shown only after submission. */
  why?: string;
  points?: { label: string; any: string[] }[];
  /** Authored quiz index, for item-level analytics. -1 when not an MCQ. */
  item: number;
}

/**
 * Pass standard. 70% overall is far above the ~33% a guesser scores on
 * three-option items (the chance of guessing to 70% on a 20-item form is
 * well under 1%), and below the 85% "mastered" bar used for lesson
 * evidence, because a single sitting should not demand what repeated
 * practice demonstrates. The chapter floor stops strength in one chapter
 * compensating for absence in another: every chapter with at least two
 * items must reach half. Both numbers are documented defaults to be
 * calibrated against analytics item data, not measured constants.
 */
export const PASS_MARK = 0.7;
export const CHAPTER_FLOOR = 0.5;
/** A failed recorded attempt may be retaken after this long, with a fresh form. */
export const RETAKE_COOLDOWN_MS = 24 * 3600_000;
/** A passed recorded attempt stands; a fresh recorded form after this long. */
export const PASS_STANDS_MS = 30 * 24 * 3600_000;
/** Guidance, never a cutoff: about two minutes an item, extra time always fine. */
export const MINUTES_PER_ITEM = 2;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Form length: roughly one item a lesson, bounded so small courses still sample and large ones stay sittable. */
export const formLength = (lessons: number) => clamp(Math.round(lessons * 0.9), 12, 24);

/** Kind pattern: mostly MCQ, a quarter calculation, some explain, interleaved rather than blocked. */
const PATTERN: ExamKind[] = ["mcq", "calculation", "mcq", "mcq", "explain", "mcq", "calculation", "mcq"];

function itemFrom(lesson: ExamLesson, kind: ExamKind, r: () => number): ExamItem | null {
  const base = { slug: lesson.slug, title: lesson.title, chapter: lesson.chapter, href: lesson.href };
  if (kind === "calculation" && lesson.calculations.length) {
    const i = Math.floor(r() * lesson.calculations.length);
    const c = lesson.calculations[i];
    return { ...base, id: `${lesson.slug}:calc:${i}`, kind, ask: c.ask, answer: c.answer, why: c.how, item: -1 };
  }
  if (kind === "explain" && lesson.explain)
    return { ...base, id: `${lesson.slug}:explain`, kind, ask: lesson.explain.ask, points: lesson.explain.points, item: -1 };
  if (lesson.quiz.length) {
    const i = Math.floor(r() * lesson.quiz.length);
    const q = lesson.quiz[i];
    const order = shuffle(q.options.map((_, k) => k), r);
    return {
      ...base, id: `${lesson.slug}:q${i}`, kind: "mcq", ask: q.q,
      options: order.map((k) => q.options[k]), answer: order.indexOf(q.answer), why: q.why, item: i,
    };
  }
  return null;
}

/**
 * Sample one form. Stratified by chapter (round-robin, so every chapter
 * is represented before any chapter repeats), lessons shuffled within a
 * chapter, kinds following the pattern with fallback to whatever the
 * lesson offers, and the finished form interleaved by chapter so no two
 * neighbours share a chapter while an alternative exists. The same seed
 * makes the same form, which is what makes an interrupted sitting
 * resumable; a new seed is a fresh form.
 */
export function buildExam(lessons: ExamLesson[], seed: string): ExamItem[] {
  const r = rng(seedOf(seed));
  const chapters = new Map<string, ExamLesson[]>();
  for (const l of lessons) chapters.set(l.chapter, [...(chapters.get(l.chapter) ?? []), l]);
  const queues = [...chapters.values()].map((ls) => shuffle(ls, r));
  const target = Math.min(formLength(lessons.length), lessons.length * 2);
  const picked: ExamItem[] = [];
  const used = new Set<string>();
  let round = 0;
  while (picked.length < target && round < 4) {
    let progressed = false;
    for (const q of queues) {
      if (picked.length >= target) break;
      const lesson = q[round % q.length];
      if (!lesson) continue;
      const kind = PATTERN[picked.length % PATTERN.length];
      // A revisited lesson must contribute a fresh item, not a duplicate.
      let item: ExamItem | null = null;
      for (const k of [kind, "mcq", "calculation", "explain"] as ExamKind[]) {
        for (let tries = 0; tries < 4 && !item; tries++) {
          const candidate = itemFrom(lesson, k, r);
          if (candidate && !used.has(candidate.id)) item = candidate;
        }
        if (item) break;
      }
      if (!item || used.has(item.id)) continue;
      used.add(item.id);
      picked.push(item);
      progressed = true;
    }
    round++;
    if (!progressed) break;
  }
  // Interleave: greedy by chapter, never repeating a chapter while another remains.
  const byChapter = new Map<string, ExamItem[]>();
  for (const i of picked) byChapter.set(i.chapter, [...(byChapter.get(i.chapter) ?? []), i]);
  const out: ExamItem[] = [];
  let last = "";
  while (out.length < picked.length) {
    const options = [...byChapter.entries()].filter(([c, q]) => q.length && c !== last);
    const pool = options.length ? options : [...byChapter.entries()].filter(([, q]) => q.length);
    pool.sort((a, b) => b[1].length - a[1].length);
    const [chapter, queue] = pool[0];
    out.push(queue.shift()!);
    last = chapter;
  }
  return out;
}

export type Answer = number | string | undefined;

/** One item's score, 0 to 1. Explain items score the share of rubric points named. */
export function scoreItem(item: ExamItem, answer: Answer): number {
  if (item.kind === "mcq") return typeof answer === "number" && answer === item.answer ? 1 : 0;
  if (item.kind === "calculation") {
    const given = typeof answer === "string" ? Number(answer.replace(/,/g, "")) : answer;
    if (typeof given !== "number" || !Number.isFinite(given) || item.answer === undefined) return 0;
    const tolerance = Math.max(0.01, Math.abs(item.answer) * 0.01);
    return Math.abs(given - item.answer) <= tolerance ? 1 : 0;
  }
  const text = typeof answer === "string" ? answer.toLowerCase() : "";
  if (!text.trim() || !item.points?.length) return 0;
  const hit = item.points.filter((p) => p.any.some((w) => text.includes(w.toLowerCase()))).length;
  return hit / item.points.length;
}

export interface ChapterScore { chapter: string; score: number; of: number; repair: { slug: string; title: string; href: string }[] }
export interface ExamResult {
  score: number;
  passed: boolean;
  chapters: ChapterScore[];
  /** Per-item scores, aligned with the form. */
  scores: number[];
}

export function scoreExam(items: ExamItem[], answers: Answer[]): ExamResult {
  const scores = items.map((item, i) => scoreItem(item, answers[i]));
  const score = items.length ? scores.reduce((a, b) => a + b, 0) / items.length : 0;
  const chapters = new Map<string, ChapterScore & { sum: number }>();
  items.forEach((item, i) => {
    const c = chapters.get(item.chapter) ?? { chapter: item.chapter, score: 0, of: 0, repair: [], sum: 0 };
    c.of++;
    c.sum += scores[i];
    if (scores[i] < 1 && !c.repair.some((x) => x.slug === item.slug))
      c.repair.push({ slug: item.slug, title: item.title, href: item.href });
    chapters.set(item.chapter, c);
  });
  const list = [...chapters.values()].map(({ sum, ...c }) => ({ ...c, score: c.of ? sum / c.of : 0 }));
  const passed = score >= PASS_MARK && list.every((c) => c.of < 2 || c.score >= CHAPTER_FLOOR);
  return { score, passed, chapters: list, scores };
}

export interface ExamAttempt {
  id: string;
  domain: string;
  course: string;
  at: string;
  score: number;
  passed: boolean;
  /** Recorded attempts count towards a credential and need an account; practice forms do not. */
  recorded: boolean;
  chapters: { chapter: string; score: number; of: number }[];
}

/** When the next recorded attempt may start, or null if one may start now. Practice forms are never blocked. */
export function retakeAt(attempts: ExamAttempt[], domain: string, course: string, now: number): number | null {
  const mine = attempts.filter((a) => a.recorded && a.domain === domain && a.course === course)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const last = mine[0];
  if (!last) return null;
  const until = Date.parse(last.at) + (last.passed ? PASS_STANDS_MS : RETAKE_COOLDOWN_MS);
  return until > now ? until : null;
}
