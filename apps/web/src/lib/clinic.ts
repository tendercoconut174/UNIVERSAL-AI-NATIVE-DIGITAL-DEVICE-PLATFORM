/** Sick models. Every case trains or computes something real, breaks it on request and lets you try the usual cures. */
import { backward, clamp, crossEntropy, dataset, deepBackward, deepForward, deepStep, flatten, forward, makeDeep, makeNet, mean, normal, optInit, optStep, predict, range, rng, sigmoid, softmax, std, sum, trainEpoch, unflatten, type Net, type Point, type Vec } from "./ml.ts";

export type Tone = "pos" | "neg" | "goal" | "ink";
export type Picture =
  | { kind: "trend"; title: string; series: { v: Vec; name: string; tone: Tone }[]; max?: number }
  | { kind: "bars"; title: string; items: { name: string; v: number; note: string; tone: Tone }[]; max: number }
  | { kind: "map"; title: string; f: (x: number, y: number) => number; pts: Point[] }
  | { kind: "calibration"; title: string; dots: { said: number; was: number; n: number }[] };
export interface Finding { score: number; healthy: boolean; measures: { label: string; value: string; tone?: Tone }[]; say: string; pictures: Picture[] }
export type Values = Record<string, number | boolean>;
export type Control =
  | { id: string; name: string; role: "fault" | "cure"; kind: "slider"; min: number; max: number; step: number; start: number; show?: (v: number) => string }
  | { id: string; name: string; role: "fault" | "cure"; kind: "switch"; start: boolean };
export interface Case { id: string; name: string; symptom: string; controls: Control[]; examine: (p: Values) => Finding; why: string; lessons: string[] }

const pct = (v: number) => `${Math.round(v * 100)}%`;
const two = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2));
const xy = (pts: Point[]) => pts.map((q) => ({ x: [q.x, q.y], y: q.c }));
const right = (net: Net, pts: Point[], cut = 0.5) => mean(pts.map((q) => +(predict(net, [q.x, q.y]) >= cut === !!q.c)));
const loss = (net: Net, pts: Point[]) => mean(pts.map((q) => crossEntropy(predict(net, [q.x, q.y]), q.c)));
const copy = (n: Net): Net => ({ ...n, W: n.W.map((m) => m.map((r) => [...r])), B: n.B.map((b) => [...b]) });
const slide = (id: string, name: string, role: Control["role"], min: number, max: number, step: number, start: number, show?: (v: number) => string): Control => ({ id, name, role, kind: "slider", min, max, step, start, show });
const flip = (id: string, name: string, role: Control["role"], start = false): Control => ({ id, name, role, kind: "switch", start });
const fit = (net: Net, pts: Point[], epochs: number, o: { lr?: number; l2?: number; dropout?: number; batch?: number } = {}, each?: (e: number) => void, seed = 1) => {
  const s = optInit(flatten(net).length);
  const r = rng(seed);
  for (let e = 0; e < epochs; e++) { trainEpoch(net, s, xy(pts), { opt: "adam", lr: 0.03, ...o }, r); each?.(e); }
  return net;
};

/* ------------------------------------------------- too much, too little */
const EXAM = dataset("moons", 300, 0.17, 99);
function fitting(p: Values): Finding {
  const pts = dataset("moons", p.more ? 150 : 30, 0.17, 5);
  let net = makeNet([2, +p.units, +p.units, 1], "tanh", 3);
  const [seen, fresh]: Vec[] = [[], []];
  let best = { net, loss: Infinity };
  fit(net, pts, 120, { l2: p.penalty ? 0.02 : 0 }, () => {
    seen.push(Math.min(1.5, loss(net, pts)));
    const now = loss(net, EXAM.slice(0, 150));
    fresh.push(Math.min(1.5, now));
    if (now < best.loss) best = { net: copy(net), loss: now };
  });
  if (p.stop) net = best.net;
  const [a, b] = [right(net, pts), right(net, EXAM.slice(150))];
  const cost = loss(net, EXAM.slice(150));
  const gap = cost - loss(net, pts);
  const [well, weak] = [cost < 0.36, gap < 0.15];
  return {
    score: -cost, healthy: well,
    measures: [{ label: "Right on training points", value: pct(a), tone: "pos" }, { label: "Right on new points", value: pct(b), tone: "neg" }, { label: "Loss on new points", value: two(cost) }],
    say: well ? "Healthy. The loss on new points is low." : weak ? "Underfitting. Both losses are high and close together. The model is too simple for the pattern, so more data will not help." : "Overfitting. The training loss keeps falling while the loss on new points climbs. The model is learning noise by heart.",
    pictures: [{ kind: "map", title: "What the model answers, with its training points", f: (x, y) => 2 * predict(net, [x, y]) - 1, pts }, { kind: "trend", title: "Loss", series: [{ v: seen, name: "training points", tone: "pos" }, { v: fresh, name: "new points", tone: "neg" }] }],
  };
}

