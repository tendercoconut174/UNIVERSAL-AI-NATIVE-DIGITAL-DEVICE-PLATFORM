"use client";

import { useMemo } from "react";
import { crossEntropy, dataset, deepForward, deepStep, dot, entropy, flatten, makeDeep, mean, normal, optInit, pca, pick, range, rng, sigmoid, softmax, store, sum, type Deep, type Mat, type Vec } from "@/domains/ai/lib/ml";
import { fmt } from "@/lib/utils";
import { blank, stroke } from "./pictures";
import { Bench, C, Choice, Curve, Dot, Field, Handle, LabButton, Note, Pixels, Plot, Points, Seg, Slider, Toggle, Transport, Trend, Wide, useParams, useSim, useTicker } from "./kit";

const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.15, 1.15], y: [-1.15, 1.15] };

/* ------------------------------------------------------ information theory */
const SKY = ["Sun", "Cloud", "Rain", "Snow"];
export function Information() {
  const [p, set] = useParams({ p0: 8, p1: 4, p2: 3, p3: 1, q0: 4, q1: 4, q2: 4, q3: 4 });
  const share = (v: Vec) => v.map((x) => x / (sum(v) || 1));
  const [real, belief] = [share([p.p0, p.p1, p.p2, p.p3]), share([p.q0, p.q1, p.q2, p.q3])];
  const H = entropy(real);
  const cross = sum(real.map((v, i) => (v ? -v * Math.log2(belief[i]) : 0)));
  const measured = useMemo(() => {
    const r = rng(3);
    const [a, b] = [[p.p0, p.p1, p.p2, p.p3], [p.q0, p.q1, p.q2, p.q3]];
    const all = sum(b) || 1;
    return mean(range(1000).map(() => -Math.log2(b[pick(a, r)] / all)));
  }, [p.p0, p.p1, p.p2, p.p3, p.q0, p.q1, p.q2, p.q3]);
  const bits = (v: number) => `${fmt(v)} bits`;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3 rounded-lg bg-bench-deep p-4">
          {SKY.map((name, i) => (
            <div key={name} className="grid grid-cols-[3.2rem_1fr] items-center gap-3 text-sm">
              <b>{name}</b>
              <div className="space-y-1">
                {[[real[i], C.pos], [belief[i], C.neg]].map(([v, c], k) => <div key={k} className="grid grid-cols-[1fr_2.6rem] items-center gap-2"><span className="h-3.5 rounded-sm bg-bench-raise"><span className="block h-full rounded-sm" style={{ width: pct(v as number), background: c as string }} /></span><span className="text-right tabular-nums">{pct(v as number)}</span></div>)}
                <p className="text-xs text-bench-soft">Surprise when it happens: <b className="text-bench-ink">{belief[i] ? `${fmt(-Math.log2(belief[i]), 1)} bits` : "endless"}</b></p>
              </div>
            </div>
          ))}
          <p className="text-xs text-bench-soft"><b className="text-pos">Orange</b>: how often it really happens. <b className="text-neg">Blue</b>: what the forecaster believes.</p>
        </div>
      }
      readout={[{ label: "Entropy, cannot be avoided", value: bits(H), tone: "pos" }, { label: "Cross-entropy, with this belief", value: !Number.isFinite(cross) ? "endless" : bits(cross), tone: "neg" }, { label: "Extra cost of the wrong belief (KL)", value: !Number.isFinite(cross) ? "endless" : bits(cross - H), tone: "goal" }, { label: "Measured over 1,000 days", value: !Number.isFinite(measured) ? "endless" : bits(measured) }]}
      say={!Number.isFinite(cross) ? "The forecaster called something impossible, and it happened. The surprise has no limit. Never predict exactly zero." : cross - H < 0.01 ? "The belief matches the weather. The remaining surprise is the entropy: the weather's own uncertainty, which no forecaster can remove." : "The forecaster is surprised more than necessary. The green number is the price of being wrong, and training a classifier means pushing it to zero."}
    >
      {SKY.map((n, i) => <Slider key={n} label={`Reality: ${n.toLowerCase()}`} min={0} max={16} step={1} value={p[`p${i}` as "p0"]} show={() => pct(real[i])} onChange={(v) => set({ [`p${i}`]: v })} />)}
      {SKY.map((n, i) => <Slider key={n} label={`Belief: ${n.toLowerCase()}`} min={0} max={16} step={1} value={p[`q${i}` as "q0"]} show={() => pct(belief[i])} onChange={(v) => set({ [`q${i}`]: v })} />)}
      <Wide><LabButton onClick={() => set({ q0: p.p0, q1: p.p1, q2: p.p2, q3: p.p3 })}>Believe exactly what is true</LabButton></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------- numerical computation */
