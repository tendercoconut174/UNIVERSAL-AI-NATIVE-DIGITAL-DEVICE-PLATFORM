/** The maths behind learning-rate plans, layer normalisation, small letter pictures, network designs, boxes, masks, word2vec and latent diffusion. */
import { backward, clamp, cosine, crossEntropy, dataset, dot, flatten, forward, makeNet, mean, normal, optInit, optStep, pca, predict, range, rng, shuffle, sigmoid, softmax, solve, std, sum, unflatten, type Mat, type Vec } from "./ml.ts";

/* ----------------------------------------------------- learning-rate plans */
export type Plan = "constant" | "steps" | "cosine";
/** The learning rate at step t of n: an optional climb at the start, then the plan. */
export function rateAt(t: number, n: number, o: { plan: Plan; top: number; warm: number }): number {
  if (t < o.warm) return (o.top * (t + 1)) / o.warm;
  const done = (t - o.warm) / Math.max(1, n - o.warm);
  if (o.plan === "cosine") return (o.top * (1 + Math.cos(Math.PI * done))) / 2;
  if (o.plan === "steps") return o.top * (done < 0.5 ? 1 : done < 0.8 ? 0.1 : 0.01);
  return o.top;
}
export interface Run { rate: Vec; loss: Vec; long: Vec }
/** Train a small network on two moons in 240 updates and note the loss on all points after each one. */
export function trainWithPlan(o: { plan: Plan; top: number; warm: number; clip: number; batch: number }, seed = 1, updates = 240): Run {
  const pts = dataset("moons", 120, 0.12, 5).map((p) => ({ x: [2 * p.x, 2 * p.y], y: p.c }));
  const net = makeNet([2, 12, 12, 1], "tanh", seed), s = optInit(flatten(net).length), r = rng(seed + 40), run: Run = { rate: [], loss: [], long: [] };
  for (let t = 0; t < updates; t++) {
    const acc = new Array(flatten(net).length).fill(0);
    for (let b = 0; b < o.batch; b++) {
      const p = pts[Math.floor(r() * pts.length)], tr = forward(net, p.x);
      flatten(backward(net, tr, [sigmoid(tr.a[3][0]) - p.y])).forEach((g, k) => (acc[k] += g / o.batch));
    }
    const length = Math.sqrt(dot(acc, acc)), cut = o.clip > 0 ? Math.min(1, o.clip / (length + 1e-12)) : 1, w = flatten(net), lr = rateAt(t, updates, o);
    optStep("momentum", w, acc.map((g) => g * cut), s, lr);
    unflatten(net, w);
    run.rate.push(lr);
    run.long.push(length);
    run.loss.push(mean(pts.map((p) => crossEntropy(predict(net, p.x), p.y))));
  }
  return run;
}
/** The same training from several different starts, averaged, so that one lucky start does not decide. */
export function planRuns(o: Parameters<typeof trainWithPlan>[0], starts = 4): { runs: Run[]; loss: Vec; end: number; worst: number } {
  const runs = range(starts).map((k) => trainWithPlan(o, k + 1));
  const loss = runs[0].loss.map((_, t) => mean(runs.map((x) => x.loss[t])));
  return { runs, loss, end: mean(loss.slice(-10)), worst: Math.max(...runs.flatMap((x) => x.loss)) };
}

/* ----------------------------------------------------------- normalisation */
export type Norm = "none" | "batch" | "layer" | "rms";
/** Rows are examples, columns are features. Batch works down a column, layer along a row, RMS along a row without centring. */
export function normalise(X: Mat, how: Norm): Mat {
  if (how === "none") return X;
  if (how === "rms") return X.map((row) => { const size = Math.sqrt(mean(row.map((v) => v * v))) || 1; return row.map((v) => v / size); });
  if (how === "layer") return X.map((row) => { const [m, s] = [mean(row), std(row) || 1]; return row.map((v) => (v - m) / s); });
  const cols = X[0].map((_, j) => X.map((row) => row[j])), [m, s] = [cols.map(mean), cols.map((c) => std(c) || 1)];
  return X.map((row) => row.map((v, j) => (v - m[j]) / s[j]));
}
/** The first example always stays the same. Its companions depend on the seed. */
export function smallBatch(size: number, loud: number, seed: number): Mat {
  const r = rng(seed * 31 + 7);
  return range(size).map((i) => (i ? range(5).map(() => normal(r, 1, 2)) : [4, 1, -2, 3, 0].map((v) => v * loud)));
}

