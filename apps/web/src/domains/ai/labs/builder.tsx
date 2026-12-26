"use client";

import { useState } from "react";
import { Minus, Plus, Shuffle, X } from "lucide-react";
import { backward, clamp, crossEntropy, dataset, flatten, forward, makeNet, mean, optInit, optStep, predict, range, rng, sigmoid, unflatten, type Activation, type Net, type OptName, type Point, type Shape, type Vec } from "@/domains/ai/lib/ml";
import { cn, fmt } from "@/lib/utils";
import { actName, Bench, C, Choice, copyNet, Dot, Field, Handle, LabButton, NetGraph, Plot, Points, Slider, Transport, Trend, useParams, useSim, useTicker, type Picked } from "./kit";

const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.1, 1.1], y: [-1.1, 1.1] };
const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const small = (v: number) => (v === 0 ? "0" : Math.abs(v) < 0.001 ? v.toExponential(1) : fmt(v, 4));
const ACTS = Object.entries(actName) as [Activation, string][];
interface Layer { n: number; act: Activation }
const read = (s: string): Layer[] => (s ? s.split(",").map((x) => { const [n, act] = x.split(":"); return { n: +n, act: act as Activation }; }) : []);
const save = (ls: Layer[]) => ls.map((l) => `${l.n}:${l.act}`).join(",");
/** Where a weight stands in the flat list that the optimizer works on. */
function place(net: Net, q: Picked): number {
  const before = net.W.slice(0, q.l).reduce((t, m) => t + m.length * m[0].length, 0);
  if (q.i >= 0) return before + q.j * net.sizes[q.l] + q.i;
  return net.W.reduce((t, m) => t + m.length * m[0].length, 0) + net.sizes.slice(1, q.l + 1).reduce((t, n) => t + n, 0) + q.j;
}
const withNumbers = (net: Net, v: Vec): Net => { const c = copyNet(net); unflatten(c, v); return c; };
const score = (net: Net, pts: Point[]) => ({ loss: mean(pts.map((q) => crossEntropy(predict(net, [q.x, q.y]), q.c))), right: mean(pts.map((q) => +(predict(net, [q.x, q.y]) >= 0.5 === !!q.c))) });

