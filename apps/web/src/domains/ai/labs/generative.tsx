"use client";

import { useMemo } from "react";
import { coderEpoch, decode, encode, flatten, forward, ganStep, makeCoder, makeNet, mean, normal, optInit, range, rng, sigmoid, std, type Coder, type Mat, type Vec } from "@/domains/ai/lib/ml";
import { fmt } from "@/lib/utils";
import { Bench, C, Choice, Curve, copyNet, Dot, Field, Handle, Note, Pixels, Plot, Slider, Toggle, Transport, Trend, Wide, useParams, useSim, useTicker } from "./kit";

const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.15, 1.15], y: [-1.15, 1.15] };

/* ------------------------------------------- pictures of a ball, 8 by 8 */
const S = 8;
const ball = (x: number, y: number): Vec => range(S * S).map((i) => Math.exp(-(((i % S) - x) ** 2 + (Math.floor(i / S) - y) ** 2) / 1.6));
const balls = (n: number, seed: number) => { const r = rng(seed); return range(n).map(() => { const [x, y] = [1 + 5 * r(), 1 + 5 * r()]; return { x, y, v: ball(x, y) }; }); };
const SEEN = balls(160, 1).map((b) => b.v);
const FRESH = balls(80, 2);
const square = (v: Vec): Mat => range(S).map((i) => v.slice(i * S, i * S + S));
const miss = (a: Vec, b: Vec) => mean(a.map((v, i) => (v - b[i]) ** 2));
const EMPTY = mean(FRESH.map((b) => miss(SEEN[0].map((_, i) => mean(SEEN.map((x) => x[i]))), b.v)));
const copy = (c: Coder): Coder => ({ ...c, enc: copyNet(c.enc), dec: copyNet(c.dec) });

