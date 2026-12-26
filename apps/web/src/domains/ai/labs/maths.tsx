"use client";

import { useMemo } from "react";
import { fmt } from "@/lib/utils";
import { bestAt, binomial, correlation, covariance, det2, EVENTS, HEIGHTS, inverse2, lengthBy, LETTER, logLikelihood, median, mixUp, MOVES, pairs, poisson, putTogether, rank2, regret, rightPrice, shortCodes, singular, thereAndBack, tile, tries, twoGroups, WISH } from "../lib/maths";
import { entropy, matmul, matvec, mean, norm, range, solve, std, sum, type Mat, type Vec } from "../lib/ml";
import { Bar, Bench, C, Cells, Choice, Curve, Dot, Handle, Note, Pixels, Plot, Seg, Slider, Toggle, useParams, Wide } from "./kit";

const pct = (v: number, d = 0) => `${fmt(v * 100, d)}%`;
const list = (v: Vec, d = 1) => `[${v.map((x) => fmt(x, d)).join(", ")}]`;
/** One unit is equally long in both directions, so lengths and angles look right. */
const GRID: { x: [number, number]; y: [number, number]; w: number; h: number } = { x: [-6, 6], y: [-4, 6], w: 600, h: 500 };
const at = (v: Vec) => v as [number, number];

/* -------------------------------------------------------------- vectors */
export function AddArrows() {
  const [p, set] = useParams({ ax: 3, ay: 1, bx: 1, by: 3, times: 1 });
  const long = [p.ax * p.times, p.ay * p.times], end = [long[0] + p.bx, long[1] + p.by];
  return (
    <Bench p={p}
      stage={
        <Plot {...GRID} label="Two arrows on a grid, and their sum">
          <Seg a={at(long)} b={at(end)} color={C.neg} dash="5 5" /><Seg a={[p.bx, p.by]} b={at(end)} color={C.pos} dash="5 5" />
          <Seg a={[0, 0]} b={at(end)} color={C.goal} width={4} arrow />
          <Seg a={[0, 0]} b={at(long)} color={C.pos} width={3.5} arrow /><Seg a={[0, 0]} b={[p.bx, p.by]} color={C.neg} width={3.5} arrow />
          <Handle x={p.ax} y={p.ay} color={C.pos} label="Tip of a" onMove={(q) => set({ ax: +q.x.toFixed(1), ay: +q.y.toFixed(1) })} />
          <Handle x={p.bx} y={p.by} color={C.neg} label="Tip of b" onMove={(q) => set({ bx: +q.x.toFixed(1), by: +q.y.toFixed(1) })} />
          <Note x={p.ax} y={p.ay} dx={12} dy={20} color={C.pos}>a</Note><Note x={p.bx} y={p.by} dx={12} dy={-10} color={C.neg}>b</Note>
        </Plot>
      }
      readout={[{ label: "a", value: list([p.ax, p.ay]), tone: "pos" }, { label: "b", value: list([p.bx, p.by]), tone: "neg" }, { label: "Result", value: list(end), tone: "goal" }]}
      say={norm(end) < 0.15 ? "They cancel out: the result is the zero vector." : p.times === 0 ? "Zero times a is nothing, so only b is left." : p.times < 0 ? "A negative number turns a around. This is how you subtract." : p.times === 1 ? "Walk along a, then along b. The lime arrow goes straight to where you end up." : "Every number of a was multiplied, so a got longer or shorter without turning. Then b was added."}
    >
      <Wide><Slider label="Multiply a by" min={-2} max={2} step={0.5} value={p.times} show={(v) => `${v} ×`} onChange={(times) => set({ times })} /></Wide>
    </Bench>
  );
}

