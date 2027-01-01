"use client";

import { tutorEnabled } from "@/lib/tutor-enabled";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Route } from "lucide-react";
import {
  goalRoute, goalSummary, normaliseGoal, pickGoals, retrieveCandidates,
  type GoalCandidate, type GoalProposal,
} from "@/lib/goal-route";
import { setActiveRoute, setGoal, tutorConsent } from "@/lib/progress";
import type { Hit } from "@/lib/search";
import { stored } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useGuide } from "./guide";

const button = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold";
const side = cn(button, "border hover:bg-wash");

/** The last goal per subject, and the tutor's routing of it, kept in this browser. */
const goalStore = stored<Record<string, { goal: string; proposal?: GoalProposal }>>("nudge:goal-route", {});

/**
 * Say it in your own words: "I want to build a chatbot for my shop"
 * becomes a route through the map. The deterministic half needs no
 * permission and sends nothing — lexical retrieval over the search
 * index finds the candidate lessons, the prerequisite closure builds
 * the route, known lessons are skipped with reasons. With the tutor
 * switched on (the same opt-in as everywhere else) the model may
 * interpret the goal, choose truer ends from the same candidates and
 * narrate — or ask one clarifying question. It cannot invent lessons,
 * and any failure leaves the deterministic route standing. Starting
 * the route points Today's session at its end.
 */