/** Build any small network layer by layer, train it one batch at a time and open up every weight. */
export function NetworkBuilder() {
  const [p, set] = useParams({ layers: "4:tanh,4:tanh" as string, data: "moons" as string, opt: "sgd" as string, rate: -0.5, batch: 16, noise: 0.08, seed: 1, playing: false, show: "weights" as string, x: 0.3, y: 0.4 });
  const layers = read(p.layers);
  const [picked, setPicked] = useState<Picked>({ l: 0, j: 0, i: 0 });
  const train = dataset(p.data as Shape, 160, p.noise, 11);
  const test = dataset(p.data as Shape, 200, p.noise, 12);
  const [s, step, restart] = useSim([p.layers, p.data, p.opt, p.noise, p.seed].join("|"), () => {
    const sizes = [2, ...layers.map((l) => l.n), 1];
    const net: Net = { ...makeNet(sizes, layers[0]?.act ?? "tanh", p.seed), acts: layers.map((l) => l.act) };
    const none = flatten(net).map(() => 0);
    return { net, o: optInit(none.length), r: rng(p.seed), t: 0, grad: none, moved: none, seen: [] as number[], fresh: [] as number[] };
  });
  const go = (count: number) => step((o) => {
    const net = copyNet(o.net);
    let [grad, moved] = [o.grad, o.moved];
    for (let k = 0; k < count; k++) {
      const chunk = range(p.batch).map(() => train[Math.floor(o.r() * train.length)]);
      const sum = o.grad.map(() => 0);
      for (const q of chunk) {
        const t = forward(net, [q.x, q.y]);
        flatten(backward(net, t, [sigmoid(t.a[t.a.length - 1][0]) - q.c])).forEach((g, i) => { sum[i] += g / chunk.length; });
      }
      const w = flatten(net);
      const old = [...w];
      optStep(p.opt as OptName, w, sum, o.o, 10 ** p.rate);
      unflatten(net, w);
      [grad, moved] = [sum, w.map((v, i) => v - old[i])];
    }
    const keep = (v: number[], pts: Point[]) => [...v.slice(-299), Math.min(5, score(net, pts).loss)];
    return { ...o, net, grad, moved, t: o.t + count, seen: keep(o.seen, train), fresh: keep(o.fresh, test) };
  });
  const broken = !Number.isFinite(flatten(s.net).reduce((a, b) => a + b, 0));
  useTicker(p.playing && !broken, () => go(8), 24);

  const at = s.net.W[picked.l]?.[picked.j] && picked.i < s.net.sizes[picked.l] ? picked : { l: 0, j: 0, i: 0 };
  const index = place(s.net, at);
  const now = flatten(s.net)[index];
  const change = (v: number) => step((o) => { const w = flatten(o.net); w[index] = v; return { ...o, net: withNumbers(o.net, w) }; });
  const edit = (next: Layer[]) => { setPicked({ l: 0, j: 0, i: 0 }); set({ layers: save(next) }); };
  const trace = forward(s.net, [p.x, p.y]);
  const list = p.show === "weights" ? flatten(s.net) : p.show === "slopes" ? s.grad : s.moved;
  const top = Math.max(...list.map(Math.abs)) || 1;
  const drawn = p.show === "weights" ? s.net : withNumbers(s.net, list.map((v) => (2.5 * v) / top));
  const strength = s.net.W.map((m, l) => { const from = place(s.net, { l, j: 0, i: 0 }); return Math.sqrt(mean(s.grad.slice(from, from + m.length * m[0].length).map((g) => g * g))); });
  const strongest = Math.max(...strength) || 1;
  const [a, b] = [score(s.net, train), score(s.net, test)];
  const name = (l: number, j: number) => (l === 0 ? ["x₁", "x₂"][j] : l === s.net.sizes.length - 1 ? "the output" : `unit ${j + 1} of layer ${l}`);
  return (
    <Bench p={p} steps={s.t}
      stage={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2"><Transport play="Train" playing={p.playing && !broken} disabled={broken} onPlay={(playing) => set({ playing })} onStep={() => go(1)} onReset={() => { restart(); set({ playing: false }); }} /><LabButton onClick={() => set({ seed: p.seed + 1 })}><Shuffle /> New starting weights</LabButton></div>
          <div role="group" aria-label="Layers" className="flex flex-wrap items-stretch gap-2 text-sm">
            <span className="flex items-center rounded-lg bg-bench-raise px-3 font-semibold">2 inputs</span>
            {layers.map((l, k) => (
              <div key={k} data-setting={`Layer ${k + 1}`} data-value={`${l.n} ${actName[l.act]}`} className="flex flex-wrap items-center gap-1 rounded-lg border border-bench-line px-2 py-1.5">
                <button type="button" aria-label={`Fewer units in layer ${k + 1}`} disabled={l.n <= 1} onClick={() => edit(layers.map((x, i) => (i === k ? { ...x, n: x.n - 1 } : x)))} className="flex size-9 items-center justify-center rounded bg-bench-raise disabled:opacity-40"><Minus className="size-4" /></button>
                <b className="w-14 text-center tabular-nums">{l.n} unit{l.n > 1 && "s"}</b>
                <button type="button" aria-label={`More units in layer ${k + 1}`} disabled={l.n >= 10} onClick={() => edit(layers.map((x, i) => (i === k ? { ...x, n: x.n + 1 } : x)))} className="flex size-9 items-center justify-center rounded bg-bench-raise disabled:opacity-40"><Plus className="size-4" /></button>
                <select aria-label={`Activation of layer ${k + 1}`} value={l.act} onChange={(e) => edit(layers.map((x, i) => (i === k ? { ...x, act: e.target.value as Activation } : x)))} className="h-9 rounded bg-bench-raise px-2 text-base text-bench-ink sm:text-sm">{ACTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
                <button type="button" aria-label={`Remove layer ${k + 1}`} onClick={() => edit(layers.filter((_, i) => i !== k))} className="flex size-9 items-center justify-center rounded text-bench-soft hover:bg-bench-raise"><X className="size-4" /></button>
              </div>
            ))}
            {layers.length < 5 && <LabButton onClick={() => edit([...layers, { n: 4, act: layers[layers.length - 1]?.act ?? "tanh" }])}><Plus /> Layer</LabButton>}
            <span className="flex items-center rounded-lg bg-bench-raise px-3 font-semibold">1 output</span>
          </div>
          <div className="grid gap-4 lg:grid-cols-[1fr_1.25fr]">
            <Plot {...BOX} w={440} h={420} label="Data, decision and the point you follow">
              <Field f={(x, y) => 2 * predict(s.net, [x, y]) - 1} n={52} opacity={0.7} /><Points pts={train} r={4} />
              <Dot x={p.x} y={p.y} r={5} color={C.ink} /><Handle x={p.x} y={p.y} label="The point sent through the network" onMove={(q) => set({ x: clamp(q.x, -1.1, 1.1), y: clamp(q.y, -1.1, 1.1) })} />
            </Plot>
            <div className="space-y-3">
              <NetGraph net={drawn} trace={trace} h={330} picked={at} onPick={setPicked} />
              <Choice label="Lines show" value={p.show} options={[["weights", "Weights"], ["slopes", "Gradients"], ["moves", "Last change"]]} onChange={(show) => set({ show })} />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-lg bg-bench-deep p-4 text-sm">
              <p>{at.i < 0 ? <>Bias of <b>{name(at.l + 1, at.j)}</b></> : <>Weight from <b>{name(at.l, at.i)}</b> to <b>{name(at.l + 1, at.j)}</b></>} <span className="text-bench-soft">(tap a line, or a unit for its bias)</span></p>
              <Slider label="Its value. Move it by hand" min={-6} max={6} step={0.01} value={clamp(broken ? 0 : now, -6, 6)} show={() => fmt(now, 3)} onChange={change} />
              <dl className="grid grid-cols-2 gap-3"><div><dt className="text-xs text-bench-soft">Gradient in the last step</dt><dd className="font-mono font-semibold text-pos">{small(s.grad[index])}</dd></div><div><dt className="text-xs text-bench-soft">Change in the last step</dt><dd className="font-mono font-semibold text-goal">{small(s.moved[index])}</dd></div></dl>
              {s.t > 0 && p.opt === "sgd" && <p className="font-mono text-[0.8rem] text-bench-soft">change = −{fmt(10 ** p.rate, 3)} × {small(s.grad[index])} = {small(-(10 ** p.rate) * s.grad[index])}</p>}
              {s.t > 0 && p.opt !== "sgd" && <p className="text-bench-soft">This optimizer also remembers earlier gradients, so the change is not simply rate × gradient.</p>}
            </div>
            <div className="rounded-lg bg-bench-deep p-4 text-sm"><p className="mb-2 text-bench-soft">Typical gradient per layer</p>
              <ul className="space-y-2">{strength.map((g, l) => <li key={l} className="grid grid-cols-[5.5rem_1fr_4rem] items-center gap-3"><span>{l === strength.length - 1 ? "Output" : `Layer ${l + 1}`}</span><span className="h-3 rounded-sm bg-bench-raise"><span className={cn("block h-full rounded-sm bg-pos")} style={{ width: `${s.t ? Math.max(1, (100 * g) / strongest) : 0}%` }} /></span><span className="text-right font-mono text-xs">{small(g)}</span></li>)}</ul>
            </div>
          </div>
          <Trend series={[{ v: s.seen, color: C.pos, name: "training points" }, { v: s.fresh, color: C.neg, name: "new points" }]} label="Loss during training" h={130} xName="training" />
        </div>
      }
      readout={[{ label: "Batches", value: s.t }, { label: "Loss", value: fmt(a.loss, 3), tone: "pos" }, { label: "Right on training points", value: pct(a.right), tone: "pos" }, { label: "Right on new points", value: pct(b.right), tone: "neg" }, { label: "Weights and biases", value: flatten(s.net).length }]}
      say={broken ? "The weights have blown up. Lower the learning rate and start over." : s.t === 0 ? "Build a network, then take one step at a time or let it run. Every number you see is the network's own." : strength.length > 2 && strength[0] < strongest / 50 ? "The first layer receives almost no gradient. It can hardly learn. Try another activation, a lower learning rate or fewer layers." : "Drag the lime ring to send another point through. The numbers in the units are what they answer to it."}
    >
      <Choice label="Data" value={p.data} options={[["moons", "Two moons"], ["circle", "Ring"], ["xor", "Corners"], ["spiral", "Spiral"]]} onChange={(data) => set({ data })} />
      <Choice label="Optimizer" value={p.opt} options={[["sgd", "SGD"], ["momentum", "Momentum"], ["rmsprop", "RMSProp"], ["adam", "Adam"]]} onChange={(opt) => set({ opt, rate: opt === "sgd" ? -0.5 : opt === "momentum" ? -1 : -2 })} />
      <Slider label="Learning rate" min={-4} max={1} step={0.25} value={p.rate} show={(v) => fmt(10 ** v, v < -2 ? 4 : 3)} onChange={(rate) => set({ rate })} />
      <Slider label="Points per batch" min={1} max={64} step={1} value={p.batch} onChange={(batch) => set({ batch })} />
      <Slider label="Noise in the data" min={0} max={0.3} step={0.02} value={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}