export function Distances() {
  const [p, set] = useParams({ ax: -2, ay: -1, bx: 2, by: 2, how: "l2" as string });
  const [a, b] = [[p.ax, p.ay], [p.bx, p.by]], gap = [b[0] - a[0], b[1] - a[1]];
  const names: Record<string, string> = { l2: "Straight line (L2)", l1: "Along the streets (L1)", max: "Largest difference" };
  return (
    <Bench p={p}
      stage={
        <Plot {...GRID} label="Two points and the distance between them">
          <Seg a={at(a)} b={[b[0], a[1]]} color={C.pos} width={p.how === "l2" ? 1.5 : 3.5} dash={p.how === "l2" ? "4 5" : undefined} opacity={p.how === "max" && Math.abs(gap[0]) < Math.abs(gap[1]) ? 0.3 : 1} />
          <Seg a={[b[0], a[1]]} b={at(b)} color={C.neg} width={p.how === "l2" ? 1.5 : 3.5} dash={p.how === "l2" ? "4 5" : undefined} opacity={p.how === "max" && Math.abs(gap[0]) >= Math.abs(gap[1]) ? 0.3 : 1} />
          {p.how === "l2" && <Seg a={at(a)} b={at(b)} color={C.goal} width={4} />}
          <Handle x={p.ax} y={p.ay} color={C.ink} label="Point A" onMove={(q) => set({ ax: +q.x.toFixed(1), ay: +q.y.toFixed(1) })} />
          <Handle x={p.bx} y={p.by} label="Point B" onMove={(q) => set({ bx: +q.x.toFixed(1), by: +q.y.toFixed(1) })} />
          <Note x={p.ax} y={p.ay} dx={-10} dy={26}>A</Note><Note x={p.bx} y={p.by} dx={12} dy={-10} color={C.goal}>B</Note>
        </Plot>
      }
      readout={[{ label: "Difference sideways", value: fmt(gap[0], 1), tone: "pos" }, { label: "Difference upwards", value: fmt(gap[1], 1), tone: "neg" }, { label: "Distance", value: fmt(lengthBy(gap, p.how)), tone: "goal" }]}
      say={norm(gap) < 0.05 ? "The two are the same, so the distance is zero." : p.how === "l2" ? "The orange and the blue difference are the sides of a right triangle. The distance is its long side." : p.how === "l1" ? "A taxi has to follow the streets. Its way is the two differences added up." : "Only the largest difference counts. All smaller ones are ignored."}
    >
      <Wide><Choice label="Measure" value={p.how} options={Object.entries(names)} onChange={(how) => set({ how })} /></Wide>
    </Bench>
  );
}

export function Reach() {
  const [p, set] = useParams({ ax: 2, ay: 1, bx: -1, by: 2, tx: 3, ty: 4 });
  const M = [[p.ax, p.bx], [p.ay, p.by]], both = rank2(M, 0.15);
  const [s, t] = both === 2 ? solve(M, [p.tx, p.ty]) : [NaN, NaN];
  const lines = range(25).map((i) => i - 12), go = (u: number, v: number) => at(matvec(M, [u, v]));
  const along = norm([p.ax, p.ay]) > 0.05 ? [p.ax, p.ay] : [p.bx, p.by];
  return (
    <Bench p={p}
      stage={
        <Plot {...GRID} label="Everything that two arrows can reach">
          {both === 2 && lines.map((i) => <g key={i}><Seg a={go(i, -14)} b={go(i, 14)} color={C.neg} width={1} opacity={0.35} /><Seg a={go(-14, i)} b={go(14, i)} color={C.pos} width={1} opacity={0.35} /></g>)}
          {both === 1 && <Seg a={[-30 * along[0], -30 * along[1]]} b={[30 * along[0], 30 * along[1]]} color={C.goal} width={2} opacity={0.6} />}
          {both === 2 && <><Seg a={[0, 0]} b={go(s, 0)} color={C.pos} width={7} opacity={0.35} /><Seg a={go(s, 0)} b={[p.tx, p.ty]} color={C.neg} width={7} opacity={0.35} /></>}
          <Seg a={[0, 0]} b={[p.ax, p.ay]} color={C.pos} width={3.5} arrow /><Seg a={[0, 0]} b={[p.bx, p.by]} color={C.neg} width={3.5} arrow />
          <Handle x={p.ax} y={p.ay} color={C.pos} label="Tip of a" onMove={(q) => set({ ax: +q.x.toFixed(1), ay: +q.y.toFixed(1) })} />
          <Handle x={p.bx} y={p.by} color={C.neg} label="Tip of b" onMove={(q) => set({ bx: +q.x.toFixed(1), by: +q.y.toFixed(1) })} />
          <Handle x={p.tx} y={p.ty} label="The place to reach" onMove={(q) => set({ tx: +q.x.toFixed(1), ty: +q.y.toFixed(1) })} />
        </Plot>
      }
      readout={[{ label: "Independent directions", value: both }, { label: "Steps along a", value: both === 2 ? fmt(s) : "–", tone: "pos" }, { label: "Steps along b", value: both === 2 ? fmt(t) : "–", tone: "neg" }]}
      say={both === 2 ? "The lime point is reached by so many steps along a, then so many along b. Exactly one pair of numbers works. These two are its coordinates in this basis." : both === 1 ? "Both arrows lie on one line, so stretching and adding them never leaves that line. The second arrow adds nothing new." : "Two arrows of length zero reach nothing."}
    />
  );
}

