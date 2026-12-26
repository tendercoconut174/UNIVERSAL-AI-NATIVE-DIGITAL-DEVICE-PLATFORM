"use client";

import { useState } from "react";
import { Shuffle } from "lucide-react";
import { clamp, crossEntropy, dataset, forward, flatten, makeNet, mean, optInit, predict, range, rng, trainEpoch, type Activation, type Net, type OptName, type Point, type Shape } from "@/domains/ai/lib/ml";
import { fmt } from "@/lib/utils";
import { actName, Bench, C, Choice, copyNet, Field, LabButton, NetGraph, Plot, Points, Slider, Transport, Trend, Wide, useParams, useReducedMotion, useSim, useTicker, type Picked } from "./kit";

const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.1, 1.1], y: [-1.1, 1.1] };
const asXY = (pts: Point[]) => pts.map((q) => ({ x: [q.x, q.y], y: q.c }));
const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const score = (net: Net, pts: Point[]) => ({
  loss: mean(pts.map((q) => crossEntropy(predict(net, [q.x, q.y]), q.c))),
  right: mean(pts.map((q) => +(predict(net, [q.x, q.y]) >= 0.5 === !!q.c))),
});

/** The front page: a small network that learns whatever points you give it, while you watch. */
export function FirstNetwork() {
  const start = () => { const net = makeNet([2, 8, 8, 1], "tanh", 4); return { pts: dataset("moons", 60, 0.07, 3), net, o: optInit(flatten(net).length), r: rng(1), left: 700 }; };
  const [s, step, restart] = useSim("home", start);
  const calm = useReducedMotion();
  const [paint, setPaint] = useState(1);
  const learn = (epochs: number) => step((o) => {
    const net = copyNet(o.net);
    for (let i = 0; i < epochs; i++) trainEpoch(net, o.o, asXY(o.pts), { opt: "adam", lr: 0.012 }, o.r);
    return { ...o, net, left: o.left - epochs };
  });
  useTicker(!calm && s.left > 0, () => learn(3), 24);
  const add = (q: { x: number; y: number }) => step((o) => ({ ...o, pts: [...o.pts, { ...q, c: paint }], left: 700 }));
  const now = score(s.net, s.pts);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1.15fr_1fr]">
        <Plot {...BOX} axes={false} w={420} h={400} onPress={add} label="Points and what the network predicts everywhere. Press to add a point.">
          <Field f={(x, y) => 2 * predict(s.net, [x, y]) - 1} n={48} opacity={0.75} />
          <Points pts={s.pts} r={5.5} />
        </Plot>
        <div className="flex flex-col justify-between gap-4">
          <NetGraph net={s.net} w={360} h={230} />
          <dl className="flex gap-7">
            <div><dt className="text-xs text-bench-soft">Points it gets right</dt><dd className="text-2xl font-semibold text-goal tabular-nums">{pct(now.right)}</dd></div>
            <div><dt className="text-xs text-bench-soft">Loss</dt><dd className="text-2xl font-semibold tabular-nums">{fmt(now.loss, 3)}</dd></div>
          </dl>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-bench-soft">Tap the picture to add</span>
        {[1, 0].map((c) => (
          <button key={c} type="button" aria-pressed={paint === c} onClick={() => setPaint(c)} className={`flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold ${paint === c ? "bg-bench-ink text-bench" : "bg-bench-raise"}`}>
            <span className={c ? "size-3 rounded-full bg-pos" : "size-3 bg-neg"} />{c ? "orange" : "blue"}
          </button>
        ))}
        <span className="flex-1" />
        {calm && <LabButton primary onClick={() => learn(100)}>Learn</LabButton>}
        <LabButton onClick={restart}>Start over</LabButton>
      </div>
    </div>
  );
}

const SHAPES: readonly (readonly [string, string])[] = [["moons", "Two moons"], ["circle", "Ring"], ["xor", "Corners"], ["spiral", "Spiral"], ["blobs", "Two clouds"], ["own", "Draw your own"]];
const ACTS = (["tanh", "relu", "gelu", "sigmoid", "linear"] as const).map((k) => [k as string, actName[k]] as const);
const OPTS: readonly (readonly [string, string])[] = [["sgd", "SGD"], ["momentum", "Momentum"], ["rmsprop", "RMSProp"], ["adam", "Adam"]];

