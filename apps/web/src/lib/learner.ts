/**
 * What the evidence says about how well something is kept, not just shown.
 * A Beta posterior per lesson and kind, from the event log, with retention
 * decay since it was last shown. This is an overlay: standings() and its
 * five states are unchanged, and nothing here takes a lesson away from
 * Done. It only says what is due another look, and how sure we are. Pure.
 */
import type { Place } from "../domains/compile.ts";
import type { Kind } from "../domains/types.ts";
import { seedEvents, type EvidenceEvent } from "./events.ts";
import { FREE_TEXT_WEIGHT, GENERATED_WEIGHT } from "./practice.ts";
import { ENOUGH, known, mastery, standings, WEIGHT, type Evidence, type Standings } from "./guide.ts";

/**
 * Demonstrated strength halves every 45 days without being shown again.
 * A round, defensible default for a first version, not a measured constant
 * of this site's learners; it is one named number so it can be tuned.
 */
export const HALF_LIFE_DAYS = 45;
/** Even a strong lesson is worth another look after this long unshown. */
export const REVIEW_AFTER_DAYS = 60;
/** Exam items weigh double in the posterior: no hints, no tutor, fresh sampling. */
export const EXAM_WEIGHT = 2;

const DAY = 86400000;
const when = (now: Date | string) => (now instanceof Date ? now.getTime() : Date.parse(now));
const daysBetween = (from: string, now: Date | string) => Math.max(0, (when(now) - Date.parse(from)) / DAY);

/** Strength kept after `days` unshown. Monotonic, and never below zero. */
export const retainedAfter = (strength: number, days: number, halfLife = HALF_LIFE_DAYS): number =>
  strength * Math.pow(0.5, Math.max(0, days) / halfLife);

export interface KindEstimate {
  slug: string;
  kind: Kind;
  /** Posterior mean: how strongly this kind has been shown, 0 to 1. */
  strength: number;
  /** Posterior standard deviation. Shrinks as evidence accumulates. */
  uncertainty: number;
  /** Effective attempts behind the estimate, beyond the prior. */
  effective: number;
  /** ISO timestamp of the last success, if any. */
  lastSuccess?: string;
  /** ISO timestamp of the last event of this kind, if any. */
  lastShown?: string;
}

/**
 * One kind of one lesson. The prior is Beta(1, 1): before any evidence the
 * estimate is a half, with wide uncertainty, rather than a false zero.
 * A mark-level attempt adds its WEIGHT split by outcome, as mastery does.
 * A miss or a single quiz pick is one failure or success. A seed's misses
 * add a quarter-unit of failure each (capped), because no miss events exist
 * behind it; a recorded attempt's misses are already in the log as their
 * own events, so they are not counted twice. The questions completion
 * event is skipped when its picks are in the log: the picks are finer.
 */
export function estimateKind(events: EvidenceEvent[], slug: string, kind: Kind): KindEstimate {
  const mine = events.filter((e) => e.slug === slug && e.kind === kind);
  const hasPicks = mine.some((e) => e.item !== undefined && !e.generated);
  let alpha = 1, beta = 1, lastSuccess: string | undefined, lastShown: string | undefined;
  for (const e of mine) {
    if (!lastShown || e.at > lastShown) lastShown = e.at;
    if (!e.miss && e.outcome >= 0.6 && (!lastSuccess || e.at > lastSuccess)) lastSuccess = e.at;
    if (e.miss) { beta += 1; continue; }
    // An assisted success is real, but it shows less: half the weight.
    // A generated item shows less again until its quality is proven, and
    // a model-judged free-text answer (tagged gen:free) less than that.
    // The factors multiply, so assisted generated evidence is quarter-weight.
    const generated = e.generated
      ? GENERATED_WEIGHT * ((e.genItem?.startsWith("gen:free:") || e.genItem?.startsWith("gen:teach:")) ? FREE_TEXT_WEIGHT : 1) : 1;
    // Exam evidence is unaided and sampled unseen: double weight.
    const help = (e.assisted ? 0.5 : 1) * generated * (e.exam ? EXAM_WEIGHT : 1);
    if (e.item !== undefined) { alpha += help * e.outcome; beta += help * (1 - e.outcome); continue; }
    if (kind === "questions" && !e.seed && hasPicks) continue;
    const w = (WEIGHT[kind] ?? 1) * help;
    alpha += w * e.outcome;
    beta += w * (1 - e.outcome) + (e.seed ? 0.25 * Math.min(e.misses, 4) : 0);
  }
  const total = alpha + beta;
  return {
    slug, kind, strength: alpha / total,
    uncertainty: Math.sqrt((alpha * beta) / (total * total * (total + 1))),
    effective: total - 2, lastSuccess, lastShown,
  };
}

