"use client";

import { useMemo } from "react";
import { ACT, backward, clamp, crossEntropy, dataset, dot, flatten, forward, makeNet, matmul, matvec, mean, normal, optInit, optStep, predict, range, rng, sigmoid, solve, std, topEigen, trainEpoch, transpose, unflatten, type Activation, type Net, type OptName, type Point, type Shape, type Vec } from "@/domains/ai/lib/ml";
import { fmt } from "@/lib/utils";
import { actName, Bench, C, Choice, copyNet, Curve, Dot, Field, Handle, HUES, NetGraph, Note, Plot, Points, Seg, Slider, Surface, Transport, Trend, Wide, useParams, useSim, useTicker, type Picked } from "./kit";

const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.15, 1.15], y: [-1.15, 1.15] };
const pct = (v: number) => `${fmt(v * 100, 0)}%`;

/* -------------------------------------------------------------- perceptron */
const GATES: Record<string, { name: string; out: number[] }> = { and: { name: "Both", out: [0, 0, 0, 1] }, or: { name: "At least one", out: [0, 1, 1, 1] }, xor: { name: "Exactly one", out: [0, 1, 1, 0] } };
const CASES = [[0, 0], [1, 0], [0, 1], [1, 1]];
export function Perceptron() {
  const [p, set] = useParams({ w1: 0.4, w2: -0.6, b: 0.1, gate: "and" as string, i: 0, playing: false });
  const want = GATES[p.gate].out;
  const z = (x: number, y: number) => p.w1 * x + p.w2 * y + p.b;
  const out = CASES.map(([x, y]) => +(z(x, y) > 0));
  const wrong = out.filter((o, i) => o !== want[i]).length;
  const [ticks, step, restart] = useSim(p.gate, () => 0);
  const learn = () => {
    const e = want[p.i] - out[p.i];
    set({ w1: p.w1 + 0.2 * e * CASES[p.i][0], w2: p.w2 + 0.2 * e * CASES[p.i][1], b: p.b + 0.2 * e, i: (p.i + 1) % 4 });
    step((n) => n + 1);
  };
  useTicker(p.playing && wrong > 0 && ticks < 200, learn, 6);
  const now = CASES[p.i];
  const total = z(now[0], now[1]);
  return (
    <Bench p={p} steps={ticks}
      stage={
        <div className="grid gap-3 sm:grid-cols-2">
          <svg viewBox="0 0 380 330" role="img" aria-label="One artificial neuron with two inputs" className="w-full rounded-lg bg-bench-deep">
            {[[70, p.w1, "friend A is going"], [180, p.w2, "friend B is going"], [285, p.b, "always on"]].map(([y, w, t], i) => (
              <g key={i}>
                <path d={`M52 ${y}L215 165`} stroke={Number(w) >= 0 ? C.pos : C.neg} strokeWidth={clamp(Math.abs(Number(w)) * 7, 1, 12)} opacity={i === 2 || now[i] ? 1 : 0.25} />
                <circle cx={42} cy={Number(y)} r={19} fill={i === 2 || now[i] ? C.ink : C.raise} stroke={C.soft} />
                <text x={42} y={Number(y) + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={i === 2 || now[i] ? C.bench : C.ink}>{i === 2 ? 1 : now[i]}</text>
                <text x={12} y={Number(y) - 27} fontSize={12} fill={C.soft}>{t}</text>
                <text x={118} y={Number(y) + (165 - Number(y)) * 0.41 - 12} fontSize={13} fontWeight={700} fill={C.ink} stroke={C.bench} strokeWidth={3} paintOrder="stroke">× {fmt(Number(w), 1)}</text>
              </g>
            ))}
            <circle cx={228} cy={165} r={34} fill={C.raise} stroke={C.soft} /><text x={228} y={171} textAnchor="middle" fontSize={17} fontWeight={700} fill={C.ink}>{fmt(total, 1)}</text>
            <path d="M262 165H310" stroke={total > 0 ? C.goal : C.line} strokeWidth={5} />
            <circle cx={336} cy={165} r={26} fill={total > 0 ? C.goal : C.raise} stroke={C.soft} /><text x={336} y={171} textAnchor="middle" fontSize={17} fontWeight={700} fill={total > 0 ? C.bench : C.ink}>{+(total > 0)}</text>
            <text x={336} y={212} textAnchor="middle" fontSize={12} fill={C.soft}>{total > 0 ? "fires" : "silent"}</text>
          </svg>
          <Plot x={[-0.5, 1.5]} y={[-0.5, 1.5]} w={380} h={330} xLabel="friend A" yLabel="friend B" label="The four cases and the line the neuron draws">
            <Field f={(x, y) => (z(x, y) > 0 ? 0.6 : -0.6)} n={120} />
            {CASES.map(([x, y], i) => <Dot key={i} x={x} y={y} r={i === p.i ? 14 : 11} color={want[i] ? C.pos : C.neg} ring={out[i] === want[i] ? C.ink : "#ff5c5c"} />)}
            {CASES.map(([x, y], i) => out[i] !== want[i] && <Note key={i} x={x} y={y} dx={18} dy={5} color="#ff8f8f">wrong</Note>)}
          </Plot>
        </div>
      }
      readout={[{ label: "Cases it gets right", value: `${4 - wrong} of 4`, tone: "goal" }, { label: "Corrections looked at", value: ticks }]}
      say={wrong === 0 ? "All four are right. The border between orange and blue ground is one straight line." : p.gate === "xor" && ticks > 40 ? "It will go round and round for ever. No straight line puts both orange dots on one side and both blue ones on the other." : "Left: the neuron looking at one case. Right: all four cases at once. The ground shows what it answers, the dots show what it should answer."}
    >
      <Wide><Transport play="Let it learn" playing={p.playing && wrong > 0 && ticks < 200} onPlay={(playing) => { if (ticks >= 200) restart(); set({ playing }); }} onStep={learn} onReset={() => { restart(); set({ w1: 0.4, w2: -0.6, b: 0.1, i: 0, playing: false }); }} /></Wide>
      <Slider label="Weight of friend A" min={-2} max={2} step={0.1} value={p.w1} onChange={(w1) => set({ w1, playing: false })} />
      <Slider label="Weight of friend B" min={-2} max={2} step={0.1} value={p.w2} onChange={(w2) => set({ w2, playing: false })} />
      <Slider label="Bias" min={-2} max={2} step={0.1} value={p.b} onChange={(b) => set({ b, playing: false })} />
      <Choice label="You go if this many friends go" value={p.gate} options={Object.entries(GATES).map(([k, g]) => [k, g.name] as const)} onChange={(gate) => set({ gate })} />
    </Bench>
  );
}

/* ---------------------------------------------- a network you can open up */
const START = { w0: -0.8, w1: 0.4, w2: 0.3, w3: -0.3, w4: 0.9, w5: 0.1, w6: 0.4, w7: -0.8, w8: -1, w9: 0, w10: 0, w11: 0, w12: 0 };
const at = (k: Picked) => (k.i < 0 ? (k.l ? 12 : 9 + k.j) : k.l ? 6 + k.i : k.j * 2 + k.i);
export function NeuralNetwork() {
  const [p, set] = useParams({ ...START, data: "xor" as Shape, act: "tanh" as Activation, x: 0.6, y: -0.5, view: "forward" as string, target: 1, reveal: 99, playing: false, train: false, pl: 0, pj: 0, pi: 0 });
  const dots = useMemo(() => dataset(p.data, 100, p.data === "xor" ? 0.02 : 0.05, 6), [p.data]);
  const w = range(13).map((k) => p[`w${k}` as keyof typeof START]);
  const net = makeNet([2, 3, 1], p.act, 1);
  unflatten(net, w);
  const trace = forward(net, [p.x, p.y]);
  const prob = sigmoid(trace.a[2][0]);
  const back = backward(net, trace, [prob - p.target]);
  const picked = { l: p.pl, j: p.pj, i: p.pi };
  const key = `w${at(picked)}` as keyof typeof START;
  const [mem, learnt] = useSim(p.act, () => ({ s: optInit(13), r: rng(5) }));
  useTicker(p.playing, () => (p.reveal >= 3 ? set({ playing: false, reveal: 99 }) : set({ reveal: p.reveal + 1 })), 1.4);
  const learn = () => {
    learnt((m) => { trainEpoch(net, m.s, dots.map((q) => ({ x: [q.x, q.y], y: q.c })), { opt: "adam", lr: 0.05 }, m.r); return { ...m }; });
    set(Object.fromEntries(flatten(net).map((v, k) => [`w${k}`, v])));
  };
  useTicker(p.train, learn, 20);
  const right = mean(dots.map((q) => +(predict(net, [q.x, q.y]) > 0.5 === !!q.c)));
  const backing = p.view === "backward";
  const name = picked.i < 0 ? `Bias of ${picked.l ? "the output" : `hidden unit ${picked.j + 1}`}` : picked.l ? `Weight from hidden unit ${picked.i + 1} to the output` : `Weight from ${picked.i ? "x₂" : "x₁"} to hidden unit ${picked.j + 1}`;
  const grad = picked.i < 0 ? back.B[picked.l][picked.j] : back.W[picked.l][picked.j][picked.i];
  return (
    <Bench p={p} steps={mem.s.t}
      stage={
        <>
          <NetGraph net={net} trace={trace} delta={backing ? back.delta : undefined} reveal={p.reveal} picked={picked} onPick={(k) => set({ pl: k.l, pj: k.j, pi: k.i })} />
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((j) => (
              <figure key={j}>
                <Plot {...BOX} axes={false} w={200} h={190} label={j < 3 ? `What hidden unit ${j + 1} responds to` : "What the network answers"}>
                  <Field f={(x, y) => { const t = forward(net, [x, y]); return j < 3 ? t.a[1][j] : 2 * sigmoid(t.a[2][0]) - 1; }} n={36} opacity={0.8} />
                  {j === 3 && <Points pts={dots} r={4} faint />}
                  <Handle x={p.x} y={p.y} color={C.ink} r={8} label="The input" onMove={(q) => set({ x: +q.x.toFixed(2), y: +q.y.toFixed(2) })} />
                </Plot>
                <figcaption className="mt-1 text-xs text-bench-soft">{j < 3 ? `Hidden unit ${j + 1}` : "Output"}</figcaption>
              </figure>
            ))}
          </div>
        </>
      }
      readout={[{ label: "Answer: chance of orange", value: pct(prob), tone: "goal" }, { label: "Loss if the truth is " + (p.target ? "orange" : "blue"), value: fmt(crossEntropy(prob, p.target)), tone: "pos" }, { label: "Correct on the 100 dots", value: pct(right) }]}
      say={backing ? "Numbers in the units now say how much the loss would rise if that unit's sum rose a little. Thick lines are weights with a large share of the blame." : "Each small map shows what one unit responds to over all inputs. The output on the right is a mix of the three. Drag the white dot in any of them."}
    >
      <Wide><div className="rounded-lg bg-bench-raise p-3"><Slider label={`${name} (tap any line or unit)`} min={-6} max={6} step={0.1} value={p[key]} onChange={(v) => set({ [key]: v, train: false })} /><p className="mt-1 text-xs text-bench-soft">Slope of the loss here: {fmt(grad, 3)}. {Math.abs(grad) < 0.005 ? "Changing it would hardly matter for this input." : grad > 0 ? "Turning it down would help." : "Turning it up would help."}</p></div></Wide>
      <Choice label="Signals" value={p.view} options={[["forward", "Forward: the answer"], ["backward", "Backward: the blame"]]} onChange={(view) => set({ view, reveal: 0, playing: true })} />
      <Choice label="Activation" value={p.act} options={(["tanh", "relu", "sigmoid", "linear"] as const).map((a) => [a, actName[a]] as const)} onChange={(act) => set({ act, train: false })} />
      <Choice label="Dots to learn" value={p.data} options={[["xor", "Four corners"], ["circle", "Ring"], ["moons", "Moons"], ["blobs", "Two crowds"]]} onChange={(data) => set({ data, train: false })} />
      <Transport play="Learn from the dots" playing={p.train} onPlay={(train) => set({ train, reveal: 99, playing: false })} onReset={() => { learnt(() => ({ s: optInit(13), r: rng(5) })); set({ ...START, train: false }); }} />
      <Choice label="True colour of the white dot" value={String(p.target)} options={[["1", "Orange"], ["0", "Blue"]]} onChange={(t) => set({ target: +t })} />
      {mem.s.t > 0 && <Wide><p className="text-xs text-bench-soft">{mem.s.t} small corrections made so far.</p></Wide>}
    </Bench>
  );
}

