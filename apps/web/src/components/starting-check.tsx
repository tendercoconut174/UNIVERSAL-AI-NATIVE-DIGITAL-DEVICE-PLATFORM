"use client";

import { useState } from "react";
import { basis } from "@/lib/graph";
import { nextProbe } from "@/lib/guide";
import { setGoal, setPlaced } from "@/lib/progress";
import { Probe } from "@/domains/part";
import { NextStep, useGuide } from "./guide";

const button = "inline-flex min-h-11 items-center rounded-md px-5 font-semibold";

/** Asks one calculation at a time and uses the map to settle many concepts with each answer. */
export function StartingCheck() {
  const g = useGuide();
  const [on, setOn] = useState(false);
  const [yes, setYes] = useState<string[]>([]);
  const [no, setNo] = useState<string[]>([]);
  const [said, setSaid] = useState<boolean | null>(null);
  const among = g.places.filter((p) => p.shows.includes("calculation") && g.goals.some((x) => x === p.slug || basis(g.places, x).includes(p.slug))).map((p) => p.slug);
  const now = nextProbe(g.places, among, yes, no);
  const asked = yes.length + no.length;
  const known = [...new Set(yes.flatMap((s) => [...basis(g.places, s), s]))];
  const way = [...new Set(g.goals.flatMap((x) => [...basis(g.places, x), x]))];
  const over = on && !now;
  const move = (right: boolean) => {
    const [y, n] = right ? [[...yes, now!], no] : [yes, [...no, now!]];
    setYes(y); setNo(n); setSaid(null);
    if (!nextProbe(g.places, among, y, n)) setPlaced([...new Set(y.flatMap((s) => [...basis(g.places, s), s]))]);
  };
  if (!on) return (
    <div>
      <label className="block max-w-md"><span className="mb-1.5 block text-sm text-soft">Where do you want to get to?</span>
        <select value={g.goalId} onChange={(e) => setGoal(g.domain.id, e.target.value)} className="min-h-11 w-full rounded-md border bg-sheet px-3 text-base">{g.paths.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}{!g.paths.some((p) => p.id === g.goalId) && <option value={g.goalId}>{g.goalName}</option>}</select>
      </label>
      <button type="button" onClick={() => setOn(true)} className={`${button} mt-5 bg-ink text-page hover:bg-ink/85`}>Begin</button>
    </div>
  );
  if (over) return (
    <div>
      <p className="mb-6 text-lg">{known.length ? `${known.length} of ${way.length} concepts on your way are now taken as known: ${known.map((s) => g.at(s).title).join(", ")}. If one of them turns out to be shaky later, you will be sent back to it.` : "You start at the beginning, and nothing will be taken for granted."}</p>
      <NextStep heading="Your starting point" />
      <button type="button" onClick={() => { setPlaced(known, false); setYes([]); setNo([]); setOn(false); }} className={`${button} mt-5 border hover:bg-wash`}>Do the check again</button>
    </div>
  );
  return (
    <div data-probe={now}>
      <p className="mb-4 text-sm text-soft">Question {asked + 1}. About {g.at(now!).title}.</p>
      <Probe key={now} domain={g.at(now!).home} name={g.at(now!).name} onEnd={(misses) => setSaid(misses === 0)} />
      <div className="mt-5 flex flex-wrap gap-3">
        {said === null ? <button type="button" onClick={() => move(false)} className={`${button} border hover:bg-wash`}>I do not know this yet</button> : <button type="button" onClick={() => move(said)} className={`${button} bg-ink text-page hover:bg-ink/85`}>Next</button>}
        <button type="button" onClick={() => { setPlaced(known); setOn(false); setYes([]); setNo([]); setSaid(null); }} className={`${button} border hover:bg-wash`}>Stop here — keep what I have shown</button>
      </div>
    </div>
  );
}