export function Autoencoder() {
  const [p, set] = useParams({ k: 2, noise: 0, zx: 0, zy: 0, playing: false });
  const [s, step, restart] = useSim(`${p.k}|${p.noise}`, () => ({ t: 0, r: rng(4), c: makeCoder(S * S, 20, p.k, false, 3), log: [] as number[] }));
  const go = () => step((o) => { const c = copy(o.c); const e = coderEpoch(c, SEEN, { lr: 0.01, noise: p.noise }, o.r); return { ...o, c, t: o.t + 1, log: [...o.log, e.miss] }; });
  const done = s.t >= 80;
  useTicker(p.playing && !done, go, 15);
  const luck = useMemo(() => { const r = rng(20); return FRESH.map((b) => b.v.map((v) => v + normal(r, 0, p.noise))); }, [p.noise]);
  const codes = luck.map((x) => encode(s.c, x));
  const error = mean(FRESH.map((b, i) => miss(decode(s.c, codes[i]), b.v)));
  const lim = Math.max(1, ...codes.flat().map(Math.abs)) * 1.1;
  const [zx, zy] = [p.zx * lim, p.zy * lim];
  return (
    <Bench p={p} steps={s.t}
      stage={
        <>
          <div className="grid grid-cols-6 gap-2 text-xs text-bench-soft">
            {range(6).map((i) => <Pixels key={i} m={square(luck[i])} label={`New picture ${i + 1}`} />)}
            {range(6).map((i) => <Pixels key={i} m={square(decode(s.c, codes[i]))} label={`Rebuilt picture ${i + 1}`} />)}
            <p className="col-span-6">Top: new pictures, 64 numbers each. Below: rebuilt from only {p.k} {p.k === 1 ? "number" : "numbers"} each.</p>
          </div>
          {p.k === 2 && (
            <div className="grid grid-cols-[1.6fr_1fr] items-center gap-4">
              <Plot x={[-lim, lim]} y={[-lim, lim]} w={340} h={260} axes={false} label="Every picture as a point: its two code numbers">
                {codes.map((z, i) => <Dot key={i} x={z[0]} y={z[1]} r={5} color={`hsl(${(FRESH[i].x - 1) * 60} 85% ${38 + FRESH[i].y * 7}%)`} />)}
                <Handle x={zx} y={zy} color={C.ink} label="A code of your own" onMove={(q) => set({ zx: q.x / lim, zy: q.y / lim })} />
              </Plot>
              <figure><Pixels m={square(decode(s.c, [zx, zy]))} label="What the decoder makes of your code" /><figcaption className="mt-1 text-xs text-bench-soft">Drag the white point. This is what its two numbers decode to.</figcaption></figure>
            </div>
          )}
          <Trend h={100} series={[{ v: s.log, color: C.goal, name: "error on training pictures" }]} max={0.08} label="Rebuilding error while training" xName={`${s.t} rounds`} />
        </>
      }
      readout={[{ label: "Error on new pictures", value: error.toFixed(4), tone: "goal" }, { label: "Error of always giving the average picture", value: EMPTY.toFixed(4) }, { label: "Squeezed", value: `64 → ${p.k}`, tone: "pos" }]}
      say={s.t === 0 ? "Nothing has been learned yet: the network turns every picture into grey mush. Nobody will tell it what the pictures show. It only has to give back what it got." : p.k === 1 ? "One number cannot say where a ball is on a square. It has to lay a winding thread through all places and is never exact." : p.k === 2 ? "Two numbers suffice, because the pictures differ in two ways: left or right, up or down. The colours show that neighbours in the code are neighbours in the picture." : "There is little more to say about a ball on a square than where it is. Extra numbers mostly make the code easier to learn."}
    >
      <Wide><Transport play="Train" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Slider label="Numbers in the code" min={1} max={6} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Slider label="Spoil the input with noise" min={0} max={0.5} step={0.05} value={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}

export function Vae() {
  const [p, set] = useParams({ beta: 0.5, zx: 0.3, zy: 0.2, playing: false });
  const [s, step, restart] = useSim(String(p.beta), () => ({ t: 0, r: rng(4), c: makeCoder(S * S, 20, 2, true, 3), log: [] as number[], pull: 0 }));
  const go = () => step((o) => { const c = copy(o.c); const e = coderEpoch(c, SEEN, { lr: 0.01, beta: p.beta }, o.r); return { ...o, c, t: o.t + 1, log: [...o.log, e.miss], pull: e.pull }; });
  const done = s.t >= 80;
  useTicker(p.playing && !done, go, 15);
  const codes = FRESH.map((b) => { const o = forward(s.c.enc, b.v).a[2]; return { z: o.slice(0, 2), sd: o.slice(2).map((v) => Math.exp(Math.max(-12, Math.min(6, v)) / 2)) }; });
  const error = mean(FRESH.map((b, i) => miss(decode(s.c, codes[i].z), b.v)));
  // Draw codes from the bell curve and ask how close each result is to some real picture of a ball.
  const made = useMemo(() => { const r = rng(9); return range(60).map(() => [normal(r), normal(r)]); }, []);
  const pictures = made.map((z) => decode(s.c, z));
  const good = mean(pictures.map((v) => { let best = 9; for (let a = 1; a <= 6; a += 0.5) for (let b = 1; b <= 6; b += 0.5) best = Math.min(best, miss(v, ball(a, b))); return +(best < 0.01); }));
  const ring = range(41).map((i) => [2 * Math.cos((i / 40) * 2 * Math.PI), 2 * Math.sin((i / 40) * 2 * Math.PI)] as [number, number]);
  const lim = 3.2;
  return (
    <Bench p={p} steps={s.t}
      stage={
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <figure>
              <Plot x={[-lim, lim]} y={[-lim, lim]} w={340} h={320} axes={false} label="Codes of new pictures as small clouds">
                <Curve pts={ring} color={C.soft} dash="4 5" />
                {codes.map((q, i) => <g key={i}><Dot x={q.z[0]} y={q.z[1]} r={Math.min(60, 4 + q.sd[0] * 34)} color={`hsl(${(FRESH[i].x - 1) * 60} 85% 60%)`} opacity={0.14} /><Dot x={q.z[0]} y={q.z[1]} r={3.5} color={`hsl(${(FRESH[i].x - 1) * 60} 85% ${38 + FRESH[i].y * 7}%)`} /></g>)}
                <Handle x={p.zx} y={p.zy} color={C.ink} label="A code of your own" onMove={(q) => set({ zx: +q.x.toFixed(2), zy: +q.y.toFixed(2) })} />
              </Plot>
              <figcaption className="mt-1 text-xs text-bench-soft">Each picture becomes a small cloud. Dashed: where codes drawn at random will mostly fall.</figcaption>
            </figure>
            <div className="space-y-3">
              <div className="grid grid-cols-[5.5rem_1fr] items-center gap-3"><Pixels m={square(decode(s.c, [p.zx, p.zy]))} label="Decoded from your point" /><p className="text-xs text-bench-soft">Decoded from the white point. Drag it slowly and the ball should glide.</p></div>
              <div><p className="mb-1.5 text-xs text-bench-soft">Invented: 12 codes drawn at random, then decoded</p><div className="grid grid-cols-6 gap-1.5">{pictures.slice(0, 12).map((v, i) => <Pixels key={i} m={square(v)} label={`Invented picture ${i + 1}`} />)}</div></div>
            </div>
          </div>
          <Trend h={90} series={[{ v: s.log, color: C.goal, name: "rebuilding error" }]} max={0.08} label="Rebuilding error while training" xName={`${s.t} rounds`} />
        </>
      }
      readout={[{ label: "Error on new pictures", value: error.toFixed(4), tone: "goal" }, { label: "Invented pictures that show a ball", value: pct(good), tone: "pos" }, { label: "Pull towards the bell curve", value: fmt(s.pull), tone: "neg" }]}
      say={s.t === 0 ? "Untrained. The encoder answers with a cloud instead of a point: a middle and a width for each code number." : p.beta === 0 ? "Without the pull, codes spread far apart and the clouds shrink to points. Rebuilding is best, but a random code lands in a gap, and gaps decode to nonsense." : p.beta > 3 ? "The pull has won. Every picture gets the same cloud, so the code says nothing and the decoder can only give the average." : "The clouds overlap and fill the dashed circle, so nearly every random code means something. That is what makes it a generator."}
    >
      <Wide><Transport play="Train" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Wide><Slider label="Strength of the pull towards the bell curve (β)" min={0} max={5} step={0.1} value={p.beta} onChange={(beta) => set({ beta })} /></Wide>
    </Bench>
  );
}

/* --------------------------------------------------------------------- GAN */
const home = (i: number, k: number) => [0.75 * Math.cos((i / k) * 2 * Math.PI), 0.75 * Math.sin((i / k) * 2 * Math.PI)];
const NOISE = 4;
export function Gan() {
  const [p, set] = useParams({ k: 5, lrG: 0.003, lrD: 0.003, critic: 1, map: true, playing: false });
  const real = useMemo(() => { const r = rng(1); return range(200).map((i) => home(i % p.k, p.k).map((v) => v + normal(r, 0, 0.06))); }, [p.k]);
  const [s, step, restart] = useSim(`${p.k}|${p.lrG}|${p.lrD}|${p.critic}`, () => {
    const g = makeNet([NOISE, 16, 16, 2], "tanh", 1);
    const d = makeNet([2, 16, 16, 1], "tanh", 2);
    return { t: 0, r: rng(3), g, d, sg: optInit(flatten(g).length), sd: optInit(flatten(d).length), log: [] as number[] };
  });
  const draws = useMemo(() => { const r = rng(8); return range(200).map(() => range(NOISE).map(() => normal(r))); }, []);
  const make = (g: typeof s.g) => draws.map((z) => forward(g, z).a[3]);
  const isReal = (d: typeof s.d, x: Vec) => sigmoid(forward(d, x).a[3][0]);
  const caught = (g: typeof s.g, d: typeof s.d) => (mean(real.map((x) => +(isReal(d, x) > 0.5))) + mean(make(g).map((x) => +(isReal(d, x) <= 0.5)))) / 2;
  const go = (n: number) => step((o) => {
    const [g, d] = [copyNet(o.g), copyNet(o.d)];
    for (let i = 0; i < n; i++) ganStep(g, d, o.sg, o.sd, real, { lrG: p.lrG, lrD: p.lrD, critic: p.critic, batch: 24 }, o.r);
    return { ...o, g, d, t: o.t + n, log: [...o.log, caught(g, d)] };
  });
  const done = s.t >= 2000;
  useTicker(p.playing && !done, () => go(10), 20);
  const fake = make(s.g);
  const per = range(p.k).map((i) => { const c = home(i, p.k); return fake.filter((f) => Math.hypot(f[0] - c[0], f[1] - c[1]) < 0.2).length; });
  const found = per.filter((n) => n >= 8).length;
  return (
    <Bench p={p} steps={s.t}
      stage={
        <>
          <Plot {...BOX} axes={false} h={390} label="Real points, invented points and the critic's opinion">
            {p.map && <Field f={(x, y) => 2 * isReal(s.d, [x, y]) - 1} n={40} opacity={0.4} />}
            {real.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={3.2} color={C.ink} opacity={0.55} />)}
            {fake.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={4} color={C.goal} />)}
            {per.map((n, i) => { const c = home(i, p.k); return <Note key={i} x={c[0] * 1.32} y={c[1] * 1.32} anchor="middle" color={n >= 8 ? C.goal : C.soft}>{String(n)}</Note>; })}
          </Plot>
          <p className="text-xs text-bench-soft">White: real points. Green: 200 points invented by the generator. Numbers: how many landed on each crowd. Ground: orange where the critic says “real”.</p>
          <Trend h={100} min={0.4} max={1} series={[{ v: s.log, color: C.neg, name: "critic is right" }]} label="How often the critic is right" xName={`${s.t} steps`} />
        </>
      }
      readout={[{ label: "Crowds the generator covers", value: `${found} of ${p.k}`, tone: "goal" }, { label: "Critic is right", value: pct(caught(s.g, s.d)), tone: "neg" }, { label: "Typical spread of the invented points", value: fmt(mean([0, 1].map((k) => std(fake.map((f) => f[k])))) ) }]}
      say={s.t === 0 ? "The generator turns random numbers into points. It never sees a real one. All it hears is whether the critic was fooled." : found <= p.k / 2 && s.t > 500 ? "The generator has settled on a few crowds, or keeps jumping between them. That fools the critic for the moment, and nothing in its goal tells it that others are missing. This is mode collapse." : caught(s.g, s.d) < 0.62 ? "The critic is close to guessing. That is the end both sides are heading for." : "The critic finds a difference, the generator removes it, the critic finds the next one."}
    >
      <Wide><Transport play="Let them compete" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={() => go(10)} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Slider label="Learning rate of the generator" min={0.0005} max={0.02} step={0.0005} value={p.lrG} show={(v) => v.toFixed(4)} onChange={(lrG) => set({ lrG })} />
      <Slider label="Learning rate of the critic" min={0.0005} max={0.02} step={0.0005} value={p.lrD} show={(v) => v.toFixed(4)} onChange={(lrD) => set({ lrD })} />
      <Slider label="Critic lessons per generator lesson" min={1} max={4} step={1} value={p.critic} onChange={(critic) => set({ critic })} />
      <Choice label="Crowds in the real data" value={String(p.k)} options={[["2", "2"], ["3", "3"], ["5", "5"], ["7", "7"]]} onChange={(k) => set({ k: +k })} />
      <Toggle label="Show the critic's opinion" on={p.map} onChange={(map) => set({ map })} />
    </Bench>
  );
}