/* ---------------------------------------------------- activation functions */
const TARGET = (x: number) => Math.sin(2 * x) * 0.9 + 0.25 * x;
export function Activations() {
  const [p, set] = useParams({ act: "relu" as Activation, z: 0.8, units: 6, depth: 10 });
  const { f, d } = ACT[p.act];
  const fit = useMemo(() => {
    const knots = range(p.units).map((k) => (p.units === 1 ? 0 : -2.8 + (5.6 * k) / (p.units - 1)));
    const row = (x: number) => [1, ...knots.map((k, i) => ACT[p.act].f((i % 2 ? -1.6 : 1.6) * (x - k)))];
    const xs = range(60).map((i) => -3 + (6 * i) / 59);
    const X = xs.map(row);
    const Xt = transpose(X);
    const w = solve(matmul(Xt, X).map((r, i) => r.map((v, j) => v + (i === j ? 1e-4 : 0))), matvec(Xt, xs.map(TARGET)));
    return (x: number) => dot(w, row(x));
  }, [p.act, p.units]);
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-3 sm:grid-cols-2">
          <Plot x={[-4, 4]} y={[-1.3, 2.6]} w={400} h={300} xLabel="z, the unit's sum" label="The activation function and its slope">
            <Curve f={d} color={C.neg} dash="6 5" /><Curve f={f} color={C.pos} width={3.5} />
            <Seg a={[p.z - 0.8, f(p.z) - 0.8 * d(p.z)]} b={[p.z + 0.8, f(p.z) + 0.8 * d(p.z)]} color={C.goal} width={2} />
            <Handle x={p.z} y={clamp(f(p.z), -1.3, 2.6)} label="z" onMove={(q) => set({ z: q.x })} />
            <Note x={-3.8} y={2.3} color={C.pos}>output</Note><Note x={-3.8} y={2} color={C.neg}>slope</Note>
          </Plot>
          <Plot x={[-3, 3]} y={[-1.6, 1.6]} w={400} h={300} xLabel="input" label="A curve and the best copy of it that this many units can make">
            <Curve f={TARGET} color={C.soft} width={2} dash="6 5" /><Curve f={fit} color={C.goal} width={3} n={240} />
          </Plot>
        </div>
      }
      readout={[{ label: "Output", value: fmt(f(p.z)), tone: "pos" }, { label: "Slope", value: fmt(d(p.z)), tone: "neg" }, { label: `Slope left after ${p.depth} such layers`, value: (() => { const v = d(p.z) ** p.depth; return v !== 0 && v < 0.001 ? v.toExponential(0) : fmt(v, 3); })(), tone: "goal" }]}
      say={p.act === "linear" ? "Without a bend, any number of units still adds up to one straight line. All those layers would be wasted." : p.act === "relu" ? "ReLU makes copies out of straight pieces, one possible corner per unit. Its slope is exactly 1 or 0, so signals pass undiminished or not at all." : "Left: one unit. Right: the lime curve is the best copy of the dashed one that a layer of these units can make."}
    >
      <Wide><Choice label="Activation" value={p.act} options={(["relu", "gelu", "tanh", "sigmoid", "linear"] as const).map((a) => [a, actName[a]] as const)} onChange={(act) => set({ act })} /></Wide>
      <Slider label="Units in the layer" min={1} max={16} step={1} value={p.units} onChange={(units) => set({ units })} />
      <Slider label="Layers the slope must travel through" min={1} max={30} step={1} value={p.depth} onChange={(depth) => set({ depth })} />
    </Bench>
  );
}

