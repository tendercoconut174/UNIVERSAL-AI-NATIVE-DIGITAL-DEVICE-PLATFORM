"use client";

import { useMemo } from "react";
import { askTree, dataset, growForest, growTree, knn, linearSvm, mean, type Point, type Shape, type Tree } from "@/domains/ai/lib/ml";
import { fmt } from "@/lib/utils";
import { Bench, C, Choice, Curve, Field, Handle, Note, Plot, Points, Seg, Slider, Toggle, Trend, Wide, useFrame, useParams } from "./kit";

const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.15, 1.15], y: [-1.15, 1.15] };
const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const score = (pts: Point[], f: (x: number, y: number) => number) => mean(pts.map((q) => +(f(q.x, q.y) >= 0.5 === !!q.c)));
const SHAPES = [["moons", "Moons"], ["circle", "Ring"], ["xor", "Four corners"], ["blobs", "Two crowds"]] as const;

export function NearestNeighbours() {
  const [p, set] = useParams({ k: 5, shape: "moons" as Shape, noise: 0.14, qx: 0.15, qy: 0.1 });
  const { pts, test } = useMemo(() => ({ pts: dataset(p.shape, 80, p.noise, 3), test: dataset(p.shape, 300, p.noise, 71) }), [p.shape, p.noise]);
  const map = useMemo(() => (x: number, y: number) => knn(pts, x, y, p.k).p, [pts, p.k]);
  const [a, b] = useMemo(() => [score(pts, map), score(test, map)], [pts, test, map]);
  const q = knn(pts, p.qx, p.qy, p.k);
  const near = new Set(q.near);
  return (
    <Bench p={p}
      stage={
        <Plot {...BOX} axes={false} label="Points, coloured regions, and one new point to classify">
          <Field f={(x, y) => 2 * map(x, y) - 1} n={48} />
          <Points pts={pts} ring={(d) => near.has(d)} />
          {q.near.map((d, i) => <Seg key={i} a={[p.qx, p.qy]} b={[d.x, d.y]} color={C.goal} opacity={0.6} />)}
          <Handle x={p.qx} y={p.qy} color={C.ink} label="New point" onMove={(d) => set({ qx: d.x, qy: d.y })} />
        </Plot>
      }
      readout={[{ label: "The neighbours vote", value: `${Math.round(q.p * p.k)} of ${p.k} orange` }, { label: "Correct on seen points", value: pct(a), tone: "pos" }, { label: "Correct on new points", value: pct(b), tone: "goal" }]}
      say={p.k === 1 ? "With one neighbour, every point rules its own island. It is always right about points it has seen, which proves nothing." : p.k > 60 ? "Nearly everybody votes on everything, so the map goes grey." : "Drag the white point. It asks its nearest neighbours and goes with the majority."}
    >
      <Slider label="Neighbours that vote, k" min={1} max={79} step={2} value={p.k} onChange={(k) => set({ k })} />
      <Slider label="Noise" min={0} max={0.35} value={p.noise} onChange={(noise) => set({ noise })} />
      <Wide><Choice label="Data" value={p.shape} options={SHAPES} onChange={(shape) => set({ shape })} /></Wide>
    </Bench>
  );
}

