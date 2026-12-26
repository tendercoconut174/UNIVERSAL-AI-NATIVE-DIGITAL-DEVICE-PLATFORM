"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, Upload } from "lucide-react";
import { parse, write } from "@/lib/backup";
import { useSolved } from "@/lib/challenge";
import { known, STATE, type State } from "@/lib/guide";
import { restore, snapshot } from "@/lib/progress";
import { dropRun, runs } from "@/lib/runs";
import { cn } from "@/lib/utils";
import { NextStep, useGuide } from "./guide";

const FILL: Record<State, string> = { mastered: "bg-good", learned: "bg-good/45", learning: "bg-brand/50", ready: "bg-ink/20", early: "bg-wash" };
const ORDER: State[] = ["mastered", "learned", "learning", "ready", "early"];

export function MyProgress({ places, challenges }: { places: Record<string, { title: string; href: string }>; challenges: number }) {
  const g = useGuide();
  const solved = useSolved();
  const kept = runs.use();
  const file = useRef<HTMLInputElement>(null);
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  const levels = [...new Set(g.places.map((l) => l.group))];
  const count = (k: State, of = g.places) => of.filter((l) => g.st.get(l.slug)!.state === k).length;
  const again = g.places.filter((l) => { const s = g.st.get(l.slug)!; return s.stuck || (s.state === "learned" && !s.assumed); }).sort((a, b) => g.st.get(a.slug)!.mastery - g.st.get(b.slug)!.mastery).slice(0, 4);
  const open = g.places.filter((p) => g.st.get(p.slug)!.state === "ready").slice(0, 6);
  const save = () => {
    const day = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(new Blob([write(snapshot(), day)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `nudge-progress-${day}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setSaid({ text: "Saved. Open the file here on another device to go on there." });
  };
  const load = async (f?: File) => {
    if (!f) return;
    try { restore(parse(await f.text())); setSaid({ text: "Loaded, and added to what was already here." }); } catch (e) { setSaid({ text: (e as Error).message, bad: true }); }
    if (file.current) file.current.value = "";
  };
  const histories = Object.entries(kept).filter(([s]) => places[s]);
  return (
    <div className="space-y-16">
      <NextStep />
      <section>
        <dl className="flex flex-wrap gap-x-12 gap-y-5">{([["Mastered", count("mastered")], ["Learned", count("learned")], ["Learning", count("learning")], ["Ready", count("ready")], ["Challenges solved", `${Object.keys(solved).length} of ${challenges}`]] as const).map(([k, v]) => <div key={k}><dt className="text-soft">{k}</dt><dd className="text-4xl font-bold tabular-nums">{v}</dd></div>)}</dl>
        <p className="mt-4 max-w-2xl text-soft">A concept counts as learned when you have shown at least half of what its lesson asks, in two different ways: questions, a calculation, a prediction, code or a challenge. From 85% it is mastered. Reading alone does not count.</p>
        <ul className="mt-8 space-y-4">
          {levels.map((l) => {
            const mine = g.places.filter((x) => x.group === l);
            return <li key={l} className="grid items-center gap-x-6 gap-y-1.5 sm:grid-cols-[14rem_1fr_5rem]"><span className="font-semibold">{l}</span><span className="flex h-4 overflow-hidden rounded bg-wash" role="img" aria-label={ORDER.map((k) => `${count(k, mine)} ${STATE[k].toLowerCase()}`).join(", ")}>{ORDER.map((k) => <span key={k} className={FILL[k]} style={{ width: `${(count(k, mine) / mine.length) * 100}%` }} />)}</span><span className="text-sm text-soft tabular-nums sm:text-right">{mine.filter((x) => known(g.st.get(x.slug))).length} of {mine.length}</span></li>;
          })}
        </ul>
      </section>
      <section className="grid gap-12 md:grid-cols-2">
        <div><h2 className="mb-3 text-2xl font-bold tracking-tight">Ready for you</h2><ul>{open.map((l) => <li key={l.slug} className="border-t"><Link href={l.href} className="group flex items-center justify-between py-3.5 font-semibold hover:text-brand">{l.title}<ArrowRight className="size-5 text-soft group-hover:text-brand" /></Link></li>)}</ul><p className="mt-3 text-soft"><Link href="/map" className="text-ink underline underline-offset-4 hover:text-brand">See them on the map</Link></p></div>
        <div><h2 className="mb-3 text-2xl font-bold tracking-tight">Worth another look</h2>{again.length ? <ul>{again.map((l) => <li key={l.slug} className="border-t"><Link href={`${l.href}#in-check`} className="group flex items-center justify-between py-3.5 font-semibold hover:text-brand">{l.title}<ArrowRight className="size-5 text-soft group-hover:text-brand" /></Link></li>)}</ul> : <p className="border-t pt-3.5 text-soft">Concepts that are shaky or not yet mastered appear here.</p>}</div>
      </section>
      <section>
        <h2 className="mb-3 text-2xl font-bold tracking-tight">Your experiments</h2>
        {histories.length === 0 && <p className="border-t pt-3.5 text-soft">Press “Keep this run” on any bench. Your runs are collected here, with their settings and results.</p>}
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">{histories.map(([slug, list]) => (
          <div key={slug} className="min-w-0 border-t pt-3.5">
            <h3 className="font-semibold"><Link href={places[slug].href} className="hover:text-brand hover:underline hover:underline-offset-4">{places[slug].title}</Link></h3>
            <ul className="mt-2 space-y-3">{list.map((r) => <li key={r.id} className="flex gap-4 text-sm"><span className="font-semibold tabular-nums">No. {r.id}</span><span className="min-w-0 flex-1"><span className="block">{r.results.map(([k, v]) => `${k}: ${v}`).join(" · ")}</span><span className="mt-0.5 block text-soft">{r.settings.map(([k, v]) => `${k} ${v}`).join(", ")}</span></span><button type="button" onClick={() => dropRun(slug, r.id)} aria-label={`Remove run ${r.id} of ${places[slug].title}`} className="self-start text-soft underline underline-offset-4 hover:text-bad">Remove</button></li>)}</ul>
          </div>
        ))}</div>
      </section>
      <section>
        <h2 className="mb-3 text-2xl font-bold tracking-tight">Take it with you</h2>
        <p className="max-w-2xl">There is no account. Your progress is stored in this browser and is gone if you clear its data. Save it to a file to keep it or to move it to another device.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={save} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85"><Download className="size-4" /> Save to a file</button>
          <button type="button" onClick={() => file.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-md border px-5 font-semibold hover:bg-wash"><Upload className="size-4" /> Load a file</button>
          <input ref={file} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label="Progress file" onChange={(e) => load(e.target.files?.[0])} />
        </div>
        <p role="status" className={cn("mt-3 min-h-6", said?.bad && "text-bad")}>{said?.text}</p>
      </section>
    </div>
  );
}