/* --------------------------------------------------------- backpropagation */
export function Backprop() {
  const [p, set] = useParams({ x: 1.5, w: 0.8, b: -0.4, y: -0.5, lr: 0.3, at: 0, playing: false });
  const m = p.w * p.x;
  const z = m + p.b;
  const a = Math.tanh(z);
  const L = (a - p.y) ** 2;
  const dA = 2 * (a - p.y);
  const slope = 1 - a * a;
  const dZ = dA * slope;
  const N = [
    { id: "w", x: 46, y: 60, t: "w", v: p.w, g: dZ * p.x, f: 0, r: 8 },
    { id: "x", x: 46, y: 160, t: "x", v: p.x, g: dZ * p.w, f: 0, r: 8 },
    { id: "b", x: 160, y: 216, t: "b", v: p.b, g: dZ, f: 0, r: 7 },
    { id: "m", x: 160, y: 110, t: "w × x", v: m, g: dZ, f: 1, r: 7 },
    { id: "z", x: 274, y: 110, t: "+ b", v: z, g: dZ, f: 2, r: 6 },
    { id: "a", x: 388, y: 110, t: "tanh", v: a, g: dA, f: 3, r: 5 },
    { id: "L", x: 506, y: 110, t: "(a − y)²", v: L, g: 1, f: 4, r: 4 },
  ];
  const by = Object.fromEntries(N.map((n) => [n.id, n]));
  const LINKS = [["w", "m", p.x], ["x", "m", p.w], ["b", "z", 1], ["m", "z", 1], ["z", "a", slope], ["a", "L", dA]] as const;
  const next = () => {
    if (p.at < 8) set({ at: p.at + 1 });
    else set({ at: 0, w: +(p.w - p.lr * by.w.g).toFixed(4), b: +(p.b - p.lr * by.b.g).toFixed(4) });
  };
  useTicker(p.playing, next, 1.6);
  const SAY = ["Set the inputs. Nothing has been worked out yet.", "Multiply. Each box knows only its own small sum.", "Add the bias.", "Bend it with tanh.", "Compare with the target. This one number is the loss.", "Now turn round. How much does the loss change if a changes? That is the slope of the square: 2(a − y).", "Pass it through tanh: multiply by the slope of tanh at this point.", "An addition passes the blame on unchanged, to both sides.", "A multiplication hands each side the blame times the value of the other side. Now w and b know which way to move."];
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 262" role="img" aria-label="A calculation as a graph" className="w-full rounded-lg bg-bench-deep">
          {LINKS.map(([s, t, local]) => {
            const [u, v] = [by[s], by[t]];
            const f = p.at >= v.f;
            const g = p.at >= u.r;
            const mx = (u.x + v.x) / 2;
            const my = (u.y + v.y) / 2;
            return <g key={s + t}><path d={`M${u.x} ${u.y}L${v.x} ${v.y}`} stroke={g ? C.pos : f ? C.neg : C.line} strokeWidth={g ? 4 : 3} />{g && <text x={mx} y={my - 24} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.goal} stroke={C.bench} strokeWidth={4} paintOrder="stroke">× {fmt(local)}</text>}</g>;
          })}
          {N.map((n) => (
            <g key={n.id}>
              <rect x={n.x - 38} y={n.y - 20} width={76} height={40} rx={9} fill={C.raise} stroke={p.at === n.f || p.at === n.r ? C.goal : C.soft} strokeWidth={p.at === n.f || p.at === n.r ? 2.5 : 1} />
              <text x={n.x} y={n.y - 3} textAnchor="middle" fontSize={12} fill={C.soft}>{n.t}</text>
              <text x={n.x} y={n.y + 13} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.neg}>{p.at >= n.f ? fmt(n.v) : "?"}</text>
              {p.at >= n.r && <text x={n.x} y={n.y + 36} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.pos}>{fmt(n.g)}</text>}
            </g>
          ))}
          <text x={548} y={232} textAnchor="end" fontSize={12} fill={C.neg}>blue: values, going forward</text>
          <text x={548} y={250} textAnchor="end" fontSize={12} fill={C.pos}>orange: change in loss per nudge, going back</text>
        </svg>
      }
      readout={[{ label: "Loss", value: p.at >= 4 ? fmt(L, 3) : "?", tone: "pos" }, { label: "a should be", value: fmt(p.y) }, { label: "a is", value: p.at >= 3 ? fmt(a) : "?", tone: "neg" }]}
      say={SAY[p.at]}
    >
      <Wide><Transport play="Play" playing={p.playing} onPlay={(playing) => set({ playing })} onStep={next} onReset={() => set({ at: 0, w: 0.8, b: -0.4, playing: false })} /></Wide>
      <Slider label="x, the input" min={-3} max={3} step={0.1} value={p.x} onChange={(x) => set({ x })} />
      <Slider label="y, the target" min={-0.95} max={0.95} step={0.05} value={p.y} onChange={(y) => set({ y })} />
      <Slider label="w" min={-3} max={3} value={p.w} onChange={(w) => set({ w })} />
      <Slider label="b" min={-3} max={3} value={p.b} onChange={(b) => set({ b })} />
    </Bench>
  );
}