/* ------------------------------------------------------------- matrices */
const MOVE_NAMES: [string, string][] = [["rotate", "Quarter turn"], ["stretch", "Stretch"], ["shear", "Slant"], ["flip", "Flip"], ["half", "Halve"]];
const Letter = ({ M, color, dash, label }: { M: Mat; color: string; dash?: string; label: string }) => {
  const pts = LETTER.map((q) => at(matvec(M, q)));
  return <><Curve pts={pts} color={color} width={3} dash={dash} /><Note x={pts[2][0]} y={pts[2][1]} dx={6} dy={-8} color={color}>{label}</Note></>;
};
export function TwoMoves() {
  const [p, set] = useParams({ first: "stretch" as string, then: "rotate" as string });
  const [B, A] = [MOVES[p.first], MOVES[p.then]], AB = matmul(A, B), BA = matmul(B, A);
  const same = AB.flat().every((v, i) => Math.abs(v - BA.flat()[i]) < 1e-9);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-5, 5]} y={[-3, 5]} w={600} h={480} label="A letter after two moves, in both orders">
          <Letter M={[[1, 0], [0, 1]]} color={C.soft} dash="3 4" label="start" />
          {!same && <Letter M={BA} color={C.neg} dash="7 5" label="other order" />}
          <Letter M={AB} color={C.pos} label="your order" />
        </Plot>
      }
      readout={[{ label: "Your order, as one matrix", value: AB.map((r) => list(r)).join(" "), tone: "pos" }, { label: "The other order", value: BA.map((r) => list(r)).join(" "), tone: "neg" }, { label: "Same result", value: same ? "yes" : "no", tone: "goal" }]}
      say={same ? "Here the order makes no difference. That is the exception." : "The same two moves in the other order end somewhere else. For matrices, A × B and B × A are different things."}
    >
      <Wide>
        <div className="flex items-center gap-3 text-lg">
          <div className="w-20"><Cells label="Second move" m={A} max={2} size={48} /></div>×<div className="w-20"><Cells label="First move" m={B} max={2} size={48} /></div>=<div className="w-20"><Cells label="Both in one" m={AB} max={2} size={48} mark={() => true} /></div>
        </div>
      </Wide>
      <Wide><Choice label="First move (the right-hand matrix)" value={p.first} options={MOVE_NAMES} onChange={(first) => set({ first })} /></Wide>
      <Wide><Choice label="Second move (the left-hand matrix)" value={p.then} options={MOVE_NAMES} onChange={(then) => set({ then })} /></Wide>
    </Bench>
  );
}

export function Undo() {
  const [p, set] = useParams({ squash: 0.5, error: 0.02 });
  const M = [[1, p.squash], [p.squash, 1]];
  const { moved, back, miss } = useMemo(() => thereAndBack([[1, p.squash], [p.squash, 1]], p.error), [p.squash, p.error]);
  const undo = inverse2(M);
  const view = { x: [-1.2, 4.2] as [number, number], y: [-1.2, 4.2] as [number, number], w: 300, h: 300, axes: false };
  return (
    <Bench p={p}
      stage={
        <div className="grid grid-cols-2 gap-3">
          <Plot {...view} label="The letter after the matrix"><Curve pts={LETTER.map(at)} color={C.soft} dash="3 4" /><Curve pts={moved.map(at)} color={C.pos} width={3} /><Note x={-1} y={3.8} color={C.pos}>moved</Note></Plot>
          <Plot {...view} label="The letter after undoing"><Curve pts={LETTER.map(at)} color={C.soft} dash="3 4" />{back ? <Curve pts={back.map(at)} color={C.goal} width={3} /> : <Note x={-0.9} y={1.5}>no way back</Note>}<Note x={-1} y={3.8} color={C.goal}>undone</Note></Plot>
        </div>
      }
      readout={[{ label: "Determinant", value: fmt(det2(M), 3), tone: "pos" }, { label: "Rank", value: rank2(M) }, { label: "Average error after undoing", value: back ? fmt(miss, 3) : "no way back", tone: "goal" }]}
      say={!back ? "Both columns are the same now, so the plane was pressed onto one line. Many points landed on the same spot, and nobody can tell them apart again." : p.squash > 0.85 ? "There is still an inverse, but it has very large numbers in it, and they blow up the smallest error." : "The inverse brings the letter back, almost exactly."}
    >
      <Slider label="How far the plane is squashed" min={0} max={1} step={0.05} value={p.squash} onChange={(squash) => set({ squash })} />
      <Slider label="Small errors on the way" min={0} max={0.1} step={0.01} value={p.error} onChange={(error) => set({ error })} />
      <Wide><div className="flex flex-wrap items-center gap-4"><div className="w-28"><Cells label="The matrix" m={M} max={2} digits={2} size={52} /></div>undone by{undo ? <div className="w-28"><Cells label="Its inverse" m={undo} max={4} digits={2} size={52} /></div> : <b>nothing</b>}</div></Wide>
    </Bench>
  );
}