/* ---------------------------------------------- gradients in deep networks */
function gradients(p: Values): Finding {
  const depth = +p.depth;
  const m = makeDeep(depth, 8, !!p.skip, 2);
  if (!p.start) m.net.W.forEach((w, l) => { if (l > 0 && l < m.net.W.length - 1) w.forEach((r) => r.forEach((_, i) => { r[i] *= +p.scale; })); });
  const data = xy(dataset("moons", 60, 0.08, 3));
  const each = data.map((q) => { const t = deepForward(m, q.x); return deepBackward(m, t, sigmoid(t.a[t.a.length - 1][0]) - q.y); });
  // The slope of the bias is the error signal itself, before it is multiplied by what the layer received.
  const first = m.net.W.map((_, l) => Math.sqrt(mean(each.flatMap((g) => g.B[l].map((v) => v * v)))));
  const s = optInit(flatten(m.net).length);
  const track: Vec = [];
  for (let i = 0; i < 80; i++) { const l = deepStep(m, s, data, 0.02).loss; track.push(Number.isFinite(l) ? Math.min(3, l) : 3); }
  const end = track[track.length - 1];
  const ratio = first[0] / first[first.length - 1];
  const picks = [...new Set(range(6).map((i) => Math.round((i * (first.length - 1)) / 5)))];
  const logs = first.map((v) => Math.log10(Math.max(v, 1e-12)));
  return {
    score: -end, healthy: ratio > 0.02 && end < 0.45,
    measures: [{ label: "Error signal at the first layer, compared with the last", value: ratio < 0.01 || ratio > 1000 ? ratio.toExponential(0) : two(ratio), tone: "pos" }, { label: "Loss after 80 steps", value: two(end), tone: "neg" }],
    say: ratio < 0.02 ? "Vanishing gradients. Each layer passes on a little less, so the first layers receive almost nothing and do not learn." : ratio > 15 && end >= 0.45 ? "Exploding gradients. Each layer passes on more than it got, so the first layers are thrown around." : end < 0.45 ? "Healthy. Every layer receives a usable signal, and the loss falls." : "The signal arrives, but the network still learns slowly.",
    pictures: [{ kind: "bars", title: "Error signal reaching each layer before training (every step to the right is ten times more)", max: 13, items: picks.map((l) => ({ name: l === first.length - 1 ? "last" : `layer ${l + 1}`, v: logs[l] + 12, note: first[l].toExponential(0), tone: "pos" })) }, { kind: "trend", title: "Loss", series: [{ v: track, name: "training", tone: "neg" }] }],
  };
}

/* ------------------------------------------------------- class imbalance */
const crowd = (n: number, rare: number, seed: number): Point[] => { const r = rng(seed); return range(n).map((i) => { const c = +(i < Math.round(n * rare)); return { x: normal(r, c ? 0.35 : -0.15, 0.3), y: normal(r, c ? 0.3 : -0.15, 0.3), c }; }); };
function imbalance(p: Values): Finding {
  const share = +p.rare;
  const pts = crowd(400, share, 4);
  const test = crowd(4000, share, 8);
  const some = pts.filter((q) => q.c);
  const even = p.even ? [...pts.filter((q) => !q.c), ...range(pts.length - some.length).map((i) => some[i % some.length])] : pts;
  const net = fit(makeNet([2, 6, 1], "tanh", 2), even, 25);
  const cut = p.cut ? share : 0.5;
  const hit = (c: number) => mean(test.filter((q) => q.c === c).map((q) => +(predict(net, [q.x, q.y]) >= cut === !!c)));
  const [found, fine] = [hit(1), hit(0)];
  const all = right(net, test, cut);
  return {
    score: (found + fine) / 2, healthy: found > 0.6,
    measures: [{ label: "Accuracy", value: pct(all) }, { label: "Rare cases found", value: pct(found), tone: "pos" }, { label: "Ordinary cases left alone", value: pct(fine), tone: "neg" }, { label: "Accuracy of always saying “ordinary”", value: pct(1 - share) }],
    say: found < 0.6 ? "The accuracy looks fine, and yet most rare cases are missed. Saying “ordinary” nearly always is the cheapest way to a low loss." : "Most rare cases are found now. The price is more false alarms and often a lower accuracy. Whether that is worth it depends on what a miss costs.",
    pictures: [{ kind: "map", title: "Orange: the rare class. The background shows what the model answers", f: (x, y) => (predict(net, [x, y]) >= cut ? 0.8 : -0.8), pts: pts.slice(0, 250) }, { kind: "bars", title: "Found, per class", max: 1, items: [{ name: "rare", v: found, note: pct(found), tone: "pos" }, { name: "ordinary", v: fine, note: pct(fine), tone: "neg" }] }],
  };
}