/** A free workbench: choose data, build a network, train it, and look inside every unit. */
export function Playground() {
  const [p, set] = useParams({ data: "moons" as string, layers: 2, units: 6, act: "tanh" as string, opt: "adam" as string, rate: -2, l2: 0, dropout: 0, noise: 0.08, seed: 1, playing: false });
  const [own, setOwn] = useState<Point[]>([]);
  const [paint, setPaint] = useState("1");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [l, u] = [p.layers, p.units];
  const isOwn = p.data === "own";
  const train = isOwn ? own : dataset(p.data as Shape, 160, p.noise, 11);
  const test = isOwn ? [] : dataset(p.data as Shape, 200, p.noise, 12);
  const [s, step, restart] = useSim([p.data, l, u, p.act, p.opt, p.noise, p.seed].join("|"), () => {
    const net = makeNet([2, ...range(l).map(() => u), 1], p.act as Activation, p.seed);
    return { net, o: optInit(flatten(net).length), r: rng(p.seed), t: 0, train: [] as number[], test: [] as number[] };
  });
  const go = () => { if (!train.length) return; step((o) => {
    const net = copyNet(o.net);
    for (let i = 0; i < 2; i++) trainEpoch(net, o.o, asXY(train), { opt: p.opt as OptName, lr: 10 ** p.rate, l2: p.l2, dropout: p.dropout }, o.r);
    const keep = (v: number[], x: number) => [...v.slice(-299), Math.min(x, 5)];
    return { ...o, net, t: o.t + 2, train: keep(o.train, score(net, train).loss), test: test.length ? keep(o.test, score(net, test).loss) : [] };
  }); };
  useTicker(p.playing, go, 20);
  const [a, b] = [score(s.net, train), score(s.net, test)];
  const unit = picked && picked.l < l && picked.i === -1 && picked.j < u ? picked : null;
  const look = (x: number, y: number) => (unit ? forward(s.net, [x, y]).a[unit.l + 1][unit.j] : 2 * predict(s.net, [x, y]) - 1);
  const broken = !Number.isFinite(flatten(s.net)[0]);
  const gap = b.loss - a.loss;
  return (
    <Bench
      p={{ ...p }} steps={s.t}
      stage={
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-2">
            <Plot {...BOX} w={480} h={440} label="Data and the network's decision" onPress={isOwn ? (q) => setOwn([...own, { ...q, c: Number(paint) }]) : undefined}>
              <Field f={look} n={56} opacity={0.7} /><Points pts={train} r={4.5} />
            </Plot>
            <div className="flex min-h-10 flex-wrap items-center gap-2 text-sm">
              {unit ? <><span>You see what unit {unit.j + 1} of hidden layer {unit.l + 1} responds to.</span><LabButton onClick={() => setPicked(null)}>Whole network</LabButton></> : <span className="text-bench-soft">{isOwn ? "Tap the chart to place points." : "Orange and blue: what the network answers at each place. Tap a unit in the network to see its part."}</span>}
            </div>
            {isOwn && <div className="flex flex-wrap items-end gap-3"><Choice label="Place" value={paint} options={[["1", "Orange"], ["0", "Blue"]] as const} onChange={setPaint} /><LabButton onClick={() => { setOwn([]); restart(); }}>Clear points</LabButton></div>}
          </div>
          <div className="space-y-3">
            <NetGraph net={s.net} h={290} picked={unit ?? undefined} onPick={(q) => setPicked({ ...q, i: -1 })} />
            <Trend series={[{ v: s.train, color: C.pos, name: "training points" }, { v: s.test, color: C.neg, name: isOwn ? undefined : "new points" }]} label="Loss over time" h={150} xName="time" />
          </div>
        </div>
      }
      readout={[{ label: "Passes over the data", value: s.t }, { label: "Right on training points", value: train.length ? pct(a.right) : "none yet", tone: "pos" }, ...(isOwn ? [] : [{ label: "Right on new points", value: pct(b.right), tone: "neg" as const }]), { label: "Weights", value: flatten(s.net).length }]}
      say={broken ? "The weights have blown up. The learning rate is too high for this optimizer. Lower it and start over." : isOwn && !train.length ? "Place a few orange and blue points, then train." : l === 0 ? "Without a hidden layer it can only draw a straight line." : p.act === "linear" ? "Without a bend in its units, any number of layers is still a straight line." : !isOwn && s.t > 100 && gap > 0.25 ? "The two curves are drifting apart. It is learning the noise in the training points by heart." : "Change anything while it trains. The learning rate, the penalty and dropout act at once. Other changes start a new network."}
    >
      <Wide>
        <div className="flex flex-wrap gap-2"><Transport play="Train" playing={p.playing} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} disabled={!train.length || broken} /><LabButton onClick={() => set({ seed: p.seed + 1 })}><Shuffle /> New starting weights</LabButton></div>
      </Wide>
      <Wide><Choice label="Data" value={p.data} options={SHAPES} onChange={(data) => set({ data })} /></Wide>
      <Slider label="Hidden layers" min={0} max={4} step={1} value={l} onChange={(layers) => { setPicked(null); set({ layers }); }} />
      <Slider label="Units in each" min={1} max={10} step={1} value={u} onChange={(units) => { setPicked(null); set({ units }); }} />
      <Choice label="Activation" value={p.act} options={ACTS} onChange={(act) => set({ act })} />
      <Choice label="Optimizer" value={p.opt} options={OPTS} onChange={(opt) => set({ opt })} />
      <Slider label="Learning rate" min={-4} max={0.5} step={0.25} value={p.rate} show={(v) => fmt(10 ** v, v < -2 ? 4 : v < -1 ? 3 : 2)} onChange={(rate) => set({ rate })} />
      <Slider label="Noise in the data" min={0} max={0.3} step={0.02} value={p.noise} onChange={(noise) => set({ noise })} />
      <Slider label="Penalty on large weights (L2)" min={0} max={0.05} step={0.001} value={p.l2} show={(v) => fmt(v, 3)} onChange={(l2) => set({ l2: clamp(l2, 0, 1) })} />
      <Slider label="Dropout" min={0} max={0.6} step={0.05} value={p.dropout} show={pct} onChange={(dropout) => set({ dropout })} />
    </Bench>
  );
}