export interface LessonEstimate {
  slug: string;
  /** What was shown, as mastery() already counts it. */
  demonstrated: number;
  /** Posterior strength over the kinds that were tried, weighted as mastery. */
  strength: number;
  /** Strength after decay since each kind was last shown successfully. */
  retained: number;
  uncertainty: number;
  /** Day (YYYY-MM-DD) something was last shown here, if ever. */
  lastShown?: string;
  daysSince?: number;
}

/**
 * A lesson's estimate. Kinds with marks but no events — a legacy check or
 * solved challenge that evidence() projected, or progress from before the
 * log — are filled in as seed events, so old progress is estimated too.
 * Untried kinds are left out of strength (the prior is not evidence) but
 * still count as not shown in `demonstrated`, exactly as before.
 */
export function estimateLesson(place: Place, evidence: Evidence, events: EvidenceEvent[], now: Date | string = new Date()): LessonEstimate {
  let filled = events;
  for (const kind of place.shows)
    if (!events.some((e) => e.slug === place.slug && e.kind === kind) && evidence.marks[place.slug]?.[kind])
      filled = [...filled, ...seedEvents({ [place.slug]: { [kind]: evidence.marks[place.slug][kind] } })];
  let weight = 0, strength = 0, retained = 0, uncertainty = 0, lastShown: string | undefined;
  for (const kind of place.shows) {
    const est = estimateKind(filled, place.slug, kind);
    if (!est.lastShown) continue;
    const w = WEIGHT[kind];
    weight += w;
    strength += w * est.strength;
    retained += w * retainedAfter(est.strength, daysBetween(est.lastSuccess ?? est.lastShown, now));
    uncertainty += w * est.uncertainty;
    if (!lastShown || est.lastShown > lastShown) lastShown = est.lastShown;
  }
  return {
    slug: place.slug, demonstrated: mastery(place, evidence.marks),
    strength: weight ? strength / weight : 0, retained: weight ? retained / weight : 0,
    uncertainty: weight ? uncertainty / weight : 0,
    ...(lastShown ? { lastShown: lastShown.slice(0, 10), daysSince: Math.floor(daysBetween(lastShown, now)) } : {}),
  };
}

export interface DueReview extends LessonEstimate {
  title: string;
  href: string;
  state: "mastered" | "learned";
  lastShown: string;
  daysSince: number;
  /** Higher is more overdue: how far retained fell below enough, plus age. */
  urgency: number;
}

/**
 * Lessons that were shown well enough and have since faded: retained
 * strength below ENOUGH, or unshown for REVIEW_AFTER_DAYS. Only lessons
 * actually demonstrated count — finished or placed lessons with no marks
 * have nothing to retain, and are not nagged about. Ordered by urgency,
 * then by teaching order, so a review list still respects the map.
 */
export function dueForReview(
  places: Place[], evidence: Evidence, events: EvidenceEvent[],
  now: Date | string = new Date(), st: Standings = standings(places, evidence),
): DueReview[] {
  const due: DueReview[] = [];
  const order = new Map(places.map((p, i) => [p.slug, i]));
  places.forEach((place) => {
    const standing = st.get(place.slug);
    if (!standing || !known(standing)) return;
    const est = estimateLesson(place, evidence, events, now);
    if (est.demonstrated < ENOUGH || !est.lastShown || est.daysSince === undefined) return;
    if (est.retained >= ENOUGH && est.daysSince <= REVIEW_AFTER_DAYS) return;
    due.push({
      ...est, title: place.title, href: place.href,
      state: standing.state as DueReview["state"], lastShown: est.lastShown, daysSince: est.daysSince,
      urgency: Math.max(0, ENOUGH - est.retained) + Math.min(est.daysSince, 365) / 3650,
    });
  });
  return due.sort((a, b) => b.urgency - a.urgency || order.get(a.slug)! - order.get(b.slug)!);
}