/* -------------------------------------------------------------- optimizers */
const LAND: Record<string, { name: string; f: (x: number, y: number) => number; from: [number, number]; top: number }> = {
  valley: { name: "Narrow valley", f: (x, y) => 0.02 * x * x + 1.1 * y * y, from: [-2.6, 1.5], top: 10 },
  bend: { name: "Bending valley", f: (x, y) => 0.12 * (x - 1.4) ** 2 + 0.9 * (y - 0.45 * x * x + 1.2) ** 2, from: [-2.3, -1.6], top: 24 },
  saddle: { name: "Saddle", f: (x, y) => 0.25 * x * x - 0.08 * y * y + 0.008 * y ** 4 + 1, from: [-2.6, 0.02], top: 4 },
};
const RACERS: { id: OptName; name: string; lr: number }[] = [{ id: "sgd", name: "SGD", lr: 0.35 }, { id: "momentum", name: "Momentum", lr: 0.06 }, { id: "rmsprop", name: "RMSprop", lr: 0.06 }, { id: "adam", name: "Adam", lr: 0.12 }, { id: "adamw", name: "AdamW", lr: 0.12 }];
export function Optimizers() {
  const [p, set] = useParams({ land: "valley" as string, speed: 1, noise: 0, decay: 0, only: "all" as string, turn: 25, playing: false });
  const { f, from, top } = LAND[p.land];
  const [s, step, restart] = useSim(`${p.land}|${p.speed}|${p.noise}|${p.decay}`, () => ({ r: rng(3), t: 0, run: RACERS.map(() => ({ w: [...from], o: optInit(2), path: [from] as [number, number][], loss: [f(...from)] })) }));
  const go = () => step((o) => {
    const e = [normal(o.r, 0, p.noise), normal(o.r, 0, p.noise)];
    return {
      ...o, t: o.t + 1, run: o.run.map((q, k) => {
        const w = [...q.w];
        const g = [(f(w[0] + 1e-4, w[1]) - f(w[0] - 1e-4, w[1])) / 2e-4 + e[0], (f(w[0], w[1] + 1e-4) - f(w[0], w[1] - 1e-4)) / 2e-4 + e[1]];
        const opt = { t: q.o.t, m: [...q.o.m], v: [...q.o.v] };
        optStep(RACERS[k].id, w, g, opt, RACERS[k].lr * p.speed, p.decay);
        const ok = Math.hypot(...w) < 50 ? w : q.w;
        return { w: ok, o: opt, path: [...q.path, [clamp(ok[0], -9, 9), clamp(ok[1], -9, 9)] as [number, number]], loss: [...q.loss, f(ok[0], ok[1])] };
      }),
    };
  });
  const over = s.t >= 250;
  useTicker(p.playing && !over, go, 20);
  const shown = RACERS.map((r, i) => ({ ...r, ...s.run[i], color: HUES[i] })).filter((r) => p.only === "all" || p.only === r.id);
  return (
    <Bench p={p} steps={s.t}
      stage={
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Plot x={[-3, 3]} y={[-2.6, 2.6]} w={420} h={320} label="Paths of the optimizers from above">
              <Field f={(x, y) => 1 - Math.sqrt(Math.max(0, f(x, y))) / 1.3} bands={8} n={80} opacity={0.4} />
              {shown.map((r) => <g key={r.id}><Curve pts={r.path} color={r.color} width={2.5} /><Dot x={r.w[0]} y={r.w[1]} r={6} color={r.color} /></g>)}
            </Plot>
            <Surface f={f} lim={3} top={top} turn={p.turn} h={320} paths={shown.map((r) => ({ pts: r.path, color: r.color }))} label="The same paths on the landscape in three dimensions" />
          </div>
          <Trend h={110} max={Math.max(0.5, f(...from))} series={shown.map((r) => ({ v: r.loss, color: r.color }))} label="Loss after each step" xName={`${s.t} steps`} />
        </>
      }
      readout={shown.map((r) => ({ label: r.name, value: <span style={{ color: r.color }}>{fmt(r.loss[r.loss.length - 1], 3)}</span> }))}
      say={s.t === 0 ? "All start at the same place and feel the same slopes. They differ only in what they do with them. Numbers are the loss right now." : p.land === "saddle" ? "In the middle of a saddle the slope is nearly zero. Whoever rescales tiny slopes, or has kept some speed, gets away first." : "SGD follows the slope blindly. Momentum builds up speed. RMSprop and Adam take steps of similar size in every direction, steep or flat. AdamW runs exactly on top of Adam until you add weight decay."}
    >
      <Wide><Transport play="Start the race" playing={p.playing && !over} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} disabled={over} /></Wide>
      <Choice label="Landscape" value={p.land} options={Object.entries(LAND).map(([k, v]) => [k, v.name] as const)} onChange={(land) => set({ land })} />
      <Choice label="Show" value={p.only} options={[["all", "All"], ...RACERS.map((r) => [r.id, r.name] as const)]} onChange={(only) => set({ only })} />
      <Slider label="Learning rate, compared with usual" min={0.1} max={4} step={0.1} value={p.speed} onChange={(speed) => set({ speed })} show={(v) => `× ${fmt(v, 1)}`} />
      <Slider label="Noise in the slopes (small batches)" min={0} max={2} step={0.1} value={p.noise} onChange={(noise) => set({ noise })} />
      <Slider label="Weight decay" min={0} max={0.5} value={p.decay} onChange={(decay) => set({ decay })} />
      <Slider label="Turn the landscape" min={0} max={90} step={1} value={p.turn} onChange={(turn) => set({ turn })} show={(v) => `${v}°`} />
    </Bench>
  );
}