export function Layers() {
  const [p, set] = useParams({ picture: "ring" as string, keep: 2 });
  const { M, parts, whole } = useMemo(() => { const M = tile(p.picture), parts = singular(M, 24); return { M, parts, whole: sum(M.flat().map((v) => v * v)) }; }, [p.picture]);
  const copy = putTogether(parts.slice(0, p.keep));
  const kept = sum(parts.slice(0, p.keep).map((s) => s.value ** 2)) / whole, numbers = p.keep * 49;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3"><figure><Pixels m={M} label="The original table as a picture" /><figcaption className="mt-1 text-sm text-bench-soft">Original: 576 numbers</figcaption></figure><figure><Pixels m={copy} label="The copy made of a few layers" /><figcaption className="mt-1 text-sm text-goal">Copy: {numbers} numbers</figcaption></figure></div>
          <Plot x={[0, 25]} y={[0, parts[0].value * 1.1]} h={170} xLabel="layer" yLabel="singular value" label="Singular values, largest first">{parts.map((s, i) => <Bar key={i} x={i + 1} width={0.9} y={s.value} color={i < p.keep ? C.goal : C.line} />)}</Plot>
        </div>
      }
      readout={[{ label: "Layers kept", value: p.keep }, { label: "Numbers to store", value: numbers, tone: "neg" }, { label: "Share of the picture kept", value: pct(kept, 1), tone: "goal" }, { label: "Layers that matter at all (rank)", value: parts.filter((s) => s.value > 0).length }]}
      say={numbers >= 576 ? "The copy now takes at least as much room as the original, so nothing is gained." : kept > 0.995 ? "You can hardly see a difference, and it takes far fewer numbers." : p.picture === "noise" ? "Pure chance has no pattern, so every layer matters a little and none can be left out." : "The first layers carry the large shapes. Each further one adds finer detail."}
    >
      <Choice label="Picture" value={p.picture} options={[["checks", "Checks"], ["ring", "Ring"], ["noise", "Noise"]]} onChange={(picture) => set({ picture })} />
      <Slider label="Layers to keep" min={1} max={24} step={1} value={p.keep} onChange={(keep) => set({ keep })} />
    </Bench>
  );
}

/* ------------------------------------------------------------ curvature */
const BENDS: Record<string, { name: string; f: (x: number) => number; d: (x: number) => number; dd: (x: number) => number }> = {
  gentle: { name: "Gentle bowl", f: (x) => 0.25 * x * x, d: (x) => 0.5 * x, dd: () => 0.5 },
  sharp: { name: "Sharp bowl", f: (x) => 2 * x * x, d: (x) => 4 * x, dd: () => 4 },
  wave: { name: "Wave", f: (x) => 1.5 - 1.5 * Math.cos(x), d: (x) => 1.5 * Math.sin(x), dd: (x) => 1.5 * Math.cos(x) },
};
export function Bending() {
  const [p, set] = useParams({ fn: "wave" as string, x: 0.9 });
  const { f, d, dd } = BENDS[p.fn], [y, slope, bend] = [f(p.x), d(p.x), dd(p.x)];
  const jump = Math.abs(bend) > 0.02 ? p.x - slope / bend : NaN;
  return (
    <Bench p={p}
      stage={
        <Plot x={[-3.5, 3.5]} y={[-1, 5]} label="A curve, its tangent and the parabola that hugs it">
          <Curve f={(x) => y + slope * (x - p.x)} color={C.neg} width={1.5} dash="5 5" />
          <Curve f={(x) => y + slope * (x - p.x) + (bend / 2) * (x - p.x) ** 2} color={C.goal} width={2.5} />
          <Curve f={f} width={3} />
          {Math.abs(jump) < 3.5 && <Dot x={jump} y={f(jump)} color={C.pos} r={7} />}
          <Handle x={p.x} y={y} label="Point on the curve" onMove={(q) => set({ x: +q.x.toFixed(2) })} />
          <Note x={-3.4} y={4.6} color={C.neg}>tangent: slope only</Note><Note x={-3.4} y={4.2} color={C.goal}>parabola: slope and bend</Note>
        </Plot>
      }
      readout={[{ label: "Slope", value: fmt(slope), tone: "neg" }, { label: "Second derivative", value: fmt(bend), tone: "goal" }, { label: "Newton's next point", value: Number.isFinite(jump) ? fmt(jump) : "none", tone: "pos" }]}
      say={Math.abs(bend) < 0.05 ? "The curve is straight here for a moment. It neither cups nor arches, so there is no parabola to use." : bend > 0 ? "It bends upwards like a cup, so the parabola has a lowest point, the orange dot. Jumping there is one step of Newton's method." : "It bends downwards like a hill. The parabola now has a highest point, and jumping there would lead you up."}
    >
      <Choice label="Curve" value={p.fn} options={Object.entries(BENDS).map(([k, v]) => [k, v.name] as const)} onChange={(fn) => set({ fn })} />
      <Slider label="Position x" min={-3} max={3} value={p.x} onChange={(x) => set({ x })} />
    </Bench>
  );
}

