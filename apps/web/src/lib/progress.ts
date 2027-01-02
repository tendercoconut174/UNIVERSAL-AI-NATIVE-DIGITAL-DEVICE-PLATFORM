"use client";

import { useEffect, useMemo } from "react";
import type { Place } from "@/domains/compile";
import { merge, type Check, type Progress } from "./backup";
import { solved } from "./challenge";
import { evidence, type Evidence, type Saved } from "./evidence";
import { ensureSeeded, events, marks } from "./marks";
import { makeRoute, parseRoute, type ActiveRoute } from "./active-route";
import { runs } from "./runs";
import { stored } from "./store";
import type { SyncState } from "./account";
import { emptyCapstoneState, parseCapstoneState, type CapstoneState } from "./capstone";
import type { GuidedState } from "./tutor";

/** Everything here is kept in this browser. An optional account syncs a copy; learning never needs one. */
const done = stored<string[]>("nudge:done", []);
const seen = stored<string[]>("nudge:seen", []);
const checks = stored<Record<string, Check>>("nudge:checks", {});
const placed = stored<string[]>("nudge:placed", []);
const tried = stored<Record<string, number[]>>("nudge:tried", {});
/** The goal from before there were several domains. */
const goal = stored<string>("nudge:goal", "");
/** Domain → a path of it, or the place somebody wants to reach. */
const goals = stored<Record<string, string>>("nudge:goals", {});
export const setGoal = (domain: string, id: string) => goals.set({ ...goals.get(), [domain]: id });
/** A goal that the domain does not know is ignored by the guide, so the old one can only mean the first domain. */
export const useGoal = (domain: string): string => { const [all, old] = [goals.use(), goal.use()]; return all[domain] ?? old; };
/** Domain → the ordered route being followed there, so lesson Next follows the route, not course order. */
const activeRoutes = stored<Record<string, ActiveRoute>>("nudge:active-route", {});
export const useActiveRoute = (domain: string): ActiveRoute | null => parseRoute(activeRoutes.use()[domain]);
export const setActiveRoute = (domain: string, title: string, steps: string[], source: ActiveRoute["source"]) => {
  const route = makeRoute(domain, title, steps, source);
  if (route) activeRoutes.set({ ...activeRoutes.get(), [domain]: route });
};
export const clearActiveRoute = (domain: string) => {
  const rest = { ...activeRoutes.get() };
  delete rest[domain];
  activeRoutes.set(rest);
};
/** Project → the steps that are done. */
const steps = stored<Record<string, number[]>>("nudge:steps", {});
export const useSteps = () => steps.use();
export const setStep = (project: string, i: number, on: boolean) => { const now = (steps.get()[project] ?? []).filter((x) => x !== i); steps.set({ ...steps.get(), [project]: on ? [...now, i] : now }); };

/** The latest visit stands last. Opening a lesson is a visit; opening a lab is not, but trying something there is. */
export const setSeen = (trail: string) => { const now = seen.get(); if (trail && now.at(-1) !== trail) seen.set([...now.filter((s) => s !== trail), trail]); };
/** Went through to the end of a lesson. Enough to go on, but not a sign of mastery. */
export const setDone = (slug: string) => { if (!done.get().includes(slug)) done.set([...done.get(), slug]); };
export const setTried = (slug: string, i: number) => { const now = tried.get()[slug] ?? []; if (!now.includes(i)) tried.set({ ...tried.get(), [slug]: [...now, i] }); };
export const setPlaced = (slugs: string[], yes = true) => placed.set([...placed.get().filter((s) => !slugs.includes(s)), ...(yes ? slugs : [])]);
export const usePlaced = () => placed.use();
/** Placement answers per domain+goal, so the check can be left and resumed. Local only. */
const placementAnswers = stored<Record<string, { slug: string; right: boolean }[]>>("nudge:placement", {});
export const usePlacementAnswers = (key: string) => placementAnswers.use()[key] ?? [];
export const setPlacementAnswers = (key: string, answers: { slug: string; right: boolean }[]) =>
  placementAnswers.set({ ...placementAnswers.get(), [key]: answers });