/* --------------------------------------------------- small letter pictures */
export const PIX = 12;
type Line = [number, number][];
const round = (cx: number, cy: number, rx: number, ry: number, from = 0, to = 360): Line => range(13).map((i) => { const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
/** Letters as strokes in a square from -1 to 1. y points down. */
export const GLYPHS: Record<string, Line[]> = {
  b: [[[-0.45, -0.9], [-0.45, 0.8]], round(0.02, 0.33, 0.47, 0.47)],
  d: [[[0.45, -0.9], [0.45, 0.8]], round(-0.02, 0.33, 0.47, 0.47)],
  L: [[[-0.45, -0.8], [-0.45, 0.8], [0.5, 0.8]]],
  T: [[[-0.6, -0.8], [0.6, -0.8]], [[0, -0.8], [0, 0.8]]],
  O: [round(0, 0, 0.6, 0.8)],
  X: [[[-0.55, -0.8], [0.55, 0.8]], [[0.55, -0.8], [-0.55, 0.8]]],
  H: [[[-0.5, -0.8], [-0.5, 0.8]], [[0.5, -0.8], [0.5, 0.8]], [[-0.5, 0], [0.5, 0]]],
  C: [round(0.1, 0, 0.6, 0.8, 50, 310)],
  V: [[[-0.6, -0.8], [0, 0.8], [0.6, -0.8]]],
  E: [[[0.5, -0.8], [-0.45, -0.8], [-0.45, 0.8], [0.5, 0.8]], [[-0.45, 0], [0.35, 0]]],
  F: [[[0.5, -0.8], [-0.45, -0.8], [-0.45, 0.8]], [[-0.45, 0], [0.35, 0]]],
  Z: [[[-0.55, -0.8], [0.55, -0.8], [-0.55, 0.8], [0.55, 0.8]]],
};
/** Draw a letter: moved by (dx, dy) pixels, leaning, larger or smaller, with grain. */
export function letter(name: string, o: { dx?: number; dy?: number; lean?: number; size?: number; grain?: number } = {}, r: () => number = () => 0.5): Vec {
  const { dx = 0, dy = 0, lean = 0, size = 1, grain = 0 } = o, mid = (PIX - 1) / 2, scale = 4.6 * size;
  const lines = GLYPHS[name].map((l) => l.map(([x, y]) => [mid + dx + scale * (x * Math.cos(lean) - y * Math.sin(lean)), mid + dy + scale * (x * Math.sin(lean) + y * Math.cos(lean))]));
  return range(PIX * PIX).map((k) => {
    const [px, py] = [k % PIX, Math.floor(k / PIX)];
    let near = Infinity;
    for (const l of lines) for (let i = 1; i < l.length; i++) {
      const [[ax, ay], [bx, by]] = [l[i - 1], l[i]], [ux, uy] = [bx - ax, by - ay], along = clamp(((px - ax) * ux + (py - ay) * uy) / (ux * ux + uy * uy || 1), 0, 1);
      near = Math.min(near, Math.hypot(px - ax - along * ux, py - ay - along * uy));
    }
    return clamp(1.35 - near, 0, 1) + (grain ? normal(r, 0, grain) : 0);
  });
}
export interface Shot { x: Vec; y: number }
/** `each` pictures of every letter. `loose` says how far they move, lean and change size. */
export function letters(names: string[], each: number, loose: number, seed: number, grain = 0.15): Shot[] {
  const r = rng(seed), off = (by: number) => (2 * r() - 1) * by * loose;
  return range(each * names.length).map((i) => ({ y: i % names.length, x: letter(names[i % names.length], { dx: off(2), dy: off(2), lean: off(0.3), size: 1 + off(0.15), grain }, r) }));
}
export const asPicture = (x: Vec): Mat => range(PIX).map((i) => x.slice(i * PIX, (i + 1) * PIX));
export const flip = (x: Vec): Vec => asPicture(x).flatMap((row) => [...row].reverse());
export const shiftBy = (x: Vec, dx: number, dy: number): Vec => range(PIX * PIX).map((k) => { const [i, j] = [Math.floor(k / PIX) - dy, (k % PIX) - dx]; return i < 0 || j < 0 || i >= PIX || j >= PIX ? 0 : x[i * PIX + j]; });

/** A network with one hidden layer of ReLU units: pixels, features, one score per class. */
export interface Reader { hidden: number; classes: number; A: Float64Array; a: Float64Array; B: Float64Array; b: Float64Array }
export function makeReader(classes: number, hidden: number, seed: number): Reader {
  const r = rng(seed), n = PIX * PIX;
  return { hidden, classes, A: Float64Array.from(range(n * hidden), () => normal(r, 0, Math.sqrt(2 / n))), a: new Float64Array(hidden), B: Float64Array.from(range(hidden * classes), () => normal(r, 0, Math.sqrt(1 / hidden))), b: new Float64Array(classes) };
}
export const featuresOf = (m: Reader, x: Vec): Vec => range(m.hidden).map((h) => { let z = m.a[h]; for (let i = 0; i < x.length; i++) z += m.A[h * x.length + i] * x[i]; return Math.max(0, z); });
export const readerOdds = (m: Reader, x: Vec): Vec => { const f = featuresOf(m, x); return softmax(range(m.classes).map((c) => { let z = m.b[c]; for (let h = 0; h < m.hidden; h++) z += m.B[c * m.hidden + h] * f[h]; return z; })); };
export const accuracy = (m: Reader, data: Shot[]): number => mean(data.map((d) => { const p = readerOdds(m, d.x); return +(p.indexOf(Math.max(...p)) === d.y); }));

export interface Twist { shift: number; mirror: boolean; grain: number; mixup: boolean; smooth: number }
export const PLAIN: Twist = { shift: 0, mirror: false, grain: 0, mixup: false, smooth: 0 };
const oneHot = (y: number, k: number, smooth: number): Vec => range(k).map((c) => (c === y ? 1 - smooth : 0) + smooth / k);
/** Change a training picture at random, and keep or blend its label. */
export function twist(d: Shot, all: Shot[], classes: number, o: Twist, r: () => number): { x: Vec; goal: Vec } {
  const change = (s: Shot) => {
    let x = s.x;
    if (o.mirror && r() < 0.5) x = flip(x);
    if (o.shift) x = shiftBy(x, Math.round((2 * r() - 1) * o.shift), Math.round((2 * r() - 1) * o.shift));
    return o.grain ? x.map((v) => v + normal(r, 0, o.grain)) : x;
  };
  const [x, goal] = [change(d), oneHot(d.y, classes, o.smooth)];
  if (!o.mixup) return { x, goal };
  const other = all[Math.floor(r() * all.length)], x2 = change(other), goal2 = oneHot(other.y, classes, o.smooth), share = 0.5 + 0.5 * r();
  return { x: x.map((v, i) => share * v + (1 - share) * x2[i]), goal: goal.map((v, i) => share * v + (1 - share) * goal2[i]) };
}
/** Train on small batches with momentum. `frozen` leaves the first layer as it is. */
export function trainReader(m: Reader, data: Shot[], o: { rounds: number; lr: number; frozen?: boolean; twist?: Twist; seed?: number }): Reader {
  const r = rng(o.seed ?? 5), n = PIX * PIX, [gA, ga, gB, gb] = [m.A, m.a, m.B, m.b].map((v) => new Float64Array(v.length));
  for (let e = 0; e < o.rounds; e++) {
    const order = shuffle(data, r);
    for (let s = 0; s < order.length; s += 10) {
      const chunk = order.slice(s, s + 10), rate = o.lr / chunk.length;
      for (const g of [gA, ga, gB, gb]) for (let i = 0; i < g.length; i++) g[i] *= 0.9;
      for (const d of chunk) {
        const { x, goal } = twist(d, data, m.classes, o.twist ?? PLAIN, r), f = featuresOf(m, x);
        const p = softmax(range(m.classes).map((c) => { let z = m.b[c]; for (let h = 0; h < m.hidden; h++) z += m.B[c * m.hidden + h] * f[h]; return z; }));
        const blame = p.map((v, c) => v - goal[c]);
        if (!o.frozen) for (let h = 0; h < m.hidden; h++) {
          if (f[h] <= 0) continue;
          let back = 0;
          for (let c = 0; c < m.classes; c++) back += blame[c] * m.B[c * m.hidden + h];
          ga[h] += back;
          for (let i = 0; i < n; i++) gA[h * n + i] += back * x[i];
        }
        blame.forEach((v, c) => { gb[c] += v; for (let h = 0; h < m.hidden; h++) gB[c * m.hidden + h] += v * f[h]; });
      }
      [[m.A, gA], [m.a, ga], [m.B, gB], [m.b, gb]].forEach(([w, g]) => { for (let i = 0; i < w.length; i++) w[i] -= rate * g[i]; });
    }
  }
  return m;
}

/* ------------------------------------------------------- data augmentation */
export const FOUR = ["b", "d", "L", "T"];
/** Few, tidy training pictures against loose ones in the test. Averaged over several draws. */
export function augmentScore(each: number, t: Twist, rounds = 60): { seen: number; fresh: number; sure: number } {
  const test = letters(FOUR, 50, 1, 900), all = range(3).map((k) => {
    const train = letters(FOUR, each, 0.35, k + 1), m = trainReader(makeReader(4, 16, k + 11), train, { rounds, lr: 0.05, twist: t, seed: k + 3 });
    return [accuracy(m, train), accuracy(m, test), mean(test.map((d) => Math.max(...readerOdds(m, d.x))))];
  });
  return { seen: mean(all.map((v) => v[0])), fresh: mean(all.map((v) => v[1])), sure: mean(all.map((v) => v[2])) };
}

/* ------------------------------------------------------- transfer learning */
export const OLD_TASK = ["L", "T", "O", "X", "H", "V", "Z", "E"];
export const NEW_TASK = ["C", "F", "b", "d"];
export type Route = "scratch" | "frozen" | "tune";
let learned: Reader | null = null;
/** The large task, learned once: eight other letters, 40 pictures of each. */
export const pretrained = (): Reader => (learned ??= trainReader(makeReader(8, 32, 3), letters(OLD_TASK, 40, 1, 70), { rounds: 20, lr: 0.05 }));
/** Keep the first layer of a trained network, and put a fresh last layer on top. */
export const newHead = (m: Reader, classes: number, seed: number): Reader => ({ ...makeReader(classes, m.hidden, seed), A: m.A.slice(), a: m.a.slice() });
export function transferScore(each: number, route: Route, draws = 4): { right: number; trained: number; model: Reader } {
  const test = letters(NEW_TASK, 40, 1, 901);
  const all = range(draws).map((k) => {
    const m = route === "scratch" ? makeReader(4, 32, k + 21) : newHead(pretrained(), 4, k + 21);
    trainReader(m, letters(NEW_TASK, each, 1, k + 50), { rounds: 40, lr: route === "tune" ? 0.02 : 0.05, frozen: route === "frozen", seed: k + 5 });
    return { m, right: accuracy(m, test) };
  });
  const head = 32 * 4 + 4;
  return { right: mean(all.map((x) => x.right)), trained: route === "frozen" ? head : head + 32 * (PIX * PIX + 1), model: all[0].m };
}

/* ----------------------------------------------- pooling, receptive fields */
/** How many input pixels one number sees after `layers` rounds of 3×3 convolution, each followed by pooling of the given size. */
export function receptive(layers: number, poolSize: number): { field: number; jump: number }[] {
  let [field, jump] = [1, 1];
  return range(layers).map(() => {
    field += 2 * jump;
    field += (poolSize - 1) * jump;
    jump *= poolSize;
    return { field, jump };
  });
}
/** How different two maps are: 0 if they are equal, 1 if nothing lies in the same place. */
export const changed = (a: Mat, b: Mat): number => { const [u, v] = [a.flat(), b.flat()]; return sum(u.map((x, i) => Math.abs(x - v[i]))) / (sum(u) + sum(v) || 1); };

/* --------------------------------------------------------- network designs */
export type Block =
  | { t: "conv"; k: number; out: number; stride?: number; pad?: number; bias?: boolean; norm?: boolean; groups?: number }
  | { t: "pool"; k: number; stride: number; pad?: number }
  | { t: "squeeze"; to: number }
  | { t: "full"; out: number };
export interface Design { name: string; year: number; input: number; channels: number; blocks: { name: string; parts: Block[]; side?: Block }[] }
const conv = (k: number, out: number, stride = 1, pad = Math.floor(k / 2), extra: { bias?: boolean; norm?: boolean; groups?: number } = {}): Block => ({ t: "conv", k, out, stride, pad, bias: true, ...extra });
const cbn = (k: number, out: number, stride = 1, groups = 1): Block => conv(k, out, stride, Math.floor(k / 2), { bias: false, norm: true, groups });
const halve: Block = { t: "pool", k: 2, stride: 2 };
const vgg = (name: string, out: number, n: number) => ({ name, parts: [...range(n).map(() => conv(3, out)), halve] });
const resnet = (deep: boolean, counts: Vec): Design["blocks"] => [
  { name: "Start", parts: [cbn(7, 64, 2), { t: "pool", k: 3, stride: 2, pad: 1 }] },
  ...counts.flatMap((n, s) => range(n).map((i) => {
    const w = 64 * 2 ** s, stride = i === 0 && s > 0 ? 2 : 1, out = deep ? 4 * w : w;
    return { name: `Stage ${s + 1}`, parts: deep ? [cbn(1, w), cbn(3, w, stride), cbn(1, out)] : [cbn(3, w, stride), cbn(3, w)], side: i === 0 && (deep || s > 0) ? cbn(1, out, stride) : undefined };
  })),
  { name: "End", parts: [{ t: "squeeze", to: 1 }, { t: "full", out: 1000 }] },
];
export const DESIGNS: Record<string, Design> = {
  lenet: { name: "LeNet-5", year: 1998, input: 32, channels: 1, blocks: [
    { name: "Conv 1", parts: [conv(5, 6, 1, 0), halve] }, { name: "Conv 2", parts: [conv(5, 16, 1, 0), halve] },
    { name: "Dense layers", parts: [{ t: "full", out: 120 }, { t: "full", out: 84 }, { t: "full", out: 10 }] }] },
  alexnet: { name: "AlexNet", year: 2012, input: 224, channels: 3, blocks: [
    { name: "Conv 1", parts: [conv(11, 64, 4, 2), { t: "pool", k: 3, stride: 2 }] }, { name: "Conv 2", parts: [conv(5, 192), { t: "pool", k: 3, stride: 2 }] },
    { name: "Conv 3 to 5", parts: [conv(3, 384), conv(3, 256), conv(3, 256), { t: "pool", k: 3, stride: 2 }] },
    { name: "Dense layers", parts: [{ t: "squeeze", to: 6 }, { t: "full", out: 4096 }, { t: "full", out: 4096 }, { t: "full", out: 1000 }] }] },
  vgg: { name: "VGG-16", year: 2014, input: 224, channels: 3, blocks: [vgg("Block 1", 64, 2), vgg("Block 2", 128, 2), vgg("Block 3", 256, 3), vgg("Block 4", 512, 3), vgg("Block 5", 512, 3),
    { name: "Dense layers", parts: [{ t: "squeeze", to: 7 }, { t: "full", out: 4096 }, { t: "full", out: 4096 }, { t: "full", out: 1000 }] }] },
  resnet18: { name: "ResNet-18", year: 2015, input: 224, channels: 3, blocks: resnet(false, [2, 2, 2, 2]) },
  resnet50: { name: "ResNet-50", year: 2015, input: 224, channels: 3, blocks: resnet(true, [3, 4, 6, 3]) },
  mobilenet: { name: "MobileNet", year: 2017, input: 224, channels: 3, blocks: [{ name: "Start", parts: [cbn(3, 32, 2)] },
    ...([[64, 1], [128, 2], [128, 1], [256, 2], [256, 1], [512, 2], [512, 1], [512, 1], [512, 1], [512, 1], [512, 1], [1024, 2], [1024, 1]] as const).map(([out, stride], i) => ({ name: i < 3 ? "Early pairs" : i < 11 ? "Middle pairs" : "Late pairs", parts: [cbn(3, -1, stride, -1), cbn(1, out)] })),
    { name: "End", parts: [{ t: "squeeze", to: 1 }, { t: "full", out: 1000 }] }] },
};
export interface Cost { name: string; weights: number; work: number; side: number; channels: number; layers: number }
/** Count weights and multiplications of a design from its shapes alone. `apart` replaces each 3×3 convolution by a depthwise one and a 1×1. */
export function costs(d: Design, input = d.input, apart = false): Cost[] {
  let side = input, ch = d.channels;
  const rows: Cost[] = [];
  const run = (b: Block, s: number, c: number): { s: number; c: number; w: number; m: number } => {
    if (b.t === "pool") return { s: Math.floor((s + 2 * (b.pad ?? 0) - b.k) / b.stride) + 1, c, w: 0, m: 0 };
    if (b.t === "squeeze") return { s: b.to, c, w: 0, m: 0 };
    if (b.t === "full") return { s: 1, c: b.out, w: s * s * c * b.out + b.out, m: s * s * c * b.out };
    const out = b.out < 0 ? c : b.out, g = b.groups === -1 ? c : (b.groups ?? 1), next = Math.floor((s + 2 * (b.pad ?? 0) - b.k) / (b.stride ?? 1)) + 1;
    if (apart && b.k === 3 && g === 1 && c > 3) {
      const one = run({ ...b, out: -1, groups: -1 }, s, c), two = run({ ...b, k: 1, pad: 0, stride: 1 }, one.s, one.c);
      return { ...two, w: one.w + two.w, m: one.m + two.m };
    }
    const w = (b.k * b.k * c * out) / g;
    return { s: next, c: out, w: w + (b.bias ? out : 0) + (b.norm ? 2 * out : 0), m: w * next * next };
  };
  for (const bl of d.blocks) {
    let [w, m, s, c] = [0, 0, side, ch];
    for (const b of bl.parts) { const x = run(b, s, c); w += x.w; m += x.m; [s, c] = [x.s, x.c]; }
    if (bl.side) { const x = run(bl.side, side, ch); w += x.w; m += x.m; }
    [side, ch] = [s, c];
    const layers = bl.parts.filter((b) => b.t === "conv" || b.t === "full").length, last = rows.at(-1);
    if (last?.name === bl.name) Object.assign(last, { weights: last.weights + w, work: last.work + m, side, channels: ch, layers: last.layers + layers });
    else rows.push({ name: bl.name, weights: w, work: m, side, channels: ch, layers });
  }
  return rows;
}

/* ---------------------------------------------------------- finding objects */
export interface Box { x: number; y: number; w: number; h: number }
export interface Found extends Box { score: number }
/** Shared area divided by joint area. */
export function overlap(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y), both = Math.max(0, w) * Math.max(0, h);
  return both / (a.w * a.h + b.w * b.h - both);
}
/** Non-maximum suppression: keep the surest box, drop those that cover it too much, repeat. */
export function suppress(boxes: Found[], limit: number): Found[] {
  let left = [...boxes].sort((a, b) => b.score - a.score);
  const kept: Found[] = [];
  while (left.length) {
    const [best, ...rest] = left;
    kept.push(best);
    left = rest.filter((b) => overlap(best, b) <= limit);
  }
  return kept;
}
const ringAt = (x: number, y: number, cx: number, cy: number, r: number) => clamp(1.3 - Math.abs(Math.hypot(x - cx, y - cy) - r), 0, 1);
export const SCENE = { w: 44, h: 28 };
/** A picture with rings of three sizes, two of them close together, and some bars that are not rings. */
export function scene(grain: number, seed = 3): { img: Mat; truth: Box[] } {
  const r = rng(seed), rings = [[8, 8, 4], [26, 9, 5], [33, 12, 5], [12, 20, 3], [37, 23, 3]], bars: [number, number, number, number][] = [[18, 17, 18, 26], [21, 24, 29, 24], [40, 2, 42, 9]];
  const img = range(SCENE.h).map((y) => range(SCENE.w).map((x) => {
    let v = Math.max(...rings.map(([a, b, q]) => ringAt(x, y, a, b, q)));
    for (const [ax, ay, bx, by] of bars) { const u = [bx - ax, by - ay], t = clamp(((x - ax) * u[0] + (y - ay) * u[1]) / (u[0] ** 2 + u[1] ** 2), 0, 1); v = Math.max(v, clamp(1.3 - Math.hypot(x - ax - t * u[0], y - ay - t * u[1]), 0, 1)); }
    return v + normal(r, 0, grain);
  }));
  return { img, truth: rings.map(([x, y, q]) => ({ x: x - q - 1, y: y - q - 1, w: 2 * q + 3, h: 2 * q + 3 })) };
}
/** Slide a ring pattern of three sizes over the picture. The score says how well the pixels match it, from 0 to 1. */
export function detect(img: Mat, least: number): Found[] {
  const out: Found[] = [];
  for (const q of [3, 4, 5]) {
    const n = 2 * q + 3, want = range(n * n).map((k) => ringAt(k % n, Math.floor(k / n), q + 1, q + 1, q)), m = mean(want), W = want.map((v) => v - m);
    for (let y = 0; y + n <= img.length; y++) for (let x = 0; x + n <= img[0].length; x++) {
      const seen = range(n * n).map((k) => img[y + Math.floor(k / n)][x + (k % n)]), s = mean(seen), score = cosine(W, seen.map((v) => v - s));
      if (score >= least) out.push({ x, y, w: n, h: n, score });
    }
  }
  return out;
}
/** A box is right if it covers a true object that no earlier box has taken by at least half. */
export function judge(boxes: Found[], truth: Box[]): { hits: number; wrong: number; missed: number; fit: number } {
  const taken = new Set<number>(), fits: Vec = [];
  let wrong = 0;
  for (const b of boxes) {
    const [i, o] = truth.map((t, k) => [k, taken.has(k) ? 0 : overlap(b, t)] as const).reduce((a, c) => (c[1] > a[1] ? c : a));
    if (o >= 0.5) { taken.add(i); fits.push(o); } else wrong++;
  }
  return { hits: taken.size, wrong, missed: truth.length - taken.size, fit: mean(fits) };
}

/* ------------------------------------------------------------ segmentation */
export const FRAME = 32;
export type View = "nothing" | "pixel" | "wide" | "both";
/** A grey disc with a small dent on a noisy background. `size` is its radius in pixels. */
export function scanOf(size: number, grain: number, seed: number): { img: Mat; mask: Mat } {
  const r = rng(seed), [cx, cy] = [16 + 3 * (r() - 0.5), 16 + 3 * (r() - 0.5)], turn = r() * 6.28;
  const mask = range(FRAME).map((y) => range(FRAME).map((x) => { const [u, v] = [x - cx, y - cy]; return +(Math.hypot(u, v) <= size * (1 + 0.18 * Math.cos(3 * (Math.atan2(v, u) + turn)))); }));
  return { mask, img: mask.map((row) => row.map((m) => 0.35 + 0.3 * m + normal(r, 0, grain))) };
}
export const surround = (img: Mat, reach: number): Mat => img.map((row, y) => row.map((_, x) => { let [s, n] = [0, 0]; for (let i = Math.max(0, y - reach); i <= Math.min(img.length - 1, y + reach); i++) for (let j = Math.max(0, x - reach); j <= Math.min(row.length - 1, x + reach); j++) { s += img[i][j]; n++; } return s / n; }));
const clues = (img: Mat, how: View): Mat => { const [near, far] = [surround(img, 1), surround(img, 3)]; return img.flatMap((row, y) => row.map((v, x) => [1, ...(how !== "wide" ? [4 * (v - 0.5), 4 * (near[y][x] - 0.5)] : []), ...(how !== "pixel" ? [4 * (far[y][x] - 0.5)] : [])])); };
/** Learn from four scans which pixels belong to the disc, then mark a new scan. */
export function segment(size: number, grain: number, how: View, cut = 0.5): { img: Mat; mask: Mat; guess: Mat; odds: Mat } {
  const test = scanOf(size, grain, 99);
  if (how === "nothing") { const none = test.mask.map((r) => r.map(() => 0)); return { ...test, guess: none, odds: none }; }
  const data = range(4).map((k) => scanOf(size, grain, k + 1)), X = data.flatMap((d) => clues(d.img, how)), y = data.flatMap((d) => d.mask.flat());
  let w: Vec = X[0].map(() => 0);
  // Newton's method: logistic regression with only a few weights settles in a handful of rounds.
  for (let t = 0; t < 12; t++) {
    const k = w.length, G: Vec = w.map((v) => 0.01 * v), H = range(k).map((i) => range(k).map((j) => (i === j ? 0.01 : 0)));
    X.forEach((x, n) => { const p = sigmoid(dot(w, x)); for (let i = 0; i < k; i++) { G[i] += (p - y[n]) * x[i]; for (let j = 0; j < k; j++) H[i][j] += p * (1 - p) * x[i] * x[j]; } });
    const step = solve(H, G);
    w = w.map((v, i) => v - step[i]);
  }
  const p = clues(test.img, how).map((x) => sigmoid(dot(w, x))), odds = range(FRAME).map((i) => p.slice(i * FRAME, (i + 1) * FRAME));
  return { ...test, odds, guess: odds.map((row) => row.map((v) => +(v > cut))) };
}
/** Three ways to compare a guessed mask with the true one. */
export function maskScores(guess: Mat, mask: Mat): { right: number; dice: number; iou: number } {
  const [g, m] = [guess.flat(), mask.flat()], both = sum(g.map((v, i) => v * m[i])), [a, b] = [sum(g), sum(m)];
  return { right: mean(g.map((v, i) => +(v === m[i]))), dice: a + b ? (2 * both) / (a + b) : 1, iou: a + b ? both / (a + b - both) : 1 };
}

/* ---------------------------------------------------------------- word2vec */
export interface Skipgram { words: string[]; vec: Mat; pairs: number; loss: Vec }
const LITTLE = new Set("the a in on to and is was with at".split(" "));
/** Skip-gram with negative sampling: pull a word towards its neighbours and push it away from random words. */
export function skipgram(sentences: string[][], o: { reach: number; noise: number; dims: number; rounds: number; lr?: number }, seed = 2): Skipgram {
  const text = sentences.map((s) => s.filter((w) => !LITTLE.has(w))), words = [...new Set(text.flat())], id = new Map(words.map((w, i) => [w, i])), r = rng(seed);
  const pairs = text.flatMap((s) => s.flatMap((a, i) => s.flatMap((b, j) => (i !== j && Math.abs(i - j) <= o.reach ? [[id.get(a)!, id.get(b)!]] : []))));
  // Random words are drawn by how often they occur, with rare ones raised a little.
  const often = words.map(() => 0), bag: number[] = [];
  text.flat().forEach((w) => often[id.get(w)!]++);
  often.forEach((n, i) => { for (let k = 0; k < Math.ceil(n ** 0.75); k++) bag.push(i); });
  const V = words.map(() => range(o.dims).map(() => (r() - 0.5) / o.dims)), U = words.map(() => range(o.dims).map(() => 0)), loss: Vec = [], total = o.rounds * pairs.length;
  let t = 0;
  for (let e = 0; e < o.rounds; e++) {
    let missed = 0;
    for (const [a, b] of shuffle(pairs, r)) {
      const lr = (o.lr ?? 0.1) * Math.max(0.05, 1 - t++ / total), back = new Array(o.dims).fill(0);
      for (let k = 0; k <= o.noise; k++) {
        const c = k ? bag[Math.floor(r() * bag.length)] : b;
        if (k && c === b) continue;
        const p = sigmoid(dot(V[a], U[c])), g = lr * (+(k === 0) - p);
        missed -= Math.log(Math.max(1e-9, k ? 1 - p : p));
        for (let d = 0; d < o.dims; d++) { back[d] += g * U[c][d]; U[c][d] += g * V[a][d]; }
      }
      for (let d = 0; d < o.dims; d++) V[a][d] += back[d];
    }
    loss.push(missed / pairs.length);
  }
  return { words, vec: V, pairs: pairs.length, loss };
}
export const GROUPS: Record<string, string[]> = { places: ["paris", "rome", "delhi", "tokyo"], food: ["bread", "rice", "mango", "apple"], animals: ["cat", "dog", "horse", "cow"], court: ["king", "queen", "prince", "princess"] };
/** For how many known words is the closest other known word from the same group? */
export function grouped(m: { words: string[]; vec: Mat }): number {
  const all = Object.entries(GROUPS).flatMap(([g, ws]) => ws.filter((w) => m.words.includes(w)).map((w) => ({ g, v: m.vec[m.words.indexOf(w)] })));
  return mean(all.map((a, i) => +(all.filter((_, j) => j !== i).reduce((x, y) => (cosine(y.v, a.v) > cosine(x.v, a.v) ? y : x)).g === a.g)));
}

/* -------------------------------------------------------- latent diffusion */
export const WISHES = ["O", "X", "T", "L"];
export interface Codes { mid: Vec; axes: Mat; size: number; z: Mat; y: number[]; kept: number }
/** Squeeze letter pictures into a few numbers and back. Here the squeezing is a principal component analysis. */
export function codes(dims: number): Codes {
  const data = letters(WISHES, 40, 0.6, 8, 0), { mid, axes, spread, total } = pca(data.map((d) => d.x), dims);
  const raw = data.map((d) => axes.map((a) => dot(a, d.x.map((v, i) => v - mid[i])))), size = Math.sqrt(mean(raw.flat().map((v) => v * v)));
  return { mid, axes, size, z: raw.map((v) => v.map((x) => x / size)), y: data.map((d) => d.y), kept: sum(spread) / total };
}
export const drawCode = (c: Codes, z: Vec): Vec => c.mid.map((m, i) => clamp(m + c.size * sum(z.map((v, k) => v * c.axes[k][i])), 0, 1));
const leftAt = (t: number) => clamp(Math.cos((t * Math.PI) / 2) ** 2, 1e-4, 0.9999);
/** The best guess of the clean code behind a noisy one: an average of all known codes, weighted by how well they fit. */
export function cleanCode(z: Vec, t: number, c: Codes, want?: number, blur = 0.3): Vec {
  const a = leftAt(t), s = Math.sqrt(a), v = 1 - a + a * blur ** 2, logs = c.z.map((d, i) => (want !== undefined && c.y[i] !== want ? -Infinity : -sum(d.map((x, k) => (z[k] - s * x) ** 2)) / (2 * v)));
  const w = softmax(logs), pull = (s * blur ** 2) / v;
  return z.map((zk, k) => sum(c.z.map((d, i) => (w[i] ? w[i] * (d[k] + pull * (zk - s * d[k])) : 0))));
}
/** From noise to codes in `rounds` steps. With guidance above 1 the pull of the wish is exaggerated. */
export function dream(c: Codes, o: { wish: number; guide: number; rounds: number }, n = 8, seed = 4): { stages: Mat[]; pictures: Mat } {
  const r = rng(seed);
  let now = range(n).map(() => c.axes.map(() => normal(r)));
  const stages = [now];
  for (let i = o.rounds; i > 0; i--) {
    const [a, b] = [leftAt(i / o.rounds), leftAt((i - 1) / o.rounds)];
    now = now.map((z) => {
      const free = cleanCode(z, i / o.rounds, c), asked = cleanCode(z, i / o.rounds, c, o.wish), noise = (x: Vec) => z.map((v, k) => (v - Math.sqrt(a) * x[k]) / Math.sqrt(1 - a));
      const [ef, ea] = [noise(free), noise(asked)], e = ef.map((v, k) => v + o.guide * (ea[k] - v)), x0 = z.map((v, k) => (v - Math.sqrt(1 - a) * e[k]) / Math.sqrt(a));
      return x0.map((v, k) => Math.sqrt(b) * v + Math.sqrt(1 - b) * e[k]);
    });
    stages.push(now);
  }
  return { stages, pictures: now.map((z) => drawCode(c, z)) };
}
/** Which letter does a code look most like, and how different are the results from each other? */
export function dreamScores(c: Codes, zs: Mat, wish: number): { fits: number; variety: number } {
  const near = zs.map((z) => c.y[c.z.reduce((best, d, i) => (dist(d, z) < dist(c.z[best], z) ? i : best), 0)]);
  return { fits: mean(near.map((y) => +(y === wish))), variety: mean(zs.flatMap((a, i) => zs.slice(i + 1).map((b) => dist(a, b)))) };
}
const dist = (a: Vec, b: Vec): number => Math.sqrt(sum(a.map((v, i) => (v - b[i]) ** 2)));