/* --------------------------------------------------------------- chance */
export function Throws() {
  const [p, set] = useParams({ event: "six" as string, n: 30, seed: 1 });
  const all = useMemo(() => tries(p.event, 3000, p.seed), [p.event, p.seed]);
  const { p: real, name } = EVENTS[p.event], hits = all[p.n - 1];
  const step = Math.max(1, Math.floor(p.n / 300)), top = Math.min(1, real * 2.2 + 0.1);
  return (
    <Bench p={p}
      stage={
        <Plot x={[1, p.n]} y={[0, top]} xLabel="tries" yLabel="share so far" label="The share of tries in which it happened, after each try">
          <Seg a={[1, real]} b={[p.n, real]} color={C.goal} width={2} dash="6 5" />
          <Curve pts={range(Math.floor((p.n - 1) / step) + 1).map((i) => [i * step + 1, all[i * step] / (i * step + 1)])} color={C.pos} />
        </Plot>
      }
      readout={[{ label: "It happened", value: `${hits} of ${p.n}` }, { label: "Share so far", value: pct(hits / p.n, 1), tone: "pos" }, { label: "Probability", value: pct(real, 1), tone: "goal" }]}
      say={p.n < 60 ? `The event is ${name}. With so few tries the share jumps about, and luck decides a lot.` : p.n < 800 ? "The share is calming down, but it is still a little off." : "After many tries the share stays close to the probability. That is what the number means."}
    >
      <Wide><Choice label="Watch for" value={p.event} options={[["six", "A six"], ["even", "An even number"], ["double", "Two sixes with two dice"], ["any", "A six in four throws"]]} onChange={(event) => set({ event })} /></Wide>
      <Slider label="Tries" min={10} max={3000} step={10} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Another series" min={1} max={12} step={1} value={p.seed} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

export function Balance() {
  const [p, set] = useParams({ v0: 2, v1: 4, v2: 4, v3: 5, v4: 10 });
  const v = [p.v0, p.v1, p.v2, p.v3, p.v4], m = mean(v), s = std(v), mid = median(v);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-1, 31]} y={[-1, 6]} h={300} xLabel="value" label="Five values on a line, their mean and their spread">
          <Seg a={[m - s, 0]} b={[m + s, 0]} color={C.neg} width={10} opacity={0.5} />
          <Seg a={[m, -1]} b={[m, 6]} color={C.goal} width={2.5} /><Seg a={[mid, -1]} b={[mid, 6]} color={C.pos} width={2} dash="5 5" />
          {v.map((x, i) => <g key={i}><Seg a={[m, i + 1]} b={[x, i + 1]} color={C.soft} /><Handle x={x} y={i + 1} color={C.ink} r={7} label={`Value ${i + 1}`} onMove={(q) => set({ [`v${i}`]: Math.max(0, Math.min(30, Math.round(q.x))) })} /></g>)}
          <Note x={20} y={5.4} color={C.goal}>mean</Note><Note x={24} y={5.4} color={C.pos}>median</Note><Note x={20} y={-0.7} color={C.neg}>one standard deviation</Note>
        </Plot>
      }
      readout={[{ label: "Mean", value: fmt(m, 2), tone: "goal" }, { label: "Median", value: fmt(mid, 1), tone: "pos" }, { label: "Variance", value: fmt(s * s, 2) }, { label: "Standard deviation", value: fmt(s, 2), tone: "neg" }]}
      say={s < 0.01 ? "All values are equal, so nothing is spread at all." : Math.abs(m - mid) > 1.5 ? "The mean follows the far-away value, the median does not. Report the median if a few values are extreme." : "The mean is where the line would balance. The blue bar reaches one standard deviation to each side."}
    >
      <Wide><p className="text-sm text-bench-soft">Drag the five points, or choose one with the Tab key and move it with the arrow keys.</p></Wide>
      <Wide><Slider label="Move the last value" min={0} max={30} step={1} value={p.v4} onChange={(v4) => set({ v4 })} /></Wide>
    </Bench>
  );
}