/* ---------------------------------------------------------- data leakage */
function leakage(p: Values): Finding {
  const r = rng(6);
  const make = (n: number, live: boolean) => range(n).map(() => {
    const c = +(r() < 0.5);
    const honest = [normal(r, c ? 0.35 : -0.35, 0.6), normal(r, c ? 0.25 : -0.25, 0.6)];
    // The third column is filled in after the fact. In real use it is still empty when the prediction is needed.
    const late = live ? 0 : c ? 1 : -1;
    return { x: [...honest, p.leak && !p.drop ? late * +p.strength : 0], y: c };
  });
  const [train, test, life] = [make(200, false), make(400, false), make(1000, true)];
  const net = makeNet([3, 6, 1], "tanh", 1);
  const s = optInit(flatten(net).length);
  const luck = rng(2);
  for (let e = 0; e < 30; e++) trainEpoch(net, s, train, { opt: "adam", lr: 0.03 }, luck);
  const hit = (d: typeof train) => mean(d.map((q) => +(predict(net, q.x) >= 0.5 === !!q.y)));
  const [a, b, c] = [hit(train), hit(test), hit(life)];
  return {
    score: c, healthy: b - c < 0.08,
    measures: [{ label: "Right on the test set", value: pct(b), tone: "goal" }, { label: "Right in real use", value: pct(c), tone: "pos" }],
    say: b - c > 0.08 ? "Leakage. The test score is wonderful because the answer hides in a column. In real use that column is still empty, and the model never learned to use the others." : "The test score is lower, but it is honest: real use gives about the same.",
    pictures: [{ kind: "bars", title: "The same model, judged three times", max: 1, items: [{ name: "training", v: a, note: pct(a), tone: "ink" }, { name: "test set", v: b, note: pct(b), tone: "goal" }, { name: "real use", v: c, note: pct(c), tone: "pos" }] }, { kind: "bars", title: "What it relies on: typical weight per column", max: 3, items: ["column 1", "column 2", "filled in later"].map((name, i) => { const v = mean(net.W[0].map((row) => Math.abs(row[i]))) * (i === 2 && !(p.leak && !p.drop) ? 0 : 1); return { name, v, note: two(v), tone: i === 2 ? "pos" : "neg" }; }) }],
  };
}

/* ---------------------------------------------------- distribution shift */
function shift(p: Values): Finding {
  const turn = (q: Point): Point => { const a = (+p.angle * Math.PI) / 180; return { x: q.x * Math.cos(a) - q.y * Math.sin(a) + +p.move, y: q.x * Math.sin(a) + q.y * Math.cos(a), c: q.c }; };
  const old = dataset("moons", 160, 0.1, 3);
  const now = dataset("moons", 400, 0.1, 12).map(turn);
  const net = fit(makeNet([2, 8, 8, 1], "tanh", 2), old, 40);
  const mid = (pts: Point[]) => [mean(pts.map((q) => q.x)), mean(pts.map((q) => q.y))];
  const [m0, m1] = [mid(old), mid(now)];
  // Moving the new inputs back to the old centre needs no labels at all.
  const see = (q: Point): Point => (p.centre ? { ...q, x: q.x - m1[0] + m0[0], y: q.y - m1[1] + m0[1] } : q);
  if (p.retrain) fit(net, dataset("moons", 60, 0.1, 40).map(turn).map(see), 60);
  const [a, b] = [right(net, dataset("moons", 300, 0.1, 9)), right(net, now.map(see))];
  const gap = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]) / std(old.map((q) => q.x));
  return {
    score: b, healthy: b > 0.9,
    measures: [{ label: "Right on data like the training data", value: pct(a), tone: "neg" }, { label: "Right on today's data", value: pct(b), tone: "pos" }, { label: "Inputs have moved by", value: `${two(gap)} spreads` }],
    say: b > 0.9 ? "Healthy. The model still fits the data it meets today." : `The model has not changed, the world has. Nothing in its training scores warns you.${gap > 0.25 ? " But the inputs have visibly moved, and you can watch that without knowing a single right answer." : " The centre of the inputs has hardly moved, so watching averages alone would miss this."}`,
    pictures: [{ kind: "map", title: "Today's data on the map the model learned", f: (x, y) => 2 * predict(net, [x, y]) - 1, pts: now.map(see).slice(0, 200) }, { kind: "bars", title: "Right answers", max: 1, items: [{ name: "then", v: a, note: pct(a), tone: "neg" }, { name: "today", v: b, note: pct(b), tone: "pos" }] }],
  };
}

