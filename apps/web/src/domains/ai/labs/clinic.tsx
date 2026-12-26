"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { CASES, ILLNESSES, patient, startOf, type Case, type Control, type Finding, type Illness, type Picture, type Values } from "@/domains/ai/lib/clinic";
import { cn, fmt } from "@/lib/utils";
import { Bench, C, Choice, Dot, Field, LabButton, Odds, Plot, Points, Seg, Slider, Toggle, Trend, useParams, type Tone } from "./kit";

const HUE: Record<Tone, string> = { pos: C.pos, neg: C.neg, goal: C.goal, ink: C.soft };
const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.15, 1.15], y: [-1.15, 1.15] };

function Show({ p }: { p: Picture }) {
  return (
    <figure className="min-w-0 rounded-lg bg-bench-deep p-4">
      <figcaption className="mb-2.5 text-sm text-bench-soft">{p.title}</figcaption>
      {p.kind === "trend" && <Curves series={p.series.map((s) => ({ v: s.v, name: s.name, color: HUE[s.tone] }))} max={p.max} label={p.title} h={230} />}
      {p.kind === "bars" && <Odds items={p.items.map((q) => ({ name: q.name, p: q.v, note: q.note, color: HUE[q.tone] }))} max={p.max} />}
      {p.kind === "map" && <Plot {...BOX} w={460} h={360} axes={false} label={p.title}><Field f={p.f} n={48} opacity={0.65} /><Points pts={p.pts} r={4} /></Plot>}
      {p.kind === "calibration" && <Plot x={[0.45, 1.02]} y={[0.45, 1.02]} w={460} h={340} xLabel="how sure it was" yLabel="how often right" label={p.title}><Seg a={[0.5, 0.5]} b={[1, 1]} dash="5 5" color={C.goal} />{p.dots.map((d, i) => <g key={i}><Seg a={[d.said, d.said]} b={[d.said, d.was]} color={C.pos} /><Dot x={d.said} y={d.was} r={5 + Math.sqrt(d.n) / 6} color={C.neg} /></g>)}</Plot>}
    </figure>
  );
}
const Knob = ({ c, v, onChange }: { c: Control; v: number | boolean; onChange: (v: number | boolean) => void }) =>
  c.kind === "switch" ? <Toggle label={c.name} on={!!v} onChange={onChange} /> : <Slider label={c.name} min={c.min} max={c.max} step={c.step} value={Number(v)} show={c.show} onChange={onChange} />;

/** A trend with its key above it, so that the names never cover a curve. */
const Curves = ({ series, label, max, h, xName }: { series: { v: number[]; color: string; name: string }[]; label: string; max?: number; h: number; xName?: string }) => (
  <>
    <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">{series.map((q) => <li key={q.name} style={{ color: q.color }}>{q.name}</li>)}</ul>
    <Trend series={series.map(({ v, color }) => ({ v, color }))} label={label} max={max} h={h} xName={xName} />
  </>
);
const NAMES: Record<string, string> = { rlhf: "RLHF", lora: "LoRA", rag: "RAG" };

/** Break a model, look at the consequences and try the cures. Every change trains or computes everything again. */
export function Clinic() {
  const [p, set] = useParams<Record<string, string | number | boolean>>({ case: "fitting" });
  const chosen = p.case === "mystery" ? null : (CASES.find((c) => c.id === p.case) ?? CASES[0]);
  const choice = <Choice label="Which patient?" value={String(p.case)} options={[...CASES.map((c) => [c.id, c.name] as const), ["mystery", "Mystery patient"]]} onChange={(v) => set({ case: v })} />;
  return chosen ? <Ward key={chosen.id} c={chosen} p={p} set={set} choice={choice} /> : <Mystery choice={choice} />;
}