export function Counting() {
  const [p, set] = useParams({ kind: "binomial" as string, n: 20, p: 0.3, rate: 3, k: 10 });
  const bin = p.kind === "binomial";
  const chance = bin ? binomial(p.n, p.p) : poisson(p.rate, 40);
  const middle = bin ? p.n * p.p : p.rate, spread = Math.sqrt(bin ? p.n * p.p * (1 - p.p) : p.rate);
  const most = bin ? p.n : 40, right = Math.min(most, Math.max(10, Math.ceil(middle + 5 * spread)));
  const tail = Math.max(0, 1 - sum(chance.slice(0, p.k)));
  return (
    <Bench p={p}
      stage={
        <Plot x={[-0.7, right + 0.7]} y={[0, Math.max(...chance) * 1.15]} xLabel={bin ? "successes" : "events in one hour"} yLabel="probability" label="The probability of every count">
          {chance.slice(0, right + 1).map((v, k) => <Bar key={k} x={k} width={0.9} y={v} color={k >= p.k ? C.pos : C.neg} />)}
          <Seg a={[middle, 0]} b={[middle, 1]} color={C.goal} width={2} dash="5 5" />
        </Plot>
      }
      readout={[{ label: "Mean", value: fmt(middle), tone: "goal" }, { label: "Standard deviation", value: fmt(spread), tone: "neg" }, { label: `Chance of ${p.k} or more`, value: tail < 0.0005 ? "below 0.1%" : pct(tail, 1), tone: "pos" }]}
      say={bin ? "Binomial: a fixed number of tries, each with the same chance. The bars show how many of them succeed." : "Poisson: events come at random, at a steady average rate. There is no fixed number of tries and no upper limit."}
    >
      <Wide><Choice label="Count" value={p.kind} options={[["binomial", "Successes in n tries (binomial)"], ["poisson", "Events in an hour (Poisson)"]]} onChange={(kind) => set({ kind })} /></Wide>
      {bin ? <><Slider label="Number of tries n" min={1} max={100} step={1} value={p.n} onChange={(n) => set({ n })} /><Slider label="Chance of each" min={0.01} max={0.99} value={p.p} show={(v) => pct(v)} onChange={(v) => set({ p: v })} /></> : <Slider label="Average per hour" min={0.5} max={15} step={0.5} value={p.rate} onChange={(rate) => set({ rate })} />}
      <Slider label="Colour from this count on" min={0} max={40} step={1} value={p.k} onChange={(k) => set({ k })} />
    </Bench>
  );
}

export function Together() {
  const [p, set] = useParams({ shape: "line" as string, strength: 0.9, without: false });
  const all = useMemo(() => pairs(p.shape, p.strength), [p.shape, p.strength]);
  const pts = p.shape === "stray" && p.without ? all.slice(1) : all;
  const [x, y] = [pts.map((q) => q[0]), pts.map((q) => q[1])], r = correlation(x, y), slope = covariance(x, y) / std(x) ** 2;
  return (
    <Bench p={p}
      stage={
        <Plot x={[-4.8, 4.8]} y={[-4.2, 4.8]} label="Pairs of values and the straight line that fits them best">
          {pts.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={4} color={C.pos} opacity={0.85} />)}
          <Curve f={(v) => mean(y) + slope * (v - mean(x))} color={C.goal} width={2} />
        </Plot>
      }
      readout={[{ label: "Correlation", value: fmt(r), tone: "goal" }, { label: "Covariance", value: fmt(covariance(x, y)), tone: "neg" }]}
      say={p.shape === "curve" ? "y depends on x almost completely, yet the correlation is about zero. It only sees straight lines." : p.shape === "stray" ? (p.without ? "Without the one stray point, nothing is left." : "One point far away creates the whole correlation. Always look at the picture.") : Math.abs(r) > 0.75 ? "The points lie close to a line. If you know one value, you can guess the other well." : Math.abs(r) < 0.15 ? "Knowing x tells you nothing about y." : "There is a tendency, but single points are often far from the line."}
    >
      <Wide><Choice label="Shape" value={p.shape} options={[["line", "Along a line"], ["curve", "Along a curve"], ["stray", "One stray point"]]} onChange={(shape) => set({ shape })} /></Wide>
      {p.shape === "line" && <Wide><Slider label="How strongly they are tied" min={-0.95} max={0.95} step={0.05} value={p.strength} onChange={(strength) => set({ strength })} /></Wide>}
      {p.shape === "stray" && <Toggle label="Leave out the stray point" on={p.without} onChange={(without) => set({ without })} />}
    </Bench>
  );
}