/** Lines between the boxes a tree has cut the plane into. */
function Cuts({ t, x, y }: { t: Tree; x: [number, number]; y: [number, number] }) {
  if (!("axis" in t)) return null;
  const v = t.axis === "x";
  return (
    <>
      <Seg a={v ? [t.at, y[0]] : [x[0], t.at]} b={v ? [t.at, y[1]] : [x[1], t.at]} color={C.ink} width={1.5} />
      <Cuts t={t.lo} x={v ? [x[0], t.at] : x} y={v ? y : [y[0], t.at]} />
      <Cuts t={t.hi} x={v ? [t.at, x[1]] : x} y={v ? y : [t.at, y[1]]} />
    </>
  );
}
function Branches({ t, x, w, y }: { t: Tree; x: number; w: number; y: number }) {
  const inner = "axis" in t;
  const fill = `color-mix(in srgb, ${C.pos} ${t.p * 100}%, ${C.neg})`;
  return (
    <>
      {inner && [t.lo, t.hi].map((k, i) => <g key={i}><path d={`M${x} ${y}L${x + (i ? w / 4 : -w / 4)} ${y + 46}`} stroke={C.soft} strokeWidth={Math.max(1, Math.sqrt(k.n))} opacity={0.5} /><Branches t={k} x={x + (i ? w / 4 : -w / 4)} w={w / 2} y={y + 46} /></g>)}
      {inner && w > 130 ? <><rect x={x - 43} y={y - 11} width={86} height={22} rx={4} fill={C.raise} stroke={C.line} /><text x={x} y={y + 4.5} textAnchor="middle" fontSize={12} fill={C.ink}>{t.axis === "x" ? "right of" : "above"} {fmt(t.at)}?</text></> : <circle cx={x} cy={y} r={inner ? 4 : Math.max(4, Math.min(9, 2 + Math.sqrt(t.n)))} fill={inner ? C.soft : fill} />}
    </>
  );
}
export function DecisionTree() {
  const [p, set] = useParams({ depth: 2, leaf: 1, shape: "moons" as Shape, noise: 0.14 });
  const { pts, test } = useMemo(() => ({ pts: dataset(p.shape, 100, p.noise, 3), test: dataset(p.shape, 400, p.noise, 71) }), [p.shape, p.noise]);
  const t = useMemo(() => growTree(pts, p.depth, p.leaf), [pts, p.depth, p.leaf]);
  const [a, b] = [score(pts, (x, y) => askTree(t, x, y)), score(test, (x, y) => askTree(t, x, y))];
  return (
    <Bench p={p}
      stage={
        <>
          <Plot {...BOX} axes={false} h={320} label="The plane cut into boxes by the tree's questions">
            <Field f={(x, y) => 2 * askTree(t, x, y) - 1} n={110} opacity={0.5} />
            <Cuts t={t} {...BOX} />
            <Points pts={pts} />
          </Plot>
          <svg viewBox={`0 0 560 ${36 + Math.min(p.depth, 6) * 46}`} role="img" aria-label="The questions as a tree" className="w-full rounded-lg bg-bench-deep"><Branches t={t} x={280} w={560} y={18} /></svg>
        </>
      }
      readout={[{ label: "Correct on seen points", value: pct(a), tone: "pos" }, { label: "Correct on new points", value: pct(b), tone: "goal" }]}
      say={a - b > 0.08 && p.depth > 3 ? "The tree has cut out tiny boxes around single points. They are lessons about noise, and they hurt on new points." : p.depth === 1 ? "One question, two boxes. Each side answers with its majority." : "Each question cuts one box in two, always straight across or straight down. Follow the tree from the top to classify a point."}
    >
      <Slider label="Questions in a row (depth)" min={1} max={8} step={1} value={p.depth} onChange={(depth) => set({ depth })} />
      <Slider label="Fewest points allowed in a box" min={1} max={20} step={1} value={p.leaf} onChange={(leaf) => set({ leaf })} />
      <Slider label="Noise" min={0} max={0.35} value={p.noise} onChange={(noise) => set({ noise })} />
      <Choice label="Data" value={p.shape} options={SHAPES} onChange={(shape) => set({ shape })} />
    </Bench>
  );
}

export function RandomForest() {
  const [p, set] = useParams({ trees: 1, depth: 8, noise: 0.22, shape: "moons" as Shape });
  const { pts, test, wood } = useMemo(() => { const pts = dataset(p.shape, 120, p.noise, 3); return { pts, test: dataset(p.shape, 400, p.noise, 71), wood: growForest(pts, 60, p.depth, 9) }; }, [p.shape, p.noise, p.depth]);
  const curve = useMemo(() => {
    const votes = test.map(() => 0);
    return wood.map((t, k) => mean(test.map((q, i) => { votes[i] += askTree(t, q.x, q.y); return +(votes[i] / (k + 1) >= 0.5 === !!q.c); })));
  }, [wood, test]);
  const alone = useMemo(() => mean(wood.map((t) => score(test, (x, y) => askTree(t, x, y)))), [wood, test]);
  const some = wood.slice(0, p.trees);
  const f = (x: number, y: number) => 2 * mean(some.map((t) => askTree(t, x, y))) - 1;
  return (
    <Bench p={p}
      stage={
        <>
          <div className="grid gap-3 sm:grid-cols-[1.9fr_1fr]">
            <Plot {...BOX} axes={false} h={380} label="What the forest as a whole decides"><Field f={f} n={64} opacity={0.6} /><Points pts={pts} r={4} /></Plot>
            <div className="grid grid-cols-6 content-start gap-1.5 sm:grid-cols-3" aria-hidden>
              {some.slice(0, 12).map((t, i) => <Plot key={i} {...BOX} axes={false} w={90} h={86} label={`Tree ${i + 1}`}><Field f={(x, y) => 2 * askTree(t, x, y) - 1} n={36} opacity={0.75} /></Plot>)}
              {some.length > 12 && <p className="col-span-full text-xs text-bench-soft">and {some.length - 12} more</p>}
            </div>
          </div>
          <Trend series={[{ v: curve, color: C.goal, name: "correct on new points" }]} min={0.6} max={1} h={100} label="Accuracy as trees are added" xName="1 to 60 trees" />
        </>
      }
      readout={[{ label: "A typical single tree", value: pct(alone), tone: "pos" }, { label: "The whole forest", value: pct(curve[p.trees - 1]), tone: "goal" }]}
      say={p.trees === 1 ? "One deep tree, full of accidental stripes. Add more and let them vote." : "Each small map on the side is one tree's opinion, wrong in its own way. The vote keeps what they share."}
    >
      <Slider label="Trees that vote" min={1} max={60} step={1} value={p.trees} onChange={(trees) => set({ trees })} />
      <Slider label="Depth of each tree" min={1} max={10} step={1} value={p.depth} onChange={(depth) => set({ depth })} />
      <Slider label="Noise" min={0} max={0.4} value={p.noise} onChange={(noise) => set({ noise })} />
      <Choice label="Data" value={p.shape} options={SHAPES} onChange={(shape) => set({ shape })} />
    </Bench>
  );
}