function Ward({ c, p, set, choice }: { c: Case; p: Record<string, string | number | boolean>; set: (q: Record<string, string | number | boolean>) => void; choice: React.ReactNode }) {
  const values: Values = Object.fromEntries(Object.entries(startOf(c)).map(([k, v]) => [k, (p[`${c.id}.${k}`] ?? v) as number | boolean]));
  // Training may take a moment on a phone. Sliders stay quick, and the pictures follow.
  const late = useDeferredValue(JSON.stringify(values));
  const found: Finding = useMemo(() => c.examine(JSON.parse(late) as Values), [c, late]);
  const busy = late !== JSON.stringify(values);
  const knobs = (role: Control["role"]) => c.controls.filter((q) => q.role === role).map((q) => <Knob key={q.id} c={q} v={values[q.id]} onChange={(v) => set({ [`${c.id}.${q.id}`]: v })} />);
  return (
    <Bench p={{ ...p, case: c.id }}
      stage={
        <div className="space-y-5">
          {choice}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-bench-line pt-5"><h2 className="text-2xl font-bold tracking-tight">{c.name}</h2><span role="status" className={cn("rounded-md px-3 py-1 text-sm font-bold text-bench", found.healthy ? "bg-goal" : "bg-pos")}>{found.healthy ? "Healthy" : "Sick"}</span></div>
          <p className="text-lg">{c.symptom}</p>
          <div className={cn("grid gap-4 transition-opacity lg:grid-cols-2", busy && "opacity-60")}>{found.pictures.map((q, i) => <Show key={i} p={q} />)}</div>
        </div>
      }
      readout={found.measures} say={found.say}
    >
      <div className="space-y-4 self-start"><p className="font-semibold text-pos">Break it</p>{knobs("fault")}</div>
      <div className="space-y-4 self-start"><p className="font-semibold text-goal">Try a cure</p>{knobs("cure")}</div>
      <p className="text-sm leading-relaxed sm:col-span-2"><b>How to find it.</b> {c.why} <span className="text-bench-soft">Lessons: {c.lessons.map((s, i) => <span key={s}>{i > 0 && ", "}<Link href={`/ai/learn/${s}`} className="underline underline-offset-4 hover:text-bench-ink">{NAMES[s] ?? s.replace(/-/g, " ")}</Link></span>)}.</span></p>
    </Bench>
  );
}

function Mystery({ choice }: { choice: React.ReactNode }) {
  const [n, setN] = useState(1);
  const [said, setSaid] = useState<Illness | null>(null);
  const [tally, setTally] = useState([0, 0]);
  const it = useMemo(() => patient(n), [n]);
  const guess = (g: Illness) => { if (said) return; setSaid(g); setTally(([a, b]) => [a + +(g === it.ill), b + 1]); };
  const signs: Record<Illness, string> = {
    over: "The training loss falls very low while the loss on new points climbs. That gap is the sign.",
    fast: "The loss jumps about or stays at a high value. Steps that are too large throw the weights past every good place.",
    slow: "Both curves are smooth and still falling gently at the end. It is on the right way and has hardly moved.",
    labels: "It is no better than a coin on new points, however long it trains. If a capable model with a sane learning rate learns nothing, check the labels first.",
    weak: "Both curves level off early at a middling loss, close together. Longer training does not help.",
    well: "Both curves fall quickly and stay low, close together.",
  };
  return (
    <Bench
      stage={
        <div className="space-y-5">
          {choice}
          <div className="border-t border-bench-line pt-5"><h2 className="text-2xl font-bold tracking-tight">Mystery patient {n}</h2><p className="mt-1 text-lg">A small network was just trained on your device, perhaps with one hidden fault. Read the curves and make your diagnosis.</p></div>
          <figure className="rounded-lg bg-bench-deep p-4"><Curves series={[{ v: it.seen, color: C.pos, name: "loss on training points" }, { v: it.fresh, color: C.neg, name: "loss on new points" }]} label="Loss of the mystery patient" h={260} max={Math.max(1, ...it.seen, ...it.fresh)} xName="90 passes over the data" /></figure>
          <div className="grid gap-2 sm:grid-cols-2">{(Object.keys(ILLNESSES) as Illness[]).map((k) => <button key={k} type="button" disabled={!!said} onClick={() => guess(k)} className={cn("min-h-11 rounded-md px-4 py-2 text-left font-semibold", !said ? "bg-bench-raise hover:bg-bench-line" : k === it.ill ? "bg-goal text-bench" : k === said ? "bg-pos text-bench" : "bg-bench-raise opacity-50")}>{ILLNESSES[k]}</button>)}</div>
          <div aria-live="polite" className="min-h-28 space-y-3">{said && <><p className="text-lg"><b className={said === it.ill ? "text-goal" : "text-pos"}>{said === it.ill ? "Right." : `Not quite. ${ILLNESSES[it.ill]}.`}</b> {signs[it.ill]}</p><LabButton primary onClick={() => { setN(n + 1); setSaid(null); }}>Next patient</LabButton></>}</div>
        </div>
      }
      readout={[{ label: "Right on training points", value: `${fmt(it.right[0] * 100, 0)}%`, tone: "pos" }, { label: "Right on new points", value: `${fmt(it.right[1] * 100, 0)}%`, tone: "neg" }, { label: "Your diagnoses", value: `${tally[0]} of ${tally[1]}`, tone: "goal" }]}
    />
  );
}