/* ----------------------------------------------------------- statistics */
export function FitBell() {
  const [p, set] = useParams({ mu: 160, sd: 6 });
  const best = { mu: mean(HEIGHTS), sd: std(HEIGHTS) };
  const bell = (x: number, mu: number, sd: number) => Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
  const now = logLikelihood(HEIGHTS, p.mu, p.sd), top = logLikelihood(HEIGHTS, best.mu, best.sd);
  return (
    <Bench p={p}
      stage={
        <Plot x={[145, 190]} y={[0, 0.14]} xLabel="height in cm" yLabel="how likely" label="Six measured heights and a bell curve over them">
          <Curve f={(x) => bell(x, p.mu, p.sd)} color={C.neg} width={3} n={200} />
          {HEIGHTS.map((h) => <g key={h}><Seg a={[h, 0]} b={[h, bell(h, p.mu, p.sd)]} color={C.pos} width={3} /><Dot x={h} y={0} color={C.pos} r={6} /></g>)}
        </Plot>
      }
      readout={[{ label: "Log-likelihood", value: fmt(now), tone: "goal" }, { label: "Best possible", value: fmt(top) }, { label: "Below the best by", value: fmt(top - now), tone: "pos" }]}
      say={top - now < 0.02 ? "This is the maximum. The best middle is the mean of the six heights, and the best width is their standard deviation." : p.sd < 4 ? "The bell is so narrow that heights at the edge would be nearly impossible. Those few spoil the total." : p.sd > 10 ? "The bell is so wide that it wastes its height on values nobody measured." : "The orange lines show how likely each height is under this bell. Move the bell until they are high together."}
    >
      <Slider label="Middle of the bell" min={150} max={185} step={0.5} value={p.mu} show={(v) => `${v} cm`} onChange={(mu) => set({ mu })} />
      <Slider label="Width of the bell" min={2} max={20} step={0.5} value={p.sd} show={(v) => `${v} cm`} onChange={(sd) => set({ sd })} />
    </Bench>
  );
}

export function Shuffled() {
  const [p, set] = useParams({ effect: 5, n: 20, seed: 1 });
  const { a, b, test } = useMemo(() => { const [a, b] = twoGroups(p.effect, p.n, p.seed); return { a, b, test: mixUp(a, b) }; }, [p.effect, p.n, p.seed]);
  const width = 1, half = 15, bins = range(2 * half + 1).map((i) => i - half);
  const share = bins.map((v) => test.byLuck.filter((d) => Math.round(d / width) === v).length / test.byLuck.length);
  const far = Math.abs(test.seen);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-half - 0.5, half + 0.5]} y={[0, Math.max(...share) * 1.2]} xLabel="difference between the groups" yLabel="share of shuffles" label="Differences that appear when people are assigned by chance">
          {bins.map((v, i) => <Bar key={v} x={v} width={0.92} y={share[i]} color={Math.abs(v) >= far ? C.pos : C.neg} />)}
          <Seg a={[test.seen, 0]} b={[test.seen, 1]} color={C.goal} width={3} />
          <Note x={test.seen} y={Math.max(...share) * 1.1} dx={test.seen > 7 ? -8 : 8} anchor={test.seen > 7 ? "end" : "start"} color={C.goal}>measured</Note>
        </Plot>
      }
      readout={[{ label: "Old method, average", value: fmt(mean(a), 1), tone: "neg" }, { label: "New method, average", value: fmt(mean(b), 1), tone: "pos" }, { label: "Difference", value: fmt(test.seen, 1), tone: "goal" }, { label: "p-value", value: test.p < 0.0005 ? "below 0.001" : test.p.toFixed(3) }]}
      say={test.p < 0.05 ? "Shuffling rarely gives a difference this large. Luck alone is a poor explanation." : p.effect > 0 ? "The new method really is better, but this experiment cannot tell it from luck. That is a missed effect, not proof that there is none." : "The new method does nothing, and the test agrees: luck explains this difference well."}
    >
      <Slider label="How much better the new method really is" min={0} max={15} step={1} value={p.effect} show={(v) => `${v} points`} onChange={(effect) => set({ effect })} />
      <Slider label="People in each group" min={5} max={150} step={5} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Repeat with other people" min={1} max={20} step={1} value={p.seed} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