/** Lesson → the step that was open last, so that somebody comes back to the very place. */
const at = stored<Record<string, string>>("nudge:at", {});
export const useAt = () => at.use();
export const setAt = (slug: string, step: string) => { if (at.get()[slug] !== step) at.set({ ...at.get(), [slug]: step }); };

/** The attempt log under the marks, for review scheduling. */
export const useEvents = () => events.use();

/** Whether the learner said yes to the AI tutor (talking and planning). One opt-in, withdrawable anywhere. */
export const tutorConsent = stored<boolean>("nudge:tutor-consent", false);

/** All that this browser remembers about what was done. */
export function useSaved(): Saved {
  // First load with marks from before the log existed: seed it, once.
  useEffect(() => { ensureSeeded(); }, []);
  const [d, s, c, p, t, m, k, r] = [done.use(), seen.use(), checks.use(), placed.use(), tried.use(), marks.use(), solved.use(), runs.use()];
  return useMemo(() => ({ done: d, seen: s, checks: c, placed: p, tried: t, marks: m, solved: k, runs: r }), [d, s, c, p, t, m, k, r]);
}
/** What somebody has shown, as far as it matters on the map of one domain. */
export function useEvidence(domain: string, places: Place[]): Evidence {
  const saved = useSaved();
  return useMemo(() => evidence(domain, places, saved), [domain, places, saved]);
}

export const snapshot = (): Progress => { ensureSeeded(); return { done: done.get(), seen: seen.get(), checks: checks.get(), solved: solved.get(), runs: runs.get(), marks: marks.get(), placed: placed.get(), tried: tried.get(), goals: goals.get(), steps: steps.get(), at: at.get(), events: events.get(), ...(goal.get() ? { goal: goal.get() } : {}) }; };
export function restore(file: Progress) {
  const p = merge(snapshot(), file);
  done.set(p.done); seen.set(p.seen); checks.set(p.checks); solved.set(p.solved); runs.set(p.runs);
  marks.set(p.marks!); placed.set(p.placed!); tried.set(p.tried!); goals.set(p.goals!); steps.set(p.steps!); at.set(p.at ?? {}); events.set(p.events ?? []);
  if (p.goal) goal.set(p.goal);
}

/** Whether the learner said yes to aggregated analytics. Separate from the tutor switch. */
export const analyticsConsent = stored<boolean>("nudge:analytics-consent", false);
/** When this browser's state last changed, for sync tie-breaking. */
const changedAt = stored<string>("nudge:changed-at", "");
export const touchChanged = () => changedAt.set(new Date().toISOString());

const readKey = <T,>(key: string, empty: T): T => {
  try { const raw = localStorage.getItem(key); return raw === null ? empty : (JSON.parse(raw) as T); } catch { return empty; }
};
const writeKey = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage notice covers it */ }
  window.dispatchEvent(new StorageEvent("storage", { key }));
};
/** Capstone drafts and portfolio records in this browser; an account syncs a copy. */
export const capstoneStore = stored<CapstoneState>("nudge:capstones", emptyCapstoneState());
/** Everything an account syncs, gathered from this browser. */
export function collectSync(): SyncState {
  return {
    progress: snapshot(),
    guided: readKey<Record<string, GuidedState>>("nudge:guided", {}),
    activeRoutes: activeRoutes.get(),
    capstones: parseCapstoneState(capstoneStore.get()) ?? emptyCapstoneState(),
    tutorConsent: tutorConsent.get(),
    analyticsConsent: analyticsConsent.get(),
    updatedAt: changedAt.get() || new Date().toISOString(),
  };
}
/** Adopts the merged state the server returned. Merge already happened; nothing is lost. */
export function applySync(state: SyncState) {
  restore(state.progress);
  writeKey("nudge:guided", state.guided);
  activeRoutes.set(state.activeRoutes);
  capstoneStore.set(state.capstones ?? emptyCapstoneState());
  tutorConsent.set(state.tutorConsent);
  analyticsConsent.set(state.analyticsConsent);
  changedAt.set(state.updatedAt);
}