/* --------------------------------------------------- weight initialization */
const LAYERS = 10;
export function WeightInit() {
  const [p, set] = useParams({ gain: 0.5, act: "tanh" as Activation });
  const { acts, grads } = useMemo(() => {
    const n = 50;
    const r = rng(2);
    const { f, d } = ACT[p.act];
    const W = range(LAYERS).map(() => range(n).map(() => range(n).map(() => normal(r, 0, p.gain / Math.sqrt(n)))));
    const runs = range(20).map(() => {
      const z: Vec[] = [];
      const a: Vec[] = [range(n).map(() => normal(r))];
      W.forEach((w, l) => { z.push(matvec(w, a[l])); a.push(z[l].map(f)); });
      let g = range(n).map(() => normal(r));
      const back: number[] = [];
      for (let l = LAYERS - 1; l >= 0; l--) {
        const dz = g.map((v, j) => v * d(z[l][j]));
        g = range(n).map((_, i) => dz.reduce((s, v, j) => s + v * W[l][j][i], 0));
        back.unshift(Math.sqrt(mean(g.map((v) => v * v))));
      }
      return { a: a.slice(1), back };
    });
    return { acts: range(LAYERS).map((l) => runs.flatMap((q) => q.a[l])), grads: range(LAYERS).map((l) => mean(runs.map((q) => q.back[l]))) };
  }, [p.gain, p.act]);
  const spread = acts.map(std);
  const last = spread[LAYERS - 1];
  const good = p.act === "relu" ? 1.41 : 1;
  return (
    <Bench p={p}
      stage={
        <>
          <div className="grid grid-cols-5 gap-2">
            {acts.map((v, l) => {
              const hi = p.act === "relu" ? 3 : 1;
              const lo = p.act === "relu" ? 0 : -1;
              const bins = range(21).map((k) => v.filter((q) => Math.round(((clamp(q, lo, hi) - lo) / (hi - lo)) * 20) === k).length / v.length);
              return <figure key={l}><svg viewBox="0 0 105 62" role="img" aria-label={`Layer ${l + 1}: spread ${fmt(spread[l], 3)}`} className="w-full rounded-md bg-bench-deep">{bins.map((b, k) => <rect key={k} x={k * 5} width={4} y={60 - Math.min(1, b * 3.2) * 56} height={Math.min(1, b * 3.2) * 56} fill={C.pos} />)}</svg><figcaption className="mt-0.5 text-xs text-bench-soft">Layer {l + 1}</figcaption></figure>;
            })}
          </div>
          <Plot x={[0.5, LAYERS + 0.5]} y={[-6, 4]} h={210} xLabel="layer" yLabel="size, in powers of ten" label="Size of signals and gradients in every layer">
            <Seg a={[0, 0]} b={[11, 0]} dash="4 5" />
            <Curve pts={spread.map((v, l) => [l + 1, Math.log10(v + 1e-7)])} color={C.pos} width={3} /><Curve pts={grads.map((v, l) => [l + 1, Math.log10(v + 1e-7)])} color={C.neg} width={3} />
            <Note x={LAYERS + 0.4} y={3.1} anchor="end" color={C.pos}>signal going forward</Note><Note x={LAYERS + 0.4} y={2.2} anchor="end" color={C.neg}>gradient going back</Note>
          </Plot>
        </>
      }
      readout={[{ label: "Signal in layer 1", value: fmt(spread[0], 3), tone: "pos" }, { label: "Signal in layer 10", value: last < 0.001 ? last.toExponential(0) : fmt(last, 3), tone: "pos" }, { label: "Gradient reaching layer 1", value: grads[0] < 0.001 || grads[0] > 1000 ? grads[0].toExponential(0) : fmt(grads[0], 3), tone: "neg" }]}
      say={p.gain < 0.02 ? "All weights are zero. Nothing gets through in either direction, so nothing can be learned." : last < 0.05 ? "The signal fades from layer to layer. By the end every input looks the same, and hardly any gradient finds its way back." : p.act === "tanh" && p.gain > 1.8 ? "Most units sit hard at −1 or +1, where tanh is flat. The signal is alive, but the units have stopped listening." : last > 20 ? "The signal grows with every layer. A few more layers and the numbers overflow." : "Healthy: about the same spread in every layer, forwards and backwards."}
    >
      <Slider label="Spread of the starting weights (gain)" min={0} max={3} step={0.01} value={p.gain} onChange={(gain) => set({ gain })} />
      <Choice label="Activation" value={p.act} options={[["tanh", "tanh"], ["relu", "ReLU"]]} onChange={(act) => set({ act })} />
      <Wide><Choice label="Presets" value={String(p.gain)} options={[["0", "All zero"], ["0.5", "Too small"], ["1", "Xavier"], ["1.41", "He"], ["2.5", "Too large"]]} onChange={(g) => set({ gain: +g })} /></Wide>
      {Math.abs(p.gain - good) < 0.06 && <Wide><p className="text-sm text-goal">{p.act === "relu" ? "ReLU throws away half of the signal, so the weights are made √2 larger to make up for it." : "This is the setting meant for tanh."}</p></Wide>}
    </Bench>
  );
}