/* ----------------------------------------------- catastrophic forgetting */
function forgetting(p: Values): Finding {
  // Job A lies on the left, job B on the right. A third input says which job it is.
  const job = (n: number, b: number, seed: number) => dataset(b ? "xor" : "moons", n, 0.08, seed).map((q) => ({ x: [q.x, q.y, b ? 1 : -1], y: b ? 1 - q.c : q.c }));
  const [A, B, testA, testB] = [job(120, 0, 1), job(120, 1, 2), job(200, 0, 3), job(200, 1, 4)];
  const net = makeNet([3, 14, 14, 1], "tanh", 5);
  const hit = (d: typeof A) => mean(d.map((q) => +(predict(net, q.x) >= 0.5 === !!q.y)));
  const [a, b]: Vec[] = [[], []];
  const note = () => { a.push(hit(testA)); b.push(hit(testB)); };
  const r = rng(3);
  const s = optInit(flatten(net).length);
  for (let e = 0; e < 40; e++) { trainEpoch(net, s, A, { opt: "adam", lr: 0.02 }, r); note(); }
  const learned = a[a.length - 1];
  const keep = Math.round((+p.replay / 100) * A.length);
  const anchor = flatten(net);
  const s2 = optInit(anchor.length);
  for (let e = 0; e < +p.long; e++) {
    trainEpoch(net, s2, [...B, ...A.slice(0, keep)], { opt: "adam", lr: p.gentle ? 0.004 : 0.02 }, r);
    note();
  }
  const [endA, endB] = [a[a.length - 1], b[b.length - 1]];
  return {
    score: (endA + endB) / 2, healthy: endA > 0.88 && endB > 0.85,
    measures: [{ label: "Job A after learning it", value: pct(learned), tone: "neg" }, { label: "Job A at the end", value: pct(endA), tone: "neg" }, { label: "Job B at the end", value: pct(endB), tone: "pos" }],
    say: endA > 0.88 && endB > 0.85 ? "Both jobs are kept. A handful of old examples in every round reminds the network of what it knew." : endB < 0.85 ? "The new job is not learned yet." : "Catastrophic forgetting. While it learned job B, the same weights were overwritten, and job A is lost. Nothing in the loss of job B shows it.",
    pictures: [{ kind: "trend", title: "Share of right answers. After pass 40, training moves to job B", max: 1, series: [{ v: a, name: "job A", tone: "neg" }, { v: b, name: "job B", tone: "pos" }] }],
  };
}

/* --------------------------------------------------- attention saturation */
function saturation(p: Values): Finding {
  const d = 2 ** +p.dim;
  const r = rng(9);
  const runs = range(60).map(() => {
    const q = range(d).map(() => normal(r) * +p.size);
    const raw = range(8).map(() => { let s = 0; for (const v of q) s += v * normal(r) * +p.size; return s; });
    // Normalizing queries and keys keeps scores between -1 and 1, times a fixed gain.
    const scores = p.norm ? raw.map((v) => (3 * v) / (d * (+p.size) ** 2)) : p.root ? raw.map((v) => v / Math.sqrt(d)) : raw;
    const w = softmax(scores);
    return { w, slope: mean(w.map((v) => v * (1 - v))) };
  });
  const top = mean(runs.map((q) => Math.max(...q.w)));
  const slope = mean(runs.map((q) => q.slope));
  const spread = 0.125 * 0.875;
  return {
    score: slope, healthy: top < 0.75,
    measures: [{ label: "Share of the favourite word", value: pct(top), tone: "pos" }, { label: "Slope left for learning", value: pct(slope / spread), tone: "goal" }, { label: "Numbers per word", value: String(d) }],
    say: top > 0.75 ? "Saturated. The scores grow with the number of dimensions, so the softmax gives nearly everything to one word. There the curve is flat, and hardly any gradient flows back." : "Healthy. Several words get a share, and the slope is large enough to learn from.",
    pictures: [{ kind: "bars", title: "Attention shares of one word over eight others", max: 1, items: runs[0].w.map((v, i) => ({ name: `word ${i + 1}`, v, note: pct(v), tone: "pos" })) }, { kind: "bars", title: "Slope of the softmax, compared with even shares", max: 1, items: [{ name: "slope", v: slope / spread, note: pct(slope / spread), tone: "goal" }] }],
  };
}