function Street({ w, b }: { w: number[]; b: number }) {
  const { x } = useFrame();
  if (Math.hypot(...w) < 1e-3) return null;
  const line = (k: number): [number, number][] => Math.abs(w[1]) > Math.abs(w[0]) ? x.map((v) => [v, (k - b - w[0] * v) / w[1]] as [number, number]) : [-1.5, 1.5].map((v) => [(k - b - w[1] * v) / w[0], v] as [number, number]);
  return <><Curve pts={line(1)} color={C.pos} dash="6 5" /><Curve pts={line(-1)} color={C.neg} dash="6 5" /><Curve pts={line(0)} color={C.goal} width={3.5} /></>;
}
export function SupportVectors() {
  const [p, set] = useParams({ log: 1, shape: "blobs" as string, noise: 0.03, squared: false, x: -0.75, y: 0.3 });
  const raw = useMemo(() => [...(p.shape === "blobs" ? dataset("blobs", 40, p.noise, 4) : dataset("circle", 70, p.noise, 4)), { x: p.x, y: p.y, c: 0 }], [p.shape, p.noise, p.x, p.y]);
  const seen = useMemo(() => (p.squared ? raw.map((q) => ({ x: 2 * q.x * q.x - 1, y: 2 * q.y * q.y - 1, c: q.c })) : raw), [raw, p.squared]);
  const m = useMemo(() => linearSvm(seen, 10 ** p.log, 2500), [seen, p.log]);
  const f = (x: number, y: number) => m.w[0] * x + m.w[1] * y + m.b;
  const back = (x: number, y: number) => (p.squared ? f(2 * x * x - 1, 2 * y * y - 1) : f(x, y));
  const hold = seen.map((q) => (q.c ? 1 : -1) * f(q.x, q.y) < 1.04);
  const right = mean(raw.map((q) => +(back(q.x, q.y) > 0 === !!q.c)));
  return (
    <Bench p={p}
      stage={
        <div className={p.squared ? "grid gap-3 sm:grid-cols-2" : ""}>
          <Plot {...BOX} axes={false} w={p.squared ? 420 : 560} h={p.squared ? 400 : 370} label="Two classes, the dividing line and the empty street around it">
            <Field f={(x, y) => back(x, y) * 0.6} n={60} bands={p.squared ? undefined : 6} opacity={0.4} />
            {!p.squared && <Street {...m} />}
            <Points pts={raw} ring={(_, i) => hold[i]} r={5} />
            <Handle x={p.x} y={p.y} color={C.neg} r={7} label="A blue point you can move" onMove={(q) => set({ x: q.x, y: q.y })} />
          </Plot>
          {p.squared && <Plot {...BOX} axes={false} w={420} h={400} label="The same points after squaring both coordinates"><Street {...m} /><Points pts={seen} ring={(_, i) => hold[i]} r={5} /><Note x={1.1} y={1} anchor="end">after squaring x and y</Note></Plot>}
        </div>
      }
      readout={[{ label: "Width of the street", value: fmt(2 / Math.hypot(...m.w)), tone: "goal" }, { label: "Points that hold it up", value: hold.filter(Boolean).length }, { label: "Correct", value: pct(right) }]}
      say={p.shape === "circle" && !p.squared ? "No straight line can cut a ring from its middle. Try squaring both coordinates first." : p.squared ? "Right: after squaring, a straight line does the job. Left: the same line, seen in the original picture, is a closed curve." : "The lime line runs down the middle of the widest street. Only the ringed points matter. You could delete all the others and nothing would move."}
    >
      <Slider label="How strictly mistakes are punished, C" min={-2} max={3} step={0.25} value={p.log} onChange={(log) => set({ log })} show={(v) => (10 ** v).toPrecision(2)} />
      <Slider label="Noise" min={0} max={0.25} value={p.noise} onChange={(noise) => set({ noise })} />
      <Toggle label="Square both coordinates first" on={p.squared} onChange={(squared) => set({ squared })} />
      <Wide><Choice label="Data" value={p.shape} options={[["blobs", "Two crowds"], ["circle", "Ring"]]} onChange={(shape) => set({ shape })} /></Wide>
    </Bench>
  );
}