/* ----------------------------------------------------------- normalization */
export function BatchNorm() {
  const [p, set] = useParams({ scale: 3, offset: 1, norm: false, playing: false });
  const m = useMemo(() => {
    const r = rng(9);
    const raw = range(60).map(() => [normal(r) * p.scale + p.offset, normal(r)]);
    const T = transpose(raw);
    const [mu, sd] = [T.map(mean), T.map(std)];
    const fixed = raw.map((x) => x.map((v, j) => (v - mu[j]) / sd[j]));
    const run = (X: Vec[]) => {
      const H = matmul(transpose(X), X).map((row) => row.map((v) => v / X.length));
      const eig = topEigen(H, 2).map((e) => Math.max(1e-6, e.value));
      const lr = 1.7 / eig[0];
      const start = [-2.4, 2.1];
      const path = [start];
      for (let t = 0; t < 60; t++) { const e = path[t]; const g = matvec(H, e); path.push(e.map((v, j) => v - lr * g[j])); }
      const cost = (e: Vec) => 0.5 * dot(e, matvec(H, e));
      return { X, H, path: path as [number, number][], left: path.map((e) => Math.hypot(...e)), cost, ratio: eig[0] / eig[1] };
    };
    return { raw: run(raw), fixed: run(fixed) };
  }, [p.scale, p.offset]);
  const [t, step, restart] = useSim(`${p.scale}|${p.offset}`, () => 0);
  useTicker(p.playing && t < 60, () => step((n) => n + 1), 14);
  const both = [["As it arrives", m.raw, C.pos], ["Normalised first", m.fixed, C.goal]] as const;
  const wide = Math.max(3.4, p.scale * 2.5 + Math.abs(p.offset));
  return (
    <Bench p={p} steps={t}
      stage={
        <>
          <div className="grid grid-cols-2 gap-3">
            {both.map(([name, q, color]) => (
              <div key={name} className="space-y-2">
                <p className="text-sm font-semibold" style={{ color }}>{name}</p>
                <Plot x={[-wide, wide]} y={[-wide, wide]} w={300} h={150} axes={false} label={`${name}: the batch`}><Seg a={[-wide, 0]} b={[wide, 0]} /><Seg a={[0, -wide]} b={[0, wide]} />{q.X.map((x, i) => <Dot key={i} x={x[0]} y={x[1]} r={3} />)}</Plot>
                <Plot x={[-3, 3]} y={[-3, 3]} w={300} h={230} axes={false} label={`${name}: the loss landscape and the way down`}><Field f={(a, b) => 1 - Math.sqrt(q.cost([a, b])) / 2.2} bands={8} n={64} opacity={0.5} /><Curve pts={q.path.slice(0, t + 1)} color={color} /><Dot x={q.path[t][0]} y={q.path[t][1]} r={6} color={color} /><Dot x={0} y={0} r={3} /></Plot>
              </div>
            ))}
          </div>
          <Trend h={100} series={both.map(([, q, color]) => ({ v: q.left.slice(0, t + 1), color }))} label="Distance left to the best weights" xName={`distance to the best weights, ${t} steps`} />
        </>
      }
      readout={[{ label: "Steepest ÷ flattest, as it arrives", value: fmt(m.raw.ratio, 0), tone: "pos" }, { label: "After normalising", value: fmt(m.fixed.ratio, 1), tone: "goal" }]}
      say="Top: one batch of values entering a layer. Below: the landscape that layer has to walk down. Both walkers use the largest learning rate that is safe on their own ground."
    >
      <Wide><Transport play="Train both" playing={p.playing && t < 60} onPlay={(playing) => { if (t >= 60) restart(); set({ playing }); }} onStep={() => step((n) => Math.min(60, n + 1))} onReset={() => { restart(); set({ playing: false }); }} /></Wide>
      <Slider label="Spread of the first feature" min={0.3} max={10} step={0.1} value={p.scale} onChange={(scale) => set({ scale })} />
      <Slider label="How far it sits from zero" min={-10} max={10} step={0.5} value={p.offset} onChange={(offset) => set({ offset })} />
    </Bench>
  );
}