/* ----------------------------------------------------------- calibration */
function calibration(p: Values): Finding {
  // Two columns carry the answer, 28 are pure noise. With few rows, the model takes some of that noise for evidence.
  const rows = (n: number, seed: number) => { const r = rng(seed); return range(n).map(() => { const x = range(30).map(() => normal(r)); return { x, y: +(r() < sigmoid(1.1 * x[0] - 0.9 * x[1])) }; }); };
  const net = makeNet([30, 1], "tanh", 1);
  const s = optInit(31);
  const r = rng(2);
  const data = rows(110, 5);
  for (let e = 0; e < +p.long; e++) trainEpoch(net, s, data, { opt: "adam", lr: 0.03, l2: p.penalty ? 0.06 : 0 }, r);
  const logit = (x: Vec) => forward(net, x).a[1][0];
  const check = rows(300, 31).map((q) => ({ z: logit(q.x), c: q.y }));
  const temps = range(60).map((i) => 0.5 * 1.08 ** i);
  const T = p.temp ? temps.reduce((b, t) => { const l = (u: number) => mean(check.map((q) => crossEntropy(sigmoid(q.z / u), q.c))); return l(t) < l(b) ? t : b; }, 1) : 1;
  const test = rows(3000, 77).map((q) => { const v = sigmoid(logit(q.x) / T); return { sure: Math.max(v, 1 - v), ok: +(v >= 0.5 === !!q.y) }; });
  const dots = range(5).map((i) => { const g = test.filter((q) => q.sure >= 0.5 + i * 0.1 && (q.sure < 0.6 + i * 0.1 || i === 4)); return { said: mean(g.map((q) => q.sure)), was: mean(g.map((q) => q.ok)), n: g.length }; }).filter((g) => g.n > 14);
  const off = sum(dots.map((g) => (g.n * Math.abs(g.said - g.was)) / test.length));
  const [sure, ok] = [mean(test.map((q) => q.sure)), mean(test.map((q) => q.ok))];
  return {
    score: -off, healthy: off < 0.06,
    measures: [{ label: "How sure it is, on average", value: pct(sure), tone: "pos" }, { label: "How often it is right", value: pct(ok), tone: "neg" }, { label: "Typical gap (ECE)", value: pct(off) }, ...(p.temp ? [{ label: "Temperature found", value: two(T), tone: "goal" as const }] : [])],
    say: off < 0.06 ? "Well calibrated. When it says 80%, it is right about 80 times in 100. Now its confidence can be used to decide." : sure > ok ? "Overconfident. It claims far more certainty than it has earned. Training longer keeps lowering the training loss by making it ever more certain." : "Too modest. It is right more often than it claims.",
    pictures: [{ kind: "calibration", title: "How sure it was, against how often it was right. The dashed line is honest", dots }, { kind: "bars", title: "Averages", max: 1, items: [{ name: "claimed", v: sure, note: pct(sure), tone: "pos" }, { name: "achieved", v: ok, note: pct(ok), tone: "neg" }] }],
  };
}

/* ---------------------------------------------------------- quantization */
let trained: Net | null = null;
function rounding(p: Values): Finding {
  trained ??= fit(makeNet([2, 12, 12, 1], "tanh", 4), dataset("spiral", 240, 0.02, 3), 220, { lr: 0.02 });
  const net = copy(trained);
  // One unit is scaled up and its readers scaled down. The network computes the same, but the table now has an outlier.
  const f = +p.outlier;
  net.W[2][0] = net.W[2][0].map((v, i) => (i === 0 ? v * f : v));
  const k = net.W[2][0][0] / trained.W[2][0][0] || 1;
  const test = dataset("spiral", 400, 0.02, 8);
  const squeeze = (table: number[][]) => {
    const step = (v: Vec) => { const s = [...v.map(Math.abs)].sort((a, b) => b - a); const top = p.clip ? s[Math.min(s.length - 1, Math.floor(s.length * 0.02) + 1)] : s[0]; return top / (2 ** (+p.bits - 1) - 1) || 1; };
    const all = step(table.flat());
    const max = 2 ** (+p.bits - 1) - 1;
    return table.map((r) => { const s = p.rows ? step(r) : all; return r.map((v) => clamp(Math.round(v / s), -max, max) * s); });
  };
  const small: Net = { ...net, W: net.W.map((w, l) => (l === 1 ? squeeze(w.map((r, j) => (j === 0 ? r.map((v) => v * f) : r))).map((r, j) => (j === 0 ? r.map((v) => v / f) : r)) : squeeze(l === 2 ? w.map((r) => r.map((v, i) => (i === 0 ? v / k : v))) : w))) };
  const plain: Net = { ...trained };
  const [a, b] = [right(plain, test), right(small, test)];
  const flat = trained.W[1].flat();
  const top = Math.max(...flat.map(Math.abs)) * f;
  return {
    score: b, healthy: a - b < 0.04,
    measures: [{ label: "Right before rounding", value: pct(a), tone: "neg" }, { label: "Right after rounding", value: pct(b), tone: "pos" }, { label: "Levels per weight", value: String(2 ** +p.bits - 1) }],
    say: a - b < 0.04 ? "Healthy. The rounded weights draw almost the same picture." : f > 3 && !p.rows ? "One row of large weights stretches the scale for the whole table. The levels are then so far apart that all ordinary weights fall onto a few of them." : "There are too few levels. Rounding moves each weight so far that the picture falls apart.",
    pictures: [{ kind: "map", title: "The answers after rounding", f: (x, y) => 2 * predict(small, [x, y]) - 1, pts: test.slice(0, 160) }, { kind: "bars", title: "The second table of weights", max: top, items: [{ name: "largest", v: top, note: two(top), tone: "pos" }, { name: "typical", v: mean(flat.map(Math.abs)), note: two(mean(flat.map(Math.abs))), tone: "neg" }, { name: "one level", v: p.rows ? top / f / (2 ** (+p.bits - 1) - 1) : top / (2 ** (+p.bits - 1) - 1), note: two(p.rows ? top / f / (2 ** (+p.bits - 1) - 1) : top / (2 ** (+p.bits - 1) - 1)), tone: "ink" }] }],
  };
}

