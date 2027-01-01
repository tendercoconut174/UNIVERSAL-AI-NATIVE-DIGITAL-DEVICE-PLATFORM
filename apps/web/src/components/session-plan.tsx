"use client";

import { tutorEnabled } from "@/lib/tutor-enabled";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Compass } from "lucide-react";
import { known } from "@/lib/guide";
import {
  adaptivePath, applyProposal, asBudget, learnerSummary, planSession, planSignature,
  PLAN_BUDGETS, PLAN_KIND, type PlanBudget, type PlanProposal,
} from "@/lib/planner";
import { setActiveRoute, tutorConsent, useEvents } from "@/lib/progress";
import { stored } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useGuide } from "./guide";

const button = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold";
const side = cn(button, "border hover:bg-wash");

/** Chosen session length, kept in this browser. */
const budgetStore = stored<number>("nudge:plan-budget", 30);
/** The last tutor-sequenced plan per subject, by learner-state signature. */
const planStore = stored<Record<string, { signature: string; proposal: PlanProposal }>>("nudge:plan", {});

/**
 * Today's session: repair, review, finish, learn, practise — planned
 * deterministically from the learner's own evidence, inside a chosen
 * time budget, always with reasons. With the tutor switched on (the
 * same opt-in as talking through a lesson) the model may resequence
 * and explain the same candidates; it cannot invent steps, and any
 * failure leaves the deterministic plan standing. Completion is not
 * ticked here: doing the work writes the evidence, and the plan
 * re-plans itself from it.
 */
