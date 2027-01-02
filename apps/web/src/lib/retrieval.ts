/**
 * Delayed, interleaved retrieval. Review used to be a list of faded
 * lessons in urgency order — same course, same kind, back to back.
 * This builds a short mixed session instead: what has faded, what is
 * shaky, and what was only ever taken as known (placed or finished,
 * never shown), interleaved across courses and kinds, with a
 * teach-back every third item. Spacing comes from the learner model:
 * nothing shown today is retrieved today. Pure.
 */
import type { Place } from "../domains/compile.ts";
import type { EvidenceEvent } from "./events.ts";
import { known, standings, type Evidence, type Standings } from "./guide.ts";
import { dueForReview, estimateLesson } from "./learner.ts";

export type RetrievalMode = "questions" | "calculation" | "teach-back";
export interface RetrievalItem {
  slug: string; title: string; href: string; group: string;
  mode: RetrievalMode;
  /** Why this is in the session, in a few words. */
  why: string;
  daysSince?: number;
}

const ANCHOR: Record<RetrievalMode, string> = {
  questions: "#in-check", calculation: "#do-calculation", "teach-back": "#in-generated-practice",
};

/**
 * The session, at most `size` items. Candidates are scored by need
 * (faded most first, unverified assumed knowledge next, then shaky),
 * then interleaved round-robin by course group so no two neighbours
 * come from the same course while alternatives exist.
 */
export function retrievalSession(
  places: Place[], evidence: Evidence, events: EvidenceEvent[],
  now: Date | string = new Date(), size = 8,
  st: Standings = standings(places, evidence),
): RetrievalItem[] {
  const by = new Map(places.map((p) => [p.slug, p]));
  interface Cand { slug: string; score: number; why: string; daysSince?: number }
  const cands = new Map<string, Cand>();
  const offer = (c: Cand) => { const old = cands.get(c.slug); if (!old || c.score > old.score) cands.set(c.slug, c); };

  for (const due of dueForReview(places, evidence, events, now, st)) {
    if (due.daysSince < 1) continue; // shown today: spacing, not cramming
    offer({ slug: due.slug, score: 2 + due.urgency, why: `Faded since ${due.daysSince} days ago`, daysSince: due.daysSince });
  }

  for (const p of places) {
    const s = st.get(p.slug);
    if (!s || p.kind !== "lesson") continue;
    const est = estimateLesson(p, evidence, events, now);
    // Taken as known, never shown: placement and finishing are claims.
    // A delayed retrieval is how a claim becomes evidence.
    if (s.assumed && est.demonstrated === 0)
      offer({ slug: p.slug, score: 1.5, why: "Taken as known — not shown yet" });
    // Shown, shaky, and not shown today: spacing, not cramming.
    else if (known(s) && !s.assumed && est.daysSince !== undefined && est.daysSince >= 1 && est.retained < 0.85)
      offer({ slug: p.slug, score: 1 + (0.85 - est.retained), why: `Kept about ${Math.round(est.retained * 100)}%`, daysSince: est.daysSince });
  }

  // Round-robin by group, strongest first inside each group.
  const groups = new Map<string, Cand[]>();
  for (const c of [...cands.values()].sort((a, b) => b.score - a.score)) {
    const g = by.get(c.slug)?.group ?? "";
    groups.set(g, [...(groups.get(g) ?? []), c]);
  }
  const queues = [...groups.values()];
  const picked: Cand[] = [];
  while (picked.length < size && queues.some((q) => q.length)) {
    // Take from the queue whose head scores highest, but never the
    // same group twice in a row while another queue has anything.
    const lastGroup = picked.length ? by.get(picked[picked.length - 1].slug)?.group : null;
    const order = queues.filter((q) => q.length)
      .sort((a, b) => b[0].score - a[0].score);
    const queue = order.find((q) => by.get(q[0].slug)?.group !== lastGroup) ?? order[0];
    picked.push(queue.shift()!);
  }

  return picked.map((c, i) => {
    const p = by.get(c.slug)!;
    const mode: RetrievalMode = i % 3 === 2 ? "teach-back"
      : p.shows.includes("calculation") && i % 3 === 1 ? "calculation" : "questions";
    return {
      slug: c.slug, title: p.title, group: p.group, mode, why: c.why,
      href: `${p.href}${ANCHOR[mode]}`, ...(c.daysSince !== undefined ? { daysSince: c.daysSince } : {}),
    };
  });
}