/* ----------------------------------------------------------------- dropout */
const SIZE = [2, 24, 24, 1];
export function Dropout() {
  const [p, set] = useParams({ rate: 0.4, n: 50, noise: 0.24, playing: false });
  const few = useMemo(() => dataset("moons", p.n, p.noise, 5), [p.n, p.noise]);
  const fresh = useMemo(() => dataset("moons", 400, p.noise, 77), [p.noise]);
  const [s, step, restart] = useSim(`${p.rate}|${p.n}|${p.noise}`, () => ({ t: 0, r: rng(3), nets: [0, 1].map(() => { const net = makeNet(SIZE, "relu", 2); return { net, o: optInit(flatten(net).length) }; }), log: [[], []] as number[][] }));
  const right = (net: Net, pts: Point[]) => mean(pts.map((q) => +(predict(net, [q.x, q.y]) >= 0.5 === !!q.c)));
  const train = (n: number) => step((o) => {
    const nets = o.nets.map((q, k) => {
      const net = copyNet(q.net);
      for (let i = 0; i < n; i++) trainEpoch(net, q.o, few.map((d) => ({ x: [d.x, d.y], y: d.c })), { opt: "adam", lr: 0.01, dropout: k ? p.rate : 0 }, o.r);
      return { ...q, net };
    });
    return { ...o, t: o.t + n, nets, log: o.log.map((l, k) => [...l, right(nets[k].net, fresh)]) };
  });
  const done = s.t >= 600;
  useTicker(p.playing && !done, () => train(3), 20);
  const coin = rng(s.t + 11);
  const off = range(2).map(() => range(24).map(() => coin() < p.rate));
  const small = makeNet([2, 8, 8, 1], "relu", 4);
  return (
    <Bench p={p} steps={s.t}
      stage={
        <>
          <div className="grid grid-cols-2 gap-3">
            {s.nets.map((q, k) => (
              <div key={k}>
                <p className="mb-1.5 text-sm font-semibold" style={{ color: k ? C.goal : C.pos }}>{k ? "With dropout" : "Without"}</p>
                <NetGraph net={small} h={130} w={280} off={k ? (l, j) => off[l][j] : undefined} />
                <div className="mt-2"><Plot {...BOX} axes={false} w={300} h={260} label={k ? "Decision map with dropout" : "Decision map without dropout"}><Field f={(x, y) => 2 * predict(q.net, [x, y]) - 1} n={44} /><Points pts={few} r={5} /></Plot></div>
              </div>
            ))}
          </div>
          <Trend h={100} min={0.6} max={0.95} series={s.log.map((v, k) => ({ v, color: k ? C.goal : C.pos }))} label="Accuracy on new points while training" xName={`correct on new points, ${s.t} rounds`} />
        </>
      }
      readout={s.nets.flatMap((q, k) => [{ label: `${k ? "With" : "Without"}: points it saw`, value: pct(right(q.net, few)) }, { label: `${k ? "With" : "Without"}: new points`, value: pct(right(q.net, fresh)), tone: k ? ("goal" as const) : ("pos" as const) }])}
      say={s.t < 60 ? `Two identical networks with 24 + 24 hidden units and only ${p.n} noisy points. In the right one, random units are switched off at every step (the drawing shows 8 + 8 of them).` : "Without dropout, the borders creep around single noisy points. With it, no unit can rely on any other, and the map stays plainer."}
    >
      <Wide><Transport play="Train both" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={() => train(3)} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Slider label="Share of units switched off" min={0.1} max={0.9} step={0.1} value={p.rate} onChange={(rate) => set({ rate })} show={pct} />
      <Slider label="Training points" min={20} max={200} step={10} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Noise" min={0} max={0.4} value={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}