export function SessionPlan() {
  const g = useGuide();
  const events = useEvents();
  const agreed = tutorConsent.use();
  const budget = asBudget(budgetStore.use());
  const saved = planStore.use()[g.domain.id];
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    let live = true;
    tutorEnabled("/api/plan").then((on) => { if (live) setEnabled(on); });
    return () => { live = false; };
  }, []);

  const plan = useMemo(
    () => planSession(g.places, g.evidence, events, g.goals, budget),
    [g.places, g.evidence, events, g.goals, budget],
  );
  const summary = useMemo(
    () => learnerSummary(g.domain.title, g.goalName, g.places, g.evidence, events, budget),
    [g.domain.title, g.goalName, g.places, g.evidence, events, budget],
  );
  const signature = planSignature(summary, plan.candidates);
  const shown = saved && saved.signature === signature ? applyProposal(plan, saved.proposal) : { ...plan, notes: {} as Record<string, string>, intro: undefined as string | undefined };
  const sequenced = Boolean(saved && saved.signature === signature && saved.proposal.order.length);

  const askTutor = async () => {
    setBusy(true); setNote("");
    try {
      const r = await fetch("/api/plan", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain: g.domain.id, goal: g.goalName, budget, consent: true, summary, signature,
          candidates: plan.candidates.map((i) => ({ kind: i.kind, slug: i.slug, reason: i.reason })),
        }),
      });
      const data = (await r.json().catch(() => null)) as (PlanProposal & { error?: string }) | null;
      if (data?.order?.length) {
        planStore.set({ ...planStore.get(), [g.domain.id]: { signature, proposal: data } });
        setNote(data.problems?.length ? `Sequenced by the tutor. Left out: ${data.problems.join(" ")}` : "Sequenced by the tutor.");
      } else {
        setNote(data?.error ?? "The planning tutor could not answer just now. The plan below still stands.");
      }
    } catch {
      setNote("The planning tutor could not answer just now. The plan below still stands.");
    } finally { setBusy(false); }
  };

  if (!shown.items.length) return (
    <section id="todays-session" aria-label="Today's session" className="rounded-2xl border bg-sheet p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight"><Compass className="size-6 text-brand" aria-hidden /> Today’s session</h2>
      <p className="mt-2 max-w-2xl text-soft">Nothing is due and nothing is waiting towards “{g.goalName}” — you have done what this goal asks. Pick a new goal on the <a href={`/${g.domain.id}/paths`} className="text-ink underline underline-offset-4 hover:text-brand">learning paths</a>, or revisit a lesson from the map.</p>
    </section>
  );
  return (
    <section id="todays-session" aria-label="Today's session" className="rounded-2xl border bg-sheet p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Compass className="size-6 text-brand" aria-hidden /> Today’s session
        </h2>
        <span className="text-soft">about {shown.minutes} minutes, towards “{g.goalName}”</span>
        <span className="ml-auto flex gap-1" role="group" aria-label="Session length">
          {PLAN_BUDGETS.map((b: PlanBudget) => (
            <button
              key={b} type="button" aria-pressed={budget === b}
              onClick={() => budgetStore.set(b)}
              className={cn("min-h-11 rounded-md px-3 font-semibold tabular-nums", budget === b ? "bg-ink text-page" : "border hover:bg-wash")}
            >{b} min</button>
          ))}
        </span>
      </div>
      {shown.intro && <p className="mt-3 max-w-2xl font-serif text-[1.05rem] leading-relaxed">{shown.intro}</p>}
      <ol className="mt-4">
        {shown.items.map((item, i) => {
          const done = (item.kind === "learn" || item.kind === "finish") && known(g.st.get(item.slug));
          return (
            <li key={item.id} className="border-t py-3.5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-semibold tabular-nums text-soft">{i + 1}.</span>
                <span className="text-sm font-semibold text-brand">{PLAN_KIND[item.kind]}</span>
                <Link href={item.href} onClick={() => setActiveRoute(g.domain.id, "Today’s session", shown.items.map((i) => i.slug), "session")} className="font-semibold underline-offset-4 hover:text-brand hover:underline">{item.title}</Link>
                <span className="text-sm text-soft tabular-nums">about {item.minutes} min</span>
                {done && <span className="flex items-center gap-1 text-sm font-semibold text-good"><Check className="size-4" aria-hidden /> Done</span>}
                <Link href={item.href} onClick={() => setActiveRoute(g.domain.id, "Today’s session", shown.items.map((i) => i.slug), "session")} tabIndex={-1} aria-hidden className="ml-auto text-soft hover:text-brand"><ArrowRight className="size-5" /></Link>
              </div>
              <p className="mt-1 max-w-2xl text-soft">{shown.notes[item.id] ?? item.reason}</p>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-sm text-soft">
        Planned from what you have shown so far — repeated slips first, then what has faded, then the next new step.
        Doing a step updates the plan; nothing is ticked by hand.
      </p>
      {enabled && (
        <div className="mt-4 border-t pt-4">
          {!agreed ? (
            <>
              <p className="max-w-2xl text-soft">
                The AI tutor can resequence this session and explain it like a teacher. If you switch it on,
                a compact summary is sent — counts of what is mastered, due and stuck, repeated-slip tags and
                the steps on offer — never your progress history or anything that names you. The same switch
                covers talking through a lesson, fresh generated practice there, and routing a goal
                you state in your own words. The plan above
                works either way.
              </p>
              <button type="button" onClick={() => tutorConsent.set(true)} className={cn(button, "mt-3 bg-ink text-page hover:bg-ink/85")}>
                Switch on the tutor
              </button>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={askTutor} disabled={busy} className={cn(button, "bg-ink text-page hover:bg-ink/85 disabled:opacity-50")}>
                {busy ? "Planning…" : sequenced ? "Ask the tutor again" : "Sequence this with the tutor"}
              </button>
              <button type="button" onClick={() => tutorConsent.set(false)} className={side}>Switch the tutor off</button>
            </div>
          )}
          <div aria-live="polite">{note && <p className="mt-3 text-soft">{note}</p>}</div>
        </div>
      )}
    </section>
  );
}

/**
 * How a fixed path bends for this learner: steps already known are
 * skipped, with the reason, and what remains keeps path order. The
 * full fixed list stays below it as the fallback and the record.
 */
export function AdaptivePathNote({ slugs }: { slugs: string[] }) {
  const g = useGuide();
  const { remaining, skipped } = useMemo(() => adaptivePath(g.places, g.st, slugs), [g.places, g.st, slugs]);
  if (!skipped.length) return null;
  return (
    <div className="mt-4 rounded-xl bg-wash p-4">
      <p className="font-semibold">For you, this path is {remaining.length} of {slugs.length} steps.</p>
      <p className="mt-1 text-soft">
        Skipped as already known: {skipped.map((s) => s.title).join(", ")}.
        {remaining[0] && <> Next for you: <Link href={remaining[0].href} onClick={() => setActiveRoute(g.domain.id, "Your path", remaining.map((s) => s.slug), "path")} className="text-ink underline underline-offset-4 hover:text-brand">{remaining[0].title}</Link>.</>}
      </p>
      <details className="mt-2">
        <summary className="cursor-pointer font-semibold underline-offset-4 hover:underline">Why each step is skipped</summary>
        <ul className="mt-2 space-y-1 text-soft">
          {skipped.map((s) => <li key={s.slug}><span className="font-semibold text-ink">{s.title}</span> — {s.why}</li>)}
        </ul>
      </details>
    </div>
  );
}
