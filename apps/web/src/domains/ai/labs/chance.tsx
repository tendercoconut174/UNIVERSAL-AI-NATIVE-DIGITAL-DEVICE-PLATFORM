"use client";

import { mean, normal, range, rng, std } from "@/domains/ai/lib/ml";
import { fmt } from "@/lib/utils";
import { Bar, Bench, C, Choice, Curve, Plot, Seg, Slider, Transport, Wide, useParams, useSim, useTicker } from "./kit";

export function Bayes() {
  const [p, set] = useParams({ base: 1, hit: 90, alarm: 9 });
  const sick = Math.round(p.base * 10);
  const found = Math.round((sick * p.hit) / 100);
  const fooled = Math.round(((1000 - sick) * p.alarm) / 100);
  const post = found / (found + fooled || 1);
  const kind = (i: number) => (i < found ? 0 : i < sick ? 1 : i < sick + fooled ? 2 : 3);
  const look = [{ fill: C.pos, ring: C.goal }, { fill: C.pos, ring: "none" }, { fill: C.neg, ring: C.goal }, { fill: C.line, ring: "none" }];
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 312" role="img" aria-label={`Of 1000 people, ${sick} are ill. The test flags ${found} of them and ${fooled} healthy people.`} className="w-full rounded-lg bg-bench-deep">
          {range(1000).map((i) => { const k = look[kind(i)]; return <circle key={i} cx={13 + (i % 50) * 10.9} cy={13 + Math.floor(i / 50) * 15} r={3.6} fill={k.fill} stroke={k.ring} strokeWidth={1.8} />; })}
        </svg>
      }
      readout={[{ label: "Ill", value: sick, tone: "pos" }, { label: "Ill and flagged", value: found, tone: "pos" }, { label: "Healthy but flagged", value: fooled, tone: "neg" }, { label: "If flagged, chance of being ill", value: `${fmt(post * 100, 0)}%`, tone: "goal" }]}
      say={<>Each dot is one of 1,000 people. <b className="text-pos">Orange</b> are ill, <b className="text-neg">blue</b> are healthy people the test flags by mistake. A lime ring means “the test says ill”. {post < 0.5 ? "Most rings are around healthy people, because there are so many more of them." : "Now most rings are around ill people."}</>}
    >
      <Slider label="How common the illness is" min={0.5} max={50} step={0.5} value={p.base} onChange={(base) => set({ base })} show={(v) => `${v}%`} />
      <Slider label="Ill people it catches" min={50} max={100} step={1} value={p.hit} onChange={(hit) => set({ hit })} show={(v) => `${v}%`} />
      <Slider label="Healthy people it flags" min={0} max={30} step={1} value={p.alarm} onChange={(alarm) => set({ alarm })} show={(v) => `${v}%`} />
    </Bench>
  );
}

const SOURCES: Record<string, { name: string; draw: (r: () => number) => number; mu: number; sd: number }> = {
  dice: { name: "A die", draw: (r) => 1 + Math.floor(r() * 6), mu: 3.5, sd: 1.708 },
  normal: { name: "Heights", draw: (r) => normal(r, 3.5, 0.9), mu: 3.5, sd: 0.9 },
  skewed: { name: "Waiting times", draw: (r) => Math.min(9, -1.5 * Math.log(1 - r())), mu: 1.496, sd: 1.485 },
  coin: { name: "Two extremes", draw: (r) => (r() < 0.5 ? 1 : 6), mu: 3.5, sd: 2.5 },
};
export function Distributions() {
  const [p, set] = useParams({ src: "dice" as string, n: 1, playing: false });
  const src = SOURCES[p.src];
  const [s, step, restart] = useSim(`${p.src}|${p.n}`, () => ({ r: rng(5), all: [] as number[] }));
  const add = (k: number) => step((o) => ({ r: o.r, all: [...o.all, ...range(k).map(() => mean(range(p.n).map(() => src.draw(o.r))))].slice(-6000) }));
  const full = s.all.length >= 6000;
  useTicker(p.playing && !full, () => add(25), 20);
  const w = 0.25;
  const bins = range(37).map((i) => i * w);
  const counts = bins.map(() => 0);
  s.all.forEach((v) => { const i = Math.round(v / w); if (counts[i] !== undefined) counts[i]++; });
  const dens = counts.map((c) => c / (s.all.length || 1) / w);
  const sd = src.sd / Math.sqrt(p.n);
  const bell = (x: number) => Math.exp(-((x - src.mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
  const top = Math.max(0.5, bell(src.mu), ...(s.all.length > 60 ? dens : [])) * 1.12;
  return (
    <Bench p={p} steps={s.all.length}
      stage={
        <Plot x={[-0.2, 9.2]} y={[0, top]} label="Histogram of what was drawn" xLabel={p.n > 1 ? `average of ${p.n} draws` : "value drawn"} yLabel="how often">
          {bins.map((b, i) => <Bar key={i} x={b} width={w} y={dens[i]} color={C.pos} />)}
          <Curve f={bell} color={C.neg} width={2} dash={p.n < 5 ? "5 5" : undefined} n={240} />
          {s.all.length > 0 && <Seg a={[mean(s.all), 0]} b={[mean(s.all), top]} color={C.goal} width={2} />}
        </Plot>
      }
      readout={[{ label: "Samples", value: s.all.length.toLocaleString("en") }, { label: "Mean", value: s.all.length ? fmt(mean(s.all)) : "–", tone: "goal" }, { label: "Spread (standard deviation)", value: s.all.length > 1 ? fmt(std(s.all)) : "–", tone: "pos" }, { label: "Predicted spread", value: fmt(sd), tone: "neg" }]}
      say={p.n === 1 ? "The bars are the shape of the source itself. The dashed blue bell has the same mean and spread, and usually fits badly." : p.n < 5 ? "Averages of a few draws already pile up in the middle." : "Whatever the source looks like, its averages follow the blue bell. Nobody told them to."}
    >
      <Wide><Transport play="Keep drawing" playing={p.playing && !full} onPlay={(playing) => set({ playing })} onStep={() => add(1)} onReset={() => { restart(); set({ playing: false }); }} disabled={full} /></Wide>
      <Slider label="Average this many draws" min={1} max={30} step={1} value={p.n} onChange={(n) => set({ n })} />
      <Choice label="Draw from" value={p.src} options={Object.entries(SOURCES).map(([k, v]) => [k, v.name] as const)} onChange={(x) => set({ src: x })} />
    </Bench>
  );
}