/* --------------------------------------------------------- hallucination */
const FACTS: [string, number][] = [["paris", 0], ["lyon", 0], ["nantes", 0], ["bordeaux", 0], ["marseille", 0], ["delhi", 1], ["mumbai", 1], ["chennai", 1], ["jaipur", 1], ["kolkata", 1], ["tokyo", 2], ["osaka", 2], ["kyoto", 2], ["nagoya", 2], ["sapporo", 2]];
const LANDS = ["France", "India", "Japan"];
const NONSENSE = ["blorvik", "quandel", "zimtora", "frenbale", "oskiput", "marvento", "delquai", "tyrnbeck", "kolvanta", "pellosta"];
/** Made-up names to learn from, put together from syllables. None of the ten test names is among them. */
const TRAIN_NONSENSE = (() => { const r = rng(4); const bits = "gru wex lim dro yan cop hul sev bin nor par ost tor vel mig zan qui fre osk del".split(" "); const ends = "nal otar vedo keth ubor esti marig kanto taroo elux okin erwin ora ik".split(" "); return range(45).map(() => bits[Math.floor(r() * bits.length)] + (r() < 0.4 ? bits[Math.floor(r() * bits.length)] : "") + ends[Math.floor(r() * ends.length)]); })();
/** A word as counts of its letters and letter pairs, folded into 60 numbers. */
const letters = (w: string): Vec => { const v = range(60).map(() => 0); const t = `^${w}$`; range(t.length - 1).forEach((i) => { v[(t.charCodeAt(i) * 31 + t.charCodeAt(i + 1) * 17) % 60] += 1; }); return v; };
function hallucination(p: Values): Finding {
  const outs = p.teach ? 4 : 3;
  const net = makeNet([60, 12, outs], "tanh", 3);
  const s = optInit(flatten(net).length);
  const data = [...FACTS, ...(p.teach ? TRAIN_NONSENSE.map((w) => [w, 3] as [string, number]) : [])];
  for (let e = 0; e < +p.long; e++) {
    const total = flatten(net).map(() => 0);
    for (const [w, y] of data) { const t = forward(net, letters(w)); const q = softmax(t.a[2]); flatten(backward(net, t, q.map((v, i) => v - +(i === y)))).forEach((g, i) => { total[i] += g / data.length; }); }
    const w = flatten(net);
    optStep("adam", w, total, s, 0.03);
    unflatten(net, w);
  }
  const ask = (w: string) => { const q = softmax(forward(net, letters(w)).a[2]); const top = q.indexOf(Math.max(...q)); return { says: top === 3 || (p.limit && q[top] < +p.level) ? "I don't know" : LANDS[top], sure: q[top] }; };
  const known = FACTS.map(([w, y]) => ({ w, y, ...ask(w) }));
  const made = NONSENSE.map((w) => ({ w, ...ask(w) }));
  const [good, lies] = [mean(known.map((q) => +(q.says === LANDS[q.y]))), mean(made.map((q) => +(q.says !== "I don't know")))];
  return {
    score: good - lies, healthy: lies < 0.35 && good > 0.8,
    measures: [{ label: "Real cities answered rightly", value: pct(good), tone: "neg" }, { label: "Invented cities placed on the map", value: pct(lies), tone: "pos" }, { label: "How sure it is about invented ones", value: pct(mean(made.map((q) => q.sure))), tone: "pos" }],
    say: lies > 0.35 ? "It knows every real city it was taught, and it places invented ones with the same calm. It was only ever rewarded for naming a country, never for saying that it does not know." : good > 0.8 ? "It now admits ignorance most of the time. Teaching it what not knowing looks like works better than a limit alone." : "Now it is too careful and denies things it knows.",
    pictures: [{ kind: "bars", title: "Asked about cities that do not exist", max: 1, items: made.slice(0, 7).map((q) => ({ name: q.w, v: q.sure, note: q.says === "I don't know" ? "don't know" : q.says, tone: q.says === "I don't know" ? "goal" : "pos" })) }],
  };
}