/* ---------------------------------------------------------- information */
const SKY = ["Sun", "Cloud", "Rain", "Snow"];
export function Codes() {
  const [p, set] = useParams({ p0: 8, p1: 4, p2: 2, p3: 2 });
  const raw = [p.p0, p.p1, p.p2, p.p3], total = sum(raw) || 1, share = raw.map((v) => v / total);
  const codes = shortCodes(share), average = sum(share.map((v, i) => v * codes[i].length)), H = entropy(share);
  return (
    <Bench p={p}
      stage={
        <div className="overflow-x-auto rounded-lg bg-bench-deep p-4">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="text-bench-soft"><tr>{["Weather", "How often", "Surprise", "Shortest code"].map((h) => <th key={h} className="py-1.5 pr-3 font-normal">{h}</th>)}</tr></thead>
            <tbody>{SKY.map((s, i) => <tr key={s} className="border-t border-bench-line"><td className="py-2 pr-3 font-semibold">{s}</td><td className="pr-3">{pct(share[i], 1)}</td><td className="pr-3 text-pos">{share[i] ? `${fmt(-Math.log2(share[i]))} bits` : "never happens"}</td><td className="font-mono text-base text-goal">{codes[i] || "–"}</td></tr>)}</tbody>
          </table>
        </div>
      }
      readout={[{ label: "Entropy", value: `${fmt(H)} bits`, tone: "pos" }, { label: "Average length of the codes", value: `${fmt(average)} bits`, tone: "goal" }, { label: "If all codes had two digits", value: "2 bits" }]}
      say={H < 0.01 ? "It is always the same, so a message about it tells you nothing." : H > 1.99 ? "All four are equally likely. This is the most uncertain weather there can be, and no code beats two digits." : average - H < 0.005 ? "Every chance is a half, a quarter or an eighth, so the codes reach the entropy exactly." : "Frequent weather gets a short code. The average can come close to the entropy, but never below it."}
    >
      {SKY.map((n, i) => <Slider key={n} label={`${n}: share of days`} min={0} max={16} step={1} value={raw[i]} show={() => pct(share[i])} onChange={(v) => set({ [`p${i}`]: v })} />)}
    </Bench>
  );
}

/* --------------------------------------------------------- optimization */
export function Budget() {
  const [p, set] = useParams({ budget: 4, price: 0 });
  const [x, y] = bestAt(p.price), spent = x + y, right = rightPrice(p.budget), [bx, by] = bestAt(right);
  const over = spent - p.budget;
  return (
    <Bench p={p}
      stage={
        <Plot x={[-0.5, 6.5]} y={[-0.5, 5.5]} w={600} h={524} xLabel="money for adverts" yLabel="money for quality" label="Circles of equal cost and the budget line">
          {[0.7, 1.4, 2.1, 2.8, 3.5].map((r) => <Curve key={r} pts={range(73).map((i) => [WISH[0] + r * Math.cos((i * Math.PI) / 36), WISH[1] + r * Math.sin((i * Math.PI) / 36)] as [number, number])} color={C.line} width={1.5} />)}
          <Seg a={[p.budget + 1, -1]} b={[-1, p.budget + 1]} color={C.neg} width={3} /><Note x={0.1} y={p.budget} dx={8} dy={4} color={C.neg}>the budget</Note>
          <Seg a={at(WISH)} b={[x, y]} color={C.pos} width={2} dash="4 5" />
          <Dot x={WISH[0]} y={WISH[1]} color={C.soft} /><Note x={WISH[0]} y={WISH[1]} dx={9} dy={-8} color={C.soft}>best without a budget</Note>
          <Dot x={bx} y={by} r={12} color="none" ring={C.goal} /><Dot x={x} y={y} r={7} color={C.pos} />
        </Plot>
      }
      readout={[{ label: "Cost", value: fmt(regret(x, y)), tone: "pos" }, { label: "Spent", value: fmt(spent) }, { label: "Over the budget by", value: over > 0.005 ? fmt(over) : "0", tone: "neg" }, { label: "The right price", value: fmt(right), tone: "goal" }]}
      say={Math.abs(over) < 0.06 ? "Exactly on the line, at the point where it touches the smallest possible circle. This is the best you can do with this money." : over > 0 ? "Too expensive. Raise the price of spending until the point comes back to the line." : "You stay within the budget and leave money unused, so the cost is higher than necessary."}
    >
      <Slider label="Budget" min={2} max={7} step={0.5} value={p.budget} onChange={(budget) => set({ budget })} />
      <Slider label="Price for every unit spent (λ)" min={0} max={6} step={0.1} value={p.price} onChange={(price) => set({ price })} />
    </Bench>
  );
}
