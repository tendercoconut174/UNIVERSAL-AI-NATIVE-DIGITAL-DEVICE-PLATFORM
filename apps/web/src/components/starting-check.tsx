"use client";

import { useState } from "react";
import { basis } from "@/lib/graph";
import { placement, type ProbeAnswer } from "@/lib/placement";
import { recordAttempt } from "@/lib/marks";
import { setGoal, setPlaced, setPlacementAnswers, usePlacementAnswers } from "@/lib/progress";
import { Probe } from "@/domains/part";
import { NextStep, useGuide } from "./guide";

const button = "inline-flex min-h-11 items-center rounded-md px-5 font-semibold";

/**
 * Placement: a few calculations, each claim confirmed inside its course
 * before anything below it is taken as known. Skippable, resumable,
 * and placement is not mastery — placed lessons carry no marks.
 */
export function StartingCheck() {
  const g = useGuide();
  const key = `${g.domain.id}:${g.goalId}`;
  const saved = usePlacementAnswers(key);
  const [on, setOn] = useState(false);
  const [said, setSaid] = useState<boolean | null>(null);
  const among = g.places.filter((p) => p.shows.includes("calculation") && g.goals.some((x) => x === p.slug || basis(g.places, x).includes(p.slug))).map((p) => p.slug);
  const state = placement(g.places, among, saved);
  const now = state.next;
  const over = on && !now;
  const move = (right: boolean) => {
    if (!now) return;
    const answers: ProbeAnswer[] = [...saved, { slug: now, right }];
    setPlacementAnswers(key, answers);
    recordAttempt(now, "calculation", { outcome: right ? 1 : 0, misses: right ? 0 : 1, firstTry: right, item: answers.length, genItem: `place:${now}` });
    setSaid(null);
    const next = placement(g.places, among, answers);
    if (!next.next) setPlaced(next.placed);
  };
  if (!on) return (
    <div>
      <label className="block max-w-md"><span className="mb-1.5 block text-sm text-soft">Where do you want to get to?</span>
        <select value={g.goalId} onChange={(e) => setGoal(g.domain.id, e.target.value)} className="min-h-11 w-full rounded-md border bg-sheet px-3 text-base">{g.paths.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}{!g.paths.some((p) => p.id === g.goalId) && <option value={g.goalId}>{g.goalName}</option>}</select>
      </label>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => setOn(true)} className={`${button} bg-ink text-page hover:bg-ink/85`}>{saved.length ? "Continue" : "Begin"}</button>
        {saved.length > 0 && <button type="button" onClick={() => { setPlaced(state.placed, false); setPlacementAnswers(key, []); }} className={`${button} border hover:bg-wash`}>Start again</button>}
      </div>
    </div>
  );
  if (over) return (
    <div>
      <p className="mb-6 text-lg">{state.placed.length ? `${state.placed.length} concepts taken as known.` : "Starting from the beginning."}</p>
      <NextStep heading="Your starting point" />
      <button type="button" onClick={() => { setPlaced(state.placed, false); setPlacementAnswers(key, []); setOn(false); }} className={`${button} mt-5 border hover:bg-wash`}>Do the check again</button>
    </div>
  );
  return (
    <div data-probe={now}>
      <p className="mb-4 text-sm text-soft">Question {state.asked + 1}. About {g.at(now!).title}.</p>
      <Probe key={`${now}-${state.asked}`} domain={g.at(now!).home} name={g.at(now!).name} set={state.asked % 3} onEnd={(misses) => setSaid(misses === 0)} />
      <div className="mt-5 flex flex-wrap gap-3">
        {said === null ? <button type="button" onClick={() => move(false)} className={`${button} border hover:bg-wash`}>I do not know this yet</button> : <button type="button" onClick={() => move(said)} className={`${button} bg-ink text-page hover:bg-ink/85`}>Next</button>}
        <button type="button" onClick={() => { setPlaced(state.placed); setOn(false); setSaid(null); }} className={`${button} border hover:bg-wash`}>Stop and keep progress</button>
      </div>
    </div>
  );
}