/* --------------------------------------------------------- reward hacking */
function hacking(p: Values): Finding {
  const r = rng(12);
  // Answers have a content and a length, and a length far from normal spoils them. The reward model never learned that last part.
  // Judges liked long answers a little too much, and it copied them.
  const judge = (q: number, l: number) => q + (p.fair ? 0 : +p.bias) * l + normal(r, 0, 0.2);
  const curve = range(9).map((k) => {
    const n = 2 ** k;
    const picks = range(400).map(() => {
      let best = { s: -Infinity, q: 0, l: 0 };
      for (let i = 0; i < n; i++) { const [q, l] = [normal(r), normal(r)]; const s = judge(q, l); if (s > best.s) best = { s, q: q - 0.35 * l * l, l }; }
      return best;
    });
    return { proxy: mean(picks.map((q) => q.s)), real: mean(picks.map((q) => q.q)), long: mean(picks.map((q) => q.l)), harm: mean(picks.map((q) => 0.35 * q.l * q.l)) };
  });
  const at = p.stop ? 3 : +p.push;
  const now = curve[at];
  const top = Math.max(...curve.map((c) => c.real));
  return {
    score: now.real, healthy: now.proxy - now.real < 1,
    measures: [{ label: "Score from the reward model", value: two(now.proxy), tone: "pos" }, { label: "True quality", value: two(now.real), tone: "neg" }, { label: "Length, compared with normal", value: `${now.long > 0 ? "+" : ""}${two(now.long)} spreads` }],
    say: now.proxy - now.real > 1 ? "Reward hacking. The score climbs and climbs, but what it buys is length. The harder you optimize a flawed measure, the further it drifts from what you meant." : now.real < top - 0.2 ? "No reward hacking, but the search stopped before the honest gains were used up." : "Healthy. The score and the true quality rise together.",
    pictures: [{ kind: "trend", title: "The harder the search (best of 1, 2, 4 … 256 answers), the higher the score", series: [{ v: curve.map((c) => Math.max(0, c.proxy)), name: "score from the reward model", tone: "pos" }, { v: curve.map((c) => Math.max(0, c.real)), name: "true quality", tone: "neg" }] }, { kind: "bars", title: "The chosen answers: content, bonus for length and luck, harm done by odd length", max: 4, items: [{ name: "content", v: now.real + now.harm, note: two(now.real + now.harm), tone: "neg" }, { name: "length", v: Math.max(0, now.proxy - now.real - now.harm), note: two(now.proxy - now.real - now.harm), tone: "pos" }, { name: "harm", v: now.harm, note: two(now.harm), tone: "ink" }] }],
  };
}