export function GoalRoute() {
  const g = useGuide();
  const agreed = tutorConsent.use();
  const saved = goalStore.use()[g.domain.id];
  // Null until the learner types/submits: the saved goal shows through.
  const [draft, setDraft] = useState<string | null>(null);
  const [goalText, setGoalText] = useState<string | null>(null);
  const goal = goalText ?? saved?.goal ?? "";
  const shownDraft = draft ?? saved?.goal ?? "";
  const [hits, setHits] = useState<Hit[] | "none" | null>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [answer, setAnswer] = useState("");

  useEffect(() => {
    let live = true;
    tutorEnabled("/api/goal").then((on) => { if (live) setEnabled(on); });
    return () => { live = false; };
  }, []);

  const loadHits = () => {
    if (hits === null || hits === "none")
      fetch("/search.json").then((r) => r.json()).then(setHits, () => setHits("none"));
  };
  useEffect(() => { if (goal) loadHits(); }, [goal]); // eslint-disable-line react-hooks/exhaustive-deps

  const candidates: GoalCandidate[] = goal && Array.isArray(hits)
    ? retrieveCandidates(hits, goal, g.domain.id).filter((c) => g.places.some((p) => p.slug === c.slug))
    : [];
  const proposal = saved && normaliseGoal(saved.goal) === normaliseGoal(goal) ? saved.proposal : undefined;
  const ends = proposal?.goals.length ? proposal.goals : pickGoals(candidates);
const route = goalRoute(g.places, g.st, ends, candidates);
  const refined = Boolean(proposal?.goals.length);

  const findRoute = (text: string) => {
    const clean = text.replace(/\s+/g, " ").trim().slice(0, 300);
    setNote(""); setAnswer("");
    setGoalText(clean);
    goalStore.set({ ...goalStore.get(), [g.domain.id]: { goal: clean } });
  };

  const askTutor = async (text: string) => {
    setBusy(true); setNote("");
    try {
      const r = await fetch("/api/goal", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain: g.domain.id, goal: text, consent: true,
          summary: goalSummary(g.places, g.st),
        }),
      });
      const data = (await r.json().catch(() => null)) as (GoalProposal & { error?: string }) | null;
      if (data && (data.goals?.length || data.clarify)) {
        goalStore.set({ ...goalStore.get(), [g.domain.id]: { goal: text, proposal: data } });
        setGoalText(text); setDraft(text);
        setNote(data.clarify
          ? "One question first, so the route goes to the right place."
          : data.problems?.length
            ? `Routed by the tutor. Left out: ${data.problems.join(" ")}`
            : "Routed by the tutor.");
      } else {
        setNote(data?.error ?? "The routing tutor could not answer just now. The route below still stands.");
      }
    } catch {
      setNote("The routing tutor could not answer just now. The route below still stands.");
    } finally { setBusy(false); }
  };

  const hours = route.minutes >= 60
    ? `about ${Math.round(route.minutes / 6) / 10} hour${Math.round(route.minutes / 6) / 10 === 1 ? "" : "s"}`
    : `about ${route.minutes} minutes`;
  const examples: Record<string, string> = {
    ai: "A goal like “I want to build a chatbot for my shop” or “why do transformers hallucinate?”",
    networking: "A goal like “why does my Wi-Fi drop in the back room?” or “I want to set up a safe home network”",
    linux: "A goal like “I want a small computer that runs by itself” or “who may read this file, and why?”",
  };

  return (
    <section aria-label="Route to your goal" className="rounded-2xl border bg-sheet p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
        <Route className="size-6 text-brand" aria-hidden /> Say it in your own words
      </h2>
      <p className="mt-2 max-w-2xl text-soft">
        {examples[g.domain.id] ?? "A goal in your own words"} becomes a route through the map —
        what it builds on, in order, skipping what you already know.
      </p>
      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(e) => { e.preventDefault(); if (shownDraft.trim()) findRoute(shownDraft); }}
      >
        <label className="sr-only" htmlFor="goal-words">Your goal, in your own words</label>
        <input
          id="goal-words" value={shownDraft} maxLength={300}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="I want to…"
          className="min-h-11 min-w-0 flex-1 rounded-md border bg-page px-3"
        />
        <button type="submit" disabled={!shownDraft.trim()} className={cn(button, "bg-ink text-page hover:bg-ink/85 disabled:opacity-50")}>
          Find my route
        </button>
      </form>

      <div aria-live="polite">
        {goal && hits === null && <p className="mt-4 text-soft">Looking through the map…</p>}
        {goal && hits === "none" && (
          <p className="mt-4 text-soft">The list of topics could not be loaded. Check your connection and try again.</p>
        )}
        {goal && Array.isArray(hits) && !candidates.length && (
          <p className="mt-4 max-w-2xl text-soft">
            No lesson here matches those words yet. Try naming the thing itself — a topic, a tool, a question —
            or browse the <Link href={`/${g.domain.id}/map`} className="text-ink underline underline-offset-4 hover:text-brand">knowledge map</Link>.
          </p>
        )}
      </div>

      {route.steps.length > 0 && (
        <>
          {proposal?.intro && <p className="mt-4 max-w-2xl font-serif text-[1.05rem] leading-relaxed">{proposal.intro}</p>}
          <p className="mt-4 text-soft">
            {route.steps.length} {route.steps.length === 1 ? "step" : "steps"}, {hours} of lessons,
            ending at {route.goals.map((s) => g.at(s).title).join(" and ")}.
            {refined ? " Ends chosen by the tutor from the lessons your words matched." : " Found from the words in your goal."}
          </p>
          <ol className="mt-2">
            {route.steps.map((step, i) => (
              <li key={step.slug} className="border-t py-3.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-semibold tabular-nums text-soft">{i + 1}.</span>
                  {step.goal && <span className="text-sm font-semibold text-brand">Goal</span>}
                  <Link href={step.href} onClick={() => setActiveRoute(g.domain.id, `Route: ${goal}`, route.steps.map((s) => s.slug), "goal")} className="font-semibold underline-offset-4 hover:text-brand hover:underline">{step.title}</Link>
                  <span className="text-sm text-soft tabular-nums">about {step.minutes} min</span>
                  <Link href={step.href} onClick={() => setActiveRoute(g.domain.id, `Route: ${goal}`, route.steps.map((s) => s.slug), "goal")} tabIndex={-1} aria-hidden className="ml-auto text-soft hover:text-brand"><ArrowRight className="size-5" /></Link>
                </div>
                <p className="mt-1 max-w-2xl text-soft">{proposal?.notes[step.slug] ?? step.reason}</p>
              </li>
            ))}
          </ol>
          {route.skipped.length > 0 && (
            <details className="mt-2">
              <summary className="cursor-pointer font-semibold underline-offset-4 hover:underline">
                Skipped as already known ({route.skipped.length})
              </summary>
              <ul className="mt-2 space-y-1 text-soft">
                {route.skipped.map((s) => (
                  <li key={s.slug} className="flex items-baseline gap-2">
                    <Check className="size-4 shrink-0 text-good" aria-hidden />
                    <span><span className="font-semibold text-ink">{s.title}</span> — {s.why}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link
              href={`/${g.domain.id}#todays-session`}
              onClick={() => { if (route.goals[0]) setGoal(g.domain.id, route.goals[0]); setActiveRoute(g.domain.id, `Route: ${goal}`, route.steps.map((s) => s.slug), "goal"); }}
              className={cn(button, "bg-ink text-page hover:bg-ink/85")}
            >
              Start this route <ArrowRight className="size-4" aria-hidden />
            </Link>
            <span className="text-sm text-soft">Today’s session will plan towards {route.goals[0] ? g.at(route.goals[0]).title : "this goal"}.</span>
          </div>
        </>
      )}

      {proposal?.clarify && (
        <div className="mt-4 rounded-xl bg-wash p-4">
          <p className="font-semibold">{proposal.clarify}</p>
          <form
            className="mt-3 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (answer.trim()) void askTutor(`${goal} — ${answer.trim()}`.slice(0, 300));
            }}
          >
            <label className="sr-only" htmlFor="goal-answer">Your answer</label>
            <input
              id="goal-answer" value={answer} maxLength={150}
              onChange={(e) => setAnswer(e.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-md border bg-page px-3"
            />
            <button type="submit" disabled={busy || !answer.trim()} className={cn(button, "bg-ink text-page hover:bg-ink/85 disabled:opacity-50")}>
              {busy ? "Routing…" : "Answer and route"}
            </button>
          </form>
        </div>
      )}

      {enabled && goal && candidates.length > 0 && (
        <div className="mt-4 border-t pt-4">
          {!agreed ? (
            <>
              <p className="max-w-2xl text-soft">
                The AI tutor can read your goal properly — choose the truer ends from the lessons your
                words matched, explain the route, or ask one clarifying question. If you switch it on,
                your goal and a compact summary are sent — how many lessons you know and a few titles —
                never your progress history or anything that names you. The same switch covers talking
                through a lesson, session planning and fresh practice. The route above works either way.
              </p>
              <button type="button" onClick={() => tutorConsent.set(true)} className={cn(button, "mt-3 bg-ink text-page hover:bg-ink/85")}>
                Switch on the tutor
              </button>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => void askTutor(goal)} disabled={busy} className={cn(button, "bg-ink text-page hover:bg-ink/85 disabled:opacity-50")}>
                {busy ? "Routing…" : refined || proposal?.clarify ? "Ask the tutor again" : "Refine this route with the tutor"}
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