const TRUE_SLOPE = Math.cos(1);
/** The slope of sin at 1 from two points, with every number stored in the given format. */
const twoPoint = (log: number, bits: number) => {
  const s = (v: number) => store(v, bits);
  const h = s(10 ** log);
  const gap = s(s(1 + h) - 1);
  return gap === 0 ? 0 : s(s(s(Math.sin(s(1 + h))) - s(Math.sin(1))) / h);
};
export function Precision() {
  const [p, set] = useParams({ mode: "slope" as string, bits: 32, log: -3, scale: 20, shift: false });
  const err = (log: number, bits: number) => Math.log10(Math.max(1e-17, Math.abs(twoPoint(log, bits) - TRUE_SLOPE)));
  const lines = useMemo(() => [16, 32, 64].map((b) => ({ b, pts: range(161).map((i) => { const x = -16 + i / 10; return [x, Math.log10(Math.max(1e-17, Math.abs(twoPoint(x, b) - TRUE_SLOPE)))] as [number, number]; }) })), []);
  const s = (v: number) => store(v, p.bits);
  const z = [5, 4.5, 3].map((v) => s(v * p.scale));
  const top = p.shift ? Math.max(...z) : 0;
  const e = z.map((v) => s(Math.exp(s(v - top))));
  const total = e.reduce((a, b) => s(a + b), 0);
  const out = e.map((v) => s(v / total));
  const right = softmax([5, 4.5, 3], 1 / p.scale);
  const names: Record<number, string> = { 16: "16 bits", 32: "32 bits", 64: "64 bits" };
  const slope = p.mode === "slope";
  return (
    <Bench p={p}
      stage={slope ? (
        <Plot x={[-16, 0]} y={[-12, 0.5]} h={330} xLabel="step h, in powers of ten" yLabel="error of the slope, in powers of ten" label="Error of a measured slope against the size of the step, for three number formats">
          {lines.map((l) => <Curve key={l.b} pts={l.pts} color={l.b === p.bits ? C.goal : C.soft} width={l.b === p.bits ? 3 : 1.2} />)}
          <Seg a={[p.log, -12]} b={[p.log, 0.5]} color={C.pos} dash="4 4" /><Dot x={p.log} y={err(p.log, p.bits)} color={C.pos} r={7} />
        </Plot>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-bench-deep p-4">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="text-bench-soft"><tr>{["Score", p.shift ? "Score − largest" : "Score", "e to that power", "Share", "Correct share"].map((h, i) => <th key={i} className="py-1.5 pr-3 font-normal">{h}</th>)}</tr></thead>
            <tbody>{z.map((v, i) => <tr key={i} className="border-t border-bench-line"><td className="py-2 pr-3">{fmt(v, 1)}</td><td className="pr-3">{fmt(v - top, 1)}</td><td className={Number.isFinite(e[i]) ? "pr-3" : "pr-3 font-bold text-pos"}>{Number.isFinite(e[i]) ? (e[i] === 0 ? "0" : e[i].toExponential(1)) : "overflow"}</td><td className={Number.isNaN(out[i]) ? "pr-3 font-bold text-pos" : "pr-3 font-bold text-goal"}>{Number.isNaN(out[i]) ? "NaN" : pct(out[i])}</td><td>{pct(right[i])}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      readout={slope ? [{ label: "Measured slope", value: twoPoint(p.log, p.bits).toFixed(6), tone: "goal" }, { label: "True slope", value: TRUE_SLOPE.toFixed(6) }, { label: "Error", value: Math.abs(twoPoint(p.log, p.bits) - TRUE_SLOPE).toExponential(1), tone: "pos" }] : [{ label: "Largest share", value: Number.isNaN(out[0]) ? "NaN" : pct(out[0]), tone: "goal" }, { label: "Largest number this format holds", value: { 16: "65,504", 32: "3.4e+38", 64: "1.8e+308" }[p.bits]! }]}
      say={slope ? (twoPoint(p.log, p.bits) === 0 ? "The step is so small that 1 + h is stored as exactly 1. Nothing seems to change, and the measured slope is zero." : "Too large a step misses the bend of the curve. Too small a step drowns in rounding. The best step lies in the valley, and more bits push it down.") : Number.isNaN(out[0]) ? "Overflow divided by overflow is “not a number”. One NaN spreads to every weight it touches, and the training run is lost." : p.shift ? "Subtracting the largest score first changes nothing on paper, but no number can overflow any more. Every library does this." : "It works while the scores are small. Raise the scale and see which format gives up first."}
    >
      <Wide><Choice label="Where it goes wrong" value={p.mode} options={[["slope", "Measuring a slope"], ["softmax", "Softmax of large scores"]]} onChange={(mode) => set({ mode })} /></Wide>
      <Choice label="Numbers are stored in" value={String(p.bits)} options={[16, 32, 64].map((b) => [String(b), names[b]] as const)} onChange={(b) => set({ bits: +b })} />
      {slope ? <Slider label="Step h" min={-16} max={0} step={0.1} value={p.log} show={(v) => (10 ** v).toExponential(1)} onChange={(log) => set({ log })} /> : <><Slider label="Scale of the scores" min={1} max={200} step={1} value={p.scale} onChange={(scale) => set({ scale })} /><Toggle label="Subtract the largest score first" on={p.shift} onChange={(shift) => set({ shift })} /></>}
    </Bench>
  );
}

/* ------------------------------------------------ dimensionality reduction */
const cloud = (thin: number) => { const r = rng(9); return range(90).map(() => { const a = normal(r, 0, 0.5); const b = normal(r, 0, 0.5 * thin); return [a * 0.82 - b * 0.57, a * 0.57 + b * 0.82]; }); };
const SHAPES: [number, number][][][] = [[[[6, 6], [21, 6], [12, 22]]], [range(25).map((i) => [14 + 8 * Math.cos((i * Math.PI) / 12), 14 + 8 * Math.sin((i * Math.PI) / 12)] as [number, number])], [[[7, 7], [21, 21]], [[21, 7], [7, 21]]]];
const drawing = (kind: number, r: () => number): Mat => { const [dx, dy, s] = [normal(r, 0, 1.2), normal(r, 0, 1.2), 0.85 + 0.3 * r()]; return SHAPES[kind].reduce((m, l) => stroke(m, l.map(([x, y]) => [14 + (x - 14) * s + dx, 14 + (y - 14) * s + dy])), blank()); };
export function Components() {
  const [p, set] = useParams({ angle: 100, thin: 0.25, k: 5, pic: 0 });
  const pts = useMemo(() => cloud(p.thin), [p.thin]);
  const best = useMemo(() => pca(pts, 2), [pts]);
  const dir = [Math.cos((p.angle * Math.PI) / 180), Math.sin((p.angle * Math.PI) / 180)];
  const at = pts.map((q) => dot(q.map((v, i) => v - best.mid[i]), dir));
  const kept = mean(at.map((v) => v * v)) / best.total;
  const pictures = useMemo(() => {
    const r = rng(12);
    const X = range(90).map((i) => drawing(i % 3, r).flat());
    const fresh = range(3).map((i) => drawing(i, r).flat());
    return { fit: pca(X, 40), fresh };
  }, []);
  const { fit } = pictures;
  const x = pictures.fresh[p.pic];
  const mix = fit.axes.slice(0, p.k).map((a) => dot(a, x.map((v, i) => v - fit.mid[i])));
  const back = x.map((_, i) => fit.mid[i] + sum(mix.map((m, j) => m * fit.axes[j][i])));
  const square = (v: Vec) => range(28).map((i) => v.slice(i * 28, i * 28 + 28));
  const goal = ((Math.atan2(best.axes[0][1], best.axes[0][0]) * 180) / Math.PI + 180) % 180;
  return (
    <Bench p={p}
      stage={
        <>
          <Plot {...BOX} axes={false} h={310} label="A cloud of points and the line they are flattened onto">
            {pts.map((q, i) => <Seg key={i} a={[q[0], q[1]]} b={[best.mid[0] + at[i] * dir[0], best.mid[1] + at[i] * dir[1]]} color={C.pos} width={1} opacity={0.6} />)}
            <Seg a={[best.mid[0] - 2 * dir[0], best.mid[1] - 2 * dir[1]]} b={[best.mid[0] + 2 * dir[0], best.mid[1] + 2 * dir[1]]} color={C.goal} width={3} />
            {pts.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={3.5} color={C.ink} />)}
            {pts.map((_, i) => <Dot key={i} x={best.mid[0] + at[i] * dir[0]} y={best.mid[1] + at[i] * dir[1]} r={3} color={C.goal} />)}
            <Handle x={best.mid[0] + 0.9 * dir[0]} y={best.mid[1] + 0.9 * dir[1]} label="Turn the line" onMove={(q) => set({ angle: Math.round(((Math.atan2(q.y - best.mid[1], q.x - best.mid[0]) * 180) / Math.PI + 360) % 180) })} />
          </Plot>
          <div className="grid grid-cols-3 gap-3 text-xs text-bench-soft">
            <figure><Pixels m={square(x)} label="A new drawing, 784 numbers" /><figcaption className="mt-1">New drawing, 784 numbers</figcaption></figure>
            <figure><Pixels m={square(back.map((v) => Math.min(1, Math.max(0, v))))} label="Rebuilt from a few numbers" /><figcaption className="mt-1">Rebuilt from {p.k} {p.k === 1 ? "number" : "numbers"}</figcaption></figure>
            <figure><Pixels m={square(fit.axes[Math.max(0, p.k - 1)])} signed label="The last direction in use" /><figcaption className="mt-1">Direction no. {Math.max(1, p.k)}</figcaption></figure>
          </div>
        </>
      }
      readout={[{ label: "Spread kept by your line", value: pct(kept), tone: "goal" }, { label: "Best possible line", value: pct(best.spread[0] / best.total) }, { label: `Spread of the drawings kept by ${p.k}`, value: pct(sum(fit.spread.slice(0, p.k)) / fit.total), tone: "neg" }]}
      say={kept > best.spread[0] / best.total - 0.01 ? "You found the first principal component: the direction along which the points differ most, and the shortest orange lines." : "Every point slides along an orange line onto the green one. Long orange lines mean lost information. Turn the green line until they are as short as possible."}
    >
      <Slider label="Direction of the line" min={0} max={179} step={1} value={p.angle} show={(v) => `${v}°`} onChange={(angle) => set({ angle })} />
      <Slider label="How round the cloud is" min={0} max={1} step={0.05} value={p.thin} onChange={(thin) => set({ thin })} />
      <Slider label="Numbers kept per drawing" min={0} max={40} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Choice label="New drawing" value={String(p.pic)} options={[["0", "Seven"], ["1", "Ring"], ["2", "Cross"]]} onChange={(v) => set({ pic: +v })} />
      <Wide><LabButton onClick={() => set({ angle: Math.round(goal) % 180 })}>Find the best line</LabButton></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------- residual connections */
const PTS = dataset("moons", 60, 0.08, 3);
const DATA = PTS.map((q) => ({ x: [q.x, q.y], y: q.c }));
const WIDE = 8;
export function Residual() {
  const [p, set] = useParams({ depth: 16, lr: 0.05, playing: false });
  const [s, step, restart] = useSim(`${p.depth}|${p.lr}`, () => {
    const pair = [false, true].map((skip) => { const m = makeDeep(p.depth, WIDE, skip, 2); const o = optInit(flatten(m.net).length); return { m, o, loss: [] as number[], strength: deepStep(m, o, DATA, 0).strength }; });
    return { t: 0, pair };
  });
  const go = (n: number) => step((q) => {
    const pair = q.pair.map((k) => {
      const m: Deep = { skip: k.m.skip, net: { ...k.m.net, W: k.m.net.W.map((w) => w.map((r) => [...r])), B: k.m.net.B.map((b) => [...b]) } };
      const loss = [...k.loss];
      let strength = k.strength;
      for (let i = 0; i < n; i++) { const o = deepStep(m, k.o, DATA, p.lr); loss.push(o.loss); strength = o.strength; }
      return { m, o: k.o, loss, strength };
    });
    return { t: q.t + n, pair };
  });
  const done = s.t >= 300;
  useTicker(p.playing && !done, () => go(2), 20);
  const now = s.pair.map((k) => mean(DATA.map((q) => crossEntropy(sigmoid(deepForward(k.m, q.x).a.at(-1)![0]), q.y))));
  const names = ["Plain", "With shortcuts"];
  const log = (v: number) => Math.log10(v + 1e-9);
  return (
    <Bench p={p} steps={s.t}
      stage={
        <>
          <Plot x={[1, p.depth]} y={[-5, 1.5]} h={210} xLabel="layer" yLabel="gradient, powers of ten" label="Strength of the gradient in every layer">
            {s.pair.map((k, i) => <Curve key={i} pts={k.strength.slice(1, -1).map((v, l) => [l + 1, log(v)])} color={i ? C.goal : C.pos} width={3} />)}
            <Note x={1} y={-4.7} dx={8} size={12} color={C.soft}>first layer</Note><Note x={p.depth} y={-4.7} dx={-8} anchor="end" size={12} color={C.soft}>last layer</Note>
          </Plot>
          <div className="grid grid-cols-2 gap-3">{s.pair.map((k, i) => <figure key={i}><Plot {...BOX} axes={false} w={300} h={230} label={`${names[i]}: what the network decides`}><Field f={(x, y) => 2 * sigmoid(deepForward(k.m, [x, y]).a.at(-1)![0]) - 1} n={30} /><Points pts={PTS} r={4} /></Plot><figcaption className="mt-1 text-sm font-semibold" style={{ color: i ? C.goal : C.pos }}>{names[i]}</figcaption></figure>)}</div>
          <Trend h={110} max={0.8} series={s.pair.map((k, i) => ({ v: k.loss, color: i ? C.goal : C.pos, name: names[i] }))} label="Loss while training" xName={`loss, ${s.t} steps`} />
        </>
      }
      readout={[{ label: "Plain: loss", value: fmt(now[0], 3), tone: "pos" }, { label: "With shortcuts: loss", value: fmt(now[1], 3), tone: "goal" }, { label: "Plain: gradient in layer 1", value: s.pair[0].strength[1].toExponential(1), tone: "pos" }, { label: "With shortcuts: gradient in layer 1", value: s.pair[1].strength[1].toExponential(1), tone: "goal" }]}
      say={p.depth <= 3 ? "With so few layers, both work. Shortcuts matter once a network gets deep." : "Same weights at the start, same data. The only difference: on the green side, each layer's input is also added to its output, so blame has a free road back to the first layer."}
    >
      <Wide><Transport play="Train both" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={() => go(2)} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Slider label="Layers in the middle" min={2} max={30} step={1} value={p.depth} onChange={(depth) => set({ depth })} />
      <Slider label="Learning rate" min={0.01} max={0.3} step={0.01} value={p.lr} onChange={(lr) => set({ lr })} />
    </Bench>
  );
}

/* ------------------------------------------------------ state-space models */
/** Four memories, each forgetting at its own speed. */
const RATES = [0.03, 0.1, 0.3, 1];
export function StateSpace() {
  const [p, set] = useParams({ n: 60, step: 0.5, pick: false, at: 6, chatter: 0.4 });
  const at = Math.min(p.at, p.n - 1);
  const { said, runs, read, conv } = useMemo(() => {
    const r = rng(6);
    const said = range(p.n).map((t) => (t === at ? 1 : normal(r, 0, p.chatter)));
    // How far time moves on for this word. A selective model reads it off the word itself.
    const time = said.map((_, t) => (p.pick ? (t === at ? 8 : 0.0005) : p.step));
    const runs = RATES.map((k) => { let h = 0; return said.map((u, t) => { const keep = Math.exp(-k * time[t]); h = keep * h + (1 - keep) * u; return h; }); });
    const read = range(p.n).map((t) => mean(runs.map((q) => q[t])));
    // The same fixed system written as one long filter that slides over the text.
    const conv = p.pick ? null : mean(RATES.map((k) => { const keep = Math.exp(-k * p.step); return sum(said.map((u, t) => (1 - keep) * keep ** (p.n - 1 - t) * u)); }));
    return { said, runs, read, conv };
  }, [p.n, p.step, p.pick, p.chatter, at]);
  const end = read[p.n - 1];
  const top = Math.max(1.2, ...said.map(Math.abs));
  return (
    <Bench p={p}
      stage={
        <>
          <Plot x={[0, p.n - 1]} y={[-top, top * 1.6]} h={160} yLabel="input" label="The sequence that comes in"  axes={false}>
            <Seg a={[0, 0]} b={[p.n - 1, 0]} color={C.line} />
            {said.map((u, t) => <Seg key={t} a={[t, 0]} b={[t, u]} color={t === at ? C.goal : C.soft} width={t === at ? 5 : 2} />)}
            <Note x={0} y={top * 1.6} dx={8} dy={18} size={12} color={C.soft}>what comes in. Green: the one thing to remember</Note>
          </Plot>
          <Plot x={[0, p.n - 1]} y={[-0.6, 1.15]} h={230} label="Four memories over time, and their average" axes={false}>
            <Seg a={[0, 1]} b={[p.n - 1, 1]} color={C.goal} dash="4 5" width={1.5} />
            {runs.map((q, i) => <Curve key={i} pts={q.map((v, t) => [t, v])} color={C.neg} width={1.3} opacity={0.35 + 0.18 * i} />)}
            <Curve pts={read.map((v, t) => [t, v])} color={C.pos} width={3.5} />
            <Note x={0} y={1.15} dx={8} dy={18} size={12} color={C.neg}>four memories, slow to fast</Note><Note x={0} y={1.15} dx={8} dy={35} size={12} color={C.pos}>what the model can read</Note>
          </Plot>
        </>
      }
      readout={[{ label: "Should still hold", value: "1.00", tone: "goal" }, { label: "Holds at the end", value: fmt(end), tone: "pos" }, { label: "Work for this text, state-space", value: p.n.toLocaleString("en"), tone: "neg" }, { label: "Work for attention (pairs)", value: ((p.n * (p.n + 1)) / 2).toLocaleString("en") }]}
      say={p.pick ? "Selective: for chatter the clock hardly moves, so the memories stay as they are. For the green word it jumps ahead, and they take it in. Mamba learns this clock from the data." : <>Every word moves the clock by the same amount, so chatter washes the green word away. The fixed system can also be computed as one filter over the whole text: that gives <b className="text-bench-ink">{fmt(conv!, 6)}</b>, step by step gives <b className="text-bench-ink">{fmt(end, 6)}</b>.</>}
    >
      <Toggle label="Selective: let each word set the clock" on={p.pick} onChange={(v) => set({ pick: v })} />
      {!p.pick && <Slider label="How far the clock moves per word" min={0.01} max={3} value={p.step} onChange={(v) => set({ step: v })} />}
      <Slider label="Length of the text" min={20} max={300} step={10} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Place of the thing to remember" min={0} max={19} step={1} value={at} onChange={(v) => set({ at: v })} />
      <Slider label="Loudness of the chatter" min={0} max={1} step={0.05} value={p.chatter} onChange={(chatter) => set({ chatter })} />
    </Bench>
  );
}