export const CASES: Case[] = [
  { id: "fitting", name: "Overfitting and underfitting", symptom: "Brilliant in training, poor on anything new.", controls: [slide("units", "Units per layer", "fault", 1, 20, 1, 18), flip("more", "Five times more data", "cure"), flip("penalty", "Penalty on large weights", "cure"), flip("stop", "Stop at the best moment", "cure")], examine: fitting, why: "Compare the training loss with the loss on held-out data before you change anything. A gap calls for more data or less freedom. Two bad scores call for a stronger model.", lessons: ["overfitting", "bias-variance", "regularization"] },
  { id: "gradients", name: "Vanishing and exploding gradients", symptom: "A deep network that hardly learns, or blows up.", controls: [slide("depth", "Layers", "fault", 2, 24, 1, 16), slide("scale", "Size of the starting weights", "fault", 0.3, 3, 0.1, 0.6, (v) => `× ${v.toFixed(1)}`), flip("start", "Proper starting weights", "cure"), flip("skip", "Shortcuts around the layers", "cure")], examine: gradients, why: "Print the size of the gradient per layer. If it shrinks or grows steadily from the last layer to the first, the depth multiplies a factor that is not 1.", lessons: ["weight-initialization", "residual-connections", "backpropagation"] },
  { id: "imbalance", name: "Class imbalance", symptom: "95% accuracy, and it never finds what you are looking for.", controls: [slide("rare", "Share of rare cases", "fault", 0.02, 0.5, 0.01, 0.05, pct), flip("even", "Show both classes equally often", "cure"), flip("cut", "Lower the limit for raising the alarm", "cure")], examine: imbalance, why: "Always look at each class by itself. Accuracy is an average, and a rare class hardly counts in it.", lessons: ["evaluation", "logistic-regression", "train-test"] },
  { id: "leakage", name: "Data leakage", symptom: "The test score is almost too good, then real use disappoints.", controls: [flip("leak", "A column that is filled in after the outcome", "fault", true), slide("strength", "How clearly it gives the answer away", "fault", 0.2, 2, 0.1, 1.5), flip("drop", "Remove every column you would not have in time", "cure")], examine: leakage, why: "Ask of each column: would I know this at the moment of the prediction? A single column that explains almost everything is a warning, not a triumph.", lessons: ["train-test", "evaluation"] },
  { id: "shift", name: "Distribution shift", symptom: "The model was fine for a year. Now it is not, and nobody touched it.", controls: [slide("angle", "How far the pattern has turned", "fault", 0, 90, 5, 0, (v) => `${v}°`), slide("move", "How far the inputs have moved", "fault", 0, 1, 0.05, 0.6), flip("centre", "Move the inputs back to the old centre", "cure"), flip("retrain", "Train on 60 new examples", "cure")], examine: shift, why: "Watch the inputs, not only the answers. Keep a small stream of freshly labelled examples, because some shifts do not show in the inputs at all.", lessons: ["deployment", "evaluation", "fine-tuning"] },
  { id: "forgetting", name: "Catastrophic forgetting", symptom: "It learned the new job and lost the old one.", controls: [slide("long", "Passes over the new job", "fault", 5, 80, 5, 60), slide("replay", "Old examples mixed in", "cure", 0, 100, 5, 0, (v) => `${v}%`), flip("gentle", "Smaller learning rate", "cure")], examine: forgetting, why: "Keep a test for every skill you want to keep, and run it after each round of fine-tuning. Mixing in old examples is the simplest cure that works.", lessons: ["fine-tuning", "lora"] },
  { id: "saturation", name: "Attention saturation", symptom: "Attention sticks to one word, and training stalls.", controls: [slide("dim", "Numbers per word", "fault", 1, 9, 1, 8, (v) => String(2 ** v)), slide("size", "Typical size of the numbers", "fault", 0.5, 3, 0.1, 1), flip("root", "Divide by the square root of the dimension", "cure"), flip("norm", "Normalize queries and keys", "cure")], examine: saturation, why: "Measure how spread out the attention shares are at the start of training. If one word already takes everything, the scores are too large.", lessons: ["self-attention", "attention", "batch-normalization"] },
  { id: "calibration", name: "Poor calibration", symptom: "It is wrong, and absolutely sure.", controls: [slide("long", "Passes of training", "fault", 5, 200, 5, 160), flip("penalty", "Penalty on large weights", "cure"), flip("temp", "Fit a temperature on held-out data", "cure")], examine: calibration, why: "Group the predictions by confidence and compare each group with how often it was right. One fitted temperature repairs most of the gap without changing a single answer.", lessons: ["evaluation", "logistic-regression", "loss-functions"] },
  { id: "rounding", name: "Quantization damage", symptom: "The small version of the model is much worse.", controls: [slide("bits", "Bits per weight", "fault", 2, 8, 1, 5), slide("outlier", "One unit with very large weights", "fault", 1, 20, 1, 12, (v) => `× ${v}`), flip("rows", "A scale of its own for every row", "cure"), flip("clip", "Cut off the largest 2%", "cure")], examine: rounding, why: "Look at the largest weight of each table. If it is far above the typical one, give each row its own scale before you ask for more bits.", lessons: ["quantization", "model-compression", "numerical-computation"] },
  { id: "hallucination", name: "Hallucination", symptom: "Asked about something that does not exist, it answers anyway.", controls: [slide("long", "Passes of training", "fault", 20, 200, 10, 120), flip("limit", "Stay silent below a certain confidence", "cure"), slide("level", "That confidence", "cure", 0.4, 0.99, 0.01, 0.9, pct), flip("teach", "Teach it examples of “I don't know”", "cure")], examine: hallucination, why: "Test with questions that have no answer. A model that never says “I don't know” in training will not say it later. Large models fail in the same way, for more reasons than this one.", lessons: ["language-models", "rag", "evaluation"] },
  { id: "hacking", name: "Reward hacking", symptom: "The score goes up, the answers get worse.", controls: [slide("push", "How hard it is optimized", "fault", 0, 8, 1, 8, (v) => `best of ${2 ** v}`), slide("bias", "How much the judges like length", "fault", 0, 2, 0.1, 1.2), flip("fair", "Judges who ignore length", "cure"), flip("stop", "Stop early, at best of 8", "cure")], examine: hacking, why: "Never optimize against a measure without an independent check of what you really want. When the two part ways, stop.", lessons: ["rlhf", "preference-optimization", "reinforcement-learning"] },
];
export const startOf = (c: Case): Values => Object.fromEntries(c.controls.map((q) => [q.id, q.start]));

/* --------------------------------------------------------- mystery patients */
export const ILLNESSES = { over: "It learns its few examples by heart", fast: "The learning rate is far too high", slow: "The learning rate is far too low", labels: "The labels are scrambled", weak: "The model is too simple", well: "Nothing. It is healthy" } as const;
export type Illness = keyof typeof ILLNESSES;
/** Trains a small network with one hidden fault. All that is shown is what an engineer would see. */
export function patient(seed: number): { ill: Illness; seen: Vec; fresh: Vec; right: [number, number] } {
  const r = rng(seed * 733);
  const ill = (Object.keys(ILLNESSES) as Illness[])[Math.floor(r() * 6)];
  const mix = (d: Point[]) => (ill === "labels" ? d.map((q) => ({ ...q, c: +(r() < 0.5) })) : d);
  const pts = mix(dataset("moons", ill === "over" ? 16 : 160, 0.18, 100 + seed));
  const test = mix(dataset("moons", 200, 0.18, 900 + seed));
  const net = makeNet(ill === "weak" ? [2, 1, 1] : [2, 14, 14, 1], "tanh", seed);
  const [seen, fresh]: Vec[] = [[], []];
  fit(net, pts, 90, { lr: ill === "fast" ? 4 : ill === "slow" ? 0.00005 : ill === "over" ? 0.1 : 0.02 }, () => { seen.push(Math.min(2.5, loss(net, pts))); fresh.push(Math.min(2.5, loss(net, test))); }, seed);
  return { ill, seen, fresh, right: [right(net, pts), right(net, test)] };
}
