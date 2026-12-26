/**
 * The maths behind the labs. Small, dependency-free and written to be read:
 * every simulation on the site runs these functions, nothing is pre-recorded.
 */

export type Vec = number[];
export type Mat = number[][];
export type Point = { x: number; y: number; c: number };

/* ------------------------------------------------------------- randomness */
/** Repeatable random numbers in [0, 1), so a lab looks the same after a reset. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normal(r: () => number, mean = 0, sd = 1): number {
  return mean + sd * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
}

export function shuffle<T>(xs: T[], r: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Pick an index with probability proportional to its weight. */
export function pick(weights: Vec, r: () => number): number {
  let u = r() * sum(weights);
  for (let i = 0; i < weights.length; i++) if ((u -= weights[i]) < 0) return i;
  return weights.length - 1;
}

/* --------------------------------------------------------- linear algebra */
export const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
/** Carry a value through a sequence and keep every stage. */
export function scan<T>(xs: T[], start: number, f: (carry: number, x: T, i: number) => number): number[] {
  const out: number[] = [];
  xs.forEach((x, i) => out.push(f(i ? out[i - 1] : start, x, i)));
  return out;
}
export const sum = (v: Vec): number => v.reduce((a, b) => a + b, 0);
export const mean = (v: Vec): number => (v.length ? sum(v) / v.length : 0);
export const std = (v: Vec): number => {
  const m = mean(v);
  return Math.sqrt(mean(v.map((x) => (x - m) ** 2)));
};
export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
export const dot = (a: Vec, b: Vec): number => a.reduce((s, x, i) => s + x * b[i], 0);
export const norm = (a: Vec): number => Math.sqrt(dot(a, a));
export const cosine = (a: Vec, b: Vec): number => dot(a, b) / (norm(a) * norm(b) || 1);
export const transpose = (m: Mat): Mat => m[0].map((_, j) => m.map((row) => row[j]));
export const matmul = (a: Mat, b: Mat): Mat => {
  const bt = transpose(b);
  return a.map((row) => bt.map((col) => dot(row, col)));
};
export const matvec = (m: Mat, v: Vec): Vec => m.map((row) => dot(row, v));
export const argmax = (v: Vec): number => v.reduce((best, x, i) => (x > v[best] ? i : best), 0);

/** Solve A x = b by Gaussian elimination with pivoting. */
export function solve(A: Mat, b: Vec): Vec {
  const n = b.length;
  const m = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    [m[c], m[p]] = [m[p], m[c]];
    const d = m[c][c] || 1e-12;
    for (let i = c + 1; i < n; i++) {
      const f = m[i][c] / d;
      for (let j = c; j <= n; j++) m[i][j] -= f * m[c][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = (m[i][n] - sum(range(n - i - 1).map((k) => m[i][i + 1 + k] * x[i + 1 + k]))) / (m[i][i] || 1e-12);
  }
  return x;
}

/** The k strongest directions of a symmetric matrix, by power iteration. */
export function topEigen(S: Mat, k: number): { value: number; vector: Vec }[] {
  const r = rng(7);
  const A = S.map((row) => [...row]);
  return range(k).map(() => {
    let v = A.map(() => normal(r));
    for (let i = 0; i < 300; i++) {
      const w = matvec(A, v);
      const n = norm(w) || 1;
      v = w.map((x) => x / n);
    }
    const value = dot(v, matvec(A, v));
    A.forEach((row, i) => row.forEach((_, j) => (A[i][j] -= value * v[i] * v[j])));
    return { value, vector: v };
  });
}

/* -------------------------------------------------- squashing and scoring */
export const sigmoid = (z: number): number => 1 / (1 + Math.exp(-z));

export function softmax(z: Vec, temperature = 1): Vec {
  const t = Math.max(temperature, 1e-6);
  const top = Math.max(...z);
  const e = z.map((x) => Math.exp((x - top) / t));
  const s = sum(e);
  return e.map((x) => x / s);
}

/** Uncertainty of a distribution, in bits. */
export const entropy = (p: Vec): number => -sum(p.map((x) => (x > 0 ? x * Math.log2(x) : 0)));

export type Activation = "relu" | "tanh" | "sigmoid" | "gelu" | "linear";
export const ACT: Record<Activation, { f: (z: number) => number; d: (z: number) => number }> = {
  relu: { f: (z) => Math.max(0, z), d: (z) => (z > 0 ? 1 : 0) },
  tanh: { f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2 },
  sigmoid: { f: sigmoid, d: (z) => sigmoid(z) * (1 - sigmoid(z)) },
  gelu: {
    f: (z) => 0.5 * z * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (z + 0.044715 * z ** 3))),
    d: (z) => (ACT.gelu.f(z + 1e-4) - ACT.gelu.f(z - 1e-4)) / 2e-4,
  },
  linear: { f: (z) => z, d: () => 1 },
};

/* --------------------------------------------------------------- datasets */
export type Shape = "blobs" | "circle" | "xor" | "spiral" | "moons";
/** Two-class points in [-1, 1] squared. c is 0 or 1. */
export function dataset(shape: Shape, n: number, noise: number, seed: number): Point[] {
  const r = rng(seed);
  const jitter = () => normal(r, 0, noise);
  return range(n).map((i) => {
    const c = i % 2;
    if (shape === "blobs") return { x: (c ? 0.4 : -0.4) + normal(r, 0, 0.12 + noise), y: (c ? 0.35 : -0.35) + normal(r, 0, 0.12 + noise), c };
    if (shape === "circle") {
      const a = r() * 2 * Math.PI;
      const d = c ? r() * 0.4 : 0.62 + r() * 0.3;
      return { x: d * Math.cos(a) + jitter(), y: d * Math.sin(a) + jitter(), c };
    }
    if (shape === "xor") {
      const x = (r() * 0.85 + 0.08) * (r() < 0.5 ? -1 : 1);
      const y = (r() * 0.85 + 0.08) * (x > 0 === (c === 1) ? 1 : -1);
      return { x: x + jitter(), y: y + jitter(), c };
    }
    if (shape === "moons") {
      const a = r() * Math.PI;
      return c
        ? { x: 0.3 + 0.55 * Math.cos(a) + jitter(), y: 0.12 - 0.6 * Math.sin(a) + jitter(), c }
        : { x: -0.25 + 0.55 * Math.cos(a) + jitter(), y: -0.18 + 0.6 * Math.sin(a) + jitter(), c };
    }
    const t = Math.floor(i / 2) / (n / 2);
    const a = t * 1.6 * 2 * Math.PI + c * Math.PI;
    return { x: (0.08 + 0.85 * t) * Math.sin(a) + jitter(), y: (0.08 + 0.85 * t) * Math.cos(a) + jitter(), c };
  });
}

/* ------------------------------------------------------------- regression */
/** Least squares on powers of x, with an L2 penalty on everything but the constant. */
export function polyfit(xs: Vec, ys: Vec, degree: number, ridge = 0): Vec {
  const X = xs.map((x) => range(degree + 1).map((k) => x ** k));
  const Xt = transpose(X);
  const A = matmul(Xt, X).map((row, i) => row.map((v, j) => v + (i === j ? (i ? ridge : 0) + 1e-9 : 0)));
  return solve(A, matvec(Xt, ys));
}
export const polyval = (w: Vec, x: number): number => w.reduceRight((acc, c) => acc * x + c, 0);

export interface Logistic { w: Vec; b: number }
export function logisticStep(m: Logistic, X: Mat, y: Vec, lr: number, l2 = 0): Logistic {
  const err = X.map((x, i) => sigmoid(dot(m.w, x) + m.b) - y[i]);
  return {
    w: m.w.map((w, j) => w - lr * (mean(err.map((e, i) => e * X[i][j])) + l2 * w)),
    b: m.b - lr * mean(err),
  };
}
export const crossEntropy = (p: number, y: number): number => -Math.log(clamp(y ? p : 1 - p, 1e-9, 1));

/** Linear support vector machine trained by sub-gradient descent on the hinge loss. */
export function linearSvm(pts: Point[], C: number, steps = 4000): { w: Vec; b: number } {
  let w = [0, 0];
  let b = 0;
  let best = { w, b, cost: Infinity };
  for (let t = 1; t <= steps; t++) {
    const lr = 2 / (20 + t);
    let [gx, gy] = w;
    let gb = 0;
    let cost = 0.5 * dot(w, w);
    for (const p of pts) {
      const s = p.c ? 1 : -1;
      const slack = 1 - s * (w[0] * p.x + w[1] * p.y + b);
      if (slack > 0) {
        cost += (C * slack);
        gx -= C * s * p.x;
        gy -= C * s * p.y;
        gb -= C * s;
      }
    }
    if (cost < best.cost) best = { w, b, cost };
    const scale = lr / Math.max(1, Math.hypot(gx, gy, gb) / 10);
    w = [w[0] - scale * gx, w[1] - scale * gy];
    b -= scale * gb;
  }
  return best;
}

/* ------------------------------------------------------- trees and friends */
export type Tree = { p: number; n: number } | { axis: "x" | "y"; at: number; gain: number; lo: Tree; hi: Tree; p: number; n: number };
export const gini = (p: number): number => 2 * p * (1 - p);

export function growTree(pts: Point[], depth: number, minLeaf = 1, axisFor?: () => ("x" | "y")[]): Tree {
  const n = pts.length;
  const p = mean(pts.map((q) => q.c));
  if (depth === 0 || p === 0 || p === 1 || n < 2 * minLeaf) return { p, n };
  let best: { axis: "x" | "y"; at: number; gain: number } | null = null;
  for (const axis of axisFor ? axisFor() : (["x", "y"] as const)) {
    const s = [...pts].sort((a, b) => a[axis] - b[axis]);
    const total = p * n;
    let left = 0;
    for (let i = 1; i < n; i++) {
      left += s[i - 1].c;
      if (i < minLeaf || n - i < minLeaf || s[i][axis] === s[i - 1][axis]) continue;
      const gain = gini(p) - (i * gini(left / i) + (n - i) * gini((total - left) / (n - i))) / n;
      if (!best || gain > best.gain) best = { axis, at: (s[i][axis] + s[i - 1][axis]) / 2, gain };
    }
  }
  // Zero-gain splits are allowed: XOR needs one before anything improves.
  if (!best) return { p, n };
  const { axis, at, gain } = best;
  return {
    axis, at, gain, p, n,
    lo: growTree(pts.filter((q) => q[axis] < at), depth - 1, minLeaf, axisFor),
    hi: growTree(pts.filter((q) => q[axis] >= at), depth - 1, minLeaf, axisFor),
  };
}
export function askTree(t: Tree, x: number, y: number): number {
  while ("axis" in t) t = (t.axis === "x" ? x : y) < t.at ? t.lo : t.hi;
  return t.p;
}
export function growForest(pts: Point[], trees: number, depth: number, seed: number): Tree[] {
  const r = rng(seed);
  return range(trees).map(() => growTree(pts.map(() => pts[Math.floor(r() * pts.length)]), depth, 1, () => (r() < 0.5 ? ["x"] : ["y"])));
}
export function knn(pts: Point[], x: number, y: number, k: number): { p: number; near: Point[]; radius: number } {
  const near = [...pts].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, k);
  const last = near[near.length - 1];
  return { p: mean(near.map((q) => q.c)), near, radius: last ? Math.hypot(last.x - x, last.y - y) : 0 };
}
export function nearest(centres: Vec[], p: Vec): number {
  return argmax(centres.map((c) => -Math.hypot(c[0] - p[0], c[1] - p[1])));
}

/* --------------------------------------------------------- neural network */
export type InitScheme = "zero" | "small" | "xavier" | "he" | "large";
export const initScale = (s: InitScheme, fanIn: number): number =>
  ({ zero: 0, small: 0.01, xavier: Math.sqrt(1 / fanIn), he: Math.sqrt(2 / fanIn), large: 1 })[s];

export interface Net { sizes: number[]; act: Activation; /** One activation per hidden layer, if they differ. */ acts?: Activation[]; W: Mat[]; B: Vec[] }
/** W[l][j][i] is the weight from unit i of layer l to unit j of layer l+1. */
export function makeNet(sizes: number[], act: Activation, seed: number, scheme: InitScheme = act === "relu" ? "he" : "xavier"): Net {
  const r = rng(seed);
  const W = sizes.slice(1).map((n, l) => range(n).map(() => range(sizes[l]).map(() => normal(r, 0, initScale(scheme, sizes[l])))));
  return { sizes, act, W, B: sizes.slice(1).map((n) => new Array(n).fill(0)) };
}

export interface Trace { z: Vec[]; a: Vec[] }
/** Hidden layers use the chosen activation. The last layer is left as raw scores. */
export function forward(net: Net, x: Vec, mask?: Vec[]): Trace {
  const a = [x];
  const z: Vec[] = [];
  net.W.forEach((W, l) => {
    const zl = W.map((row, j) => dot(row, a[l]) + net.B[l][j]);
    const last = l === net.W.length - 1;
    z.push(zl);
    a.push(last ? zl : zl.map((v, j) => ACT[net.acts?.[l] ?? net.act].f(v) * (mask ? mask[l][j] : 1)));
  });
  return { z, a };
}

export interface Grads { W: Mat[]; B: Vec[]; delta: Vec[] }
/** Backpropagation. `out` is dLoss/d(raw output), which for cross-entropy is simply p - y. */
export function backward(net: Net, t: Trace, out: Vec, mask?: Vec[]): Grads {
  const L = net.W.length;
  const delta: Vec[] = new Array(L);
  delta[L - 1] = out;
  for (let l = L - 2; l >= 0; l--) {
    delta[l] = t.z[l].map((z, j) => {
      let s = 0;
      for (let k = 0; k < delta[l + 1].length; k++) s += net.W[l + 1][k][j] * delta[l + 1][k];
      return s * ACT[net.acts?.[l] ?? net.act].d(z) * (mask ? mask[l][j] : 1);
    });
  }
  return { delta, B: delta, W: delta.map((d, l) => d.map((dj) => t.a[l].map((ai) => dj * ai))) };
}

/* ------------------------------------------------------------- optimizers */
export type OptName = "sgd" | "momentum" | "rmsprop" | "adam" | "adamw";
export interface OptState { t: number; m: Vec; v: Vec }
export const optInit = (n: number): OptState => ({ t: 0, m: new Array(n).fill(0), v: new Array(n).fill(0) });
/** One update of a flat list of parameters. Changes `w` and `s` in place. */
export function optStep(name: OptName, w: Vec, g: Vec, s: OptState, lr: number, decay = 0): void {
  s.t++;
  for (let i = 0; i < w.length; i++) {
    const gi = name === "adamw" ? g[i] : g[i] + decay * w[i];
    if (name === "sgd") w[i] -= lr * gi;
    else if (name === "momentum") {
      s.m[i] = 0.9 * s.m[i] + gi;
      w[i] -= lr * s.m[i];
    } else if (name === "rmsprop") {
      s.v[i] = 0.9 * s.v[i] + 0.1 * gi * gi;
      w[i] -= (lr * gi) / (Math.sqrt(s.v[i]) + 1e-8);
    } else {
      s.m[i] = 0.9 * s.m[i] + 0.1 * gi;
      s.v[i] = 0.999 * s.v[i] + 0.001 * gi * gi;
      const mh = s.m[i] / (1 - 0.9 ** s.t);
      const vh = s.v[i] / (1 - 0.999 ** s.t);
      w[i] -= (lr * mh) / (Math.sqrt(vh) + 1e-8) + (name === "adamw" ? lr * decay * w[i] : 0);
    }
  }
}

export const flatten = (net: { W: Mat[]; B: Vec[] }): Vec => [...net.W.flat(2), ...net.B.flat()];
export function unflatten(net: Net, w: Vec): void {
  let i = 0;
  for (const m of net.W) for (const row of m) for (let j = 0; j < row.length; j++) row[j] = w[i++];
  for (const b of net.B) for (let j = 0; j < b.length; j++) b[j] = w[i++];
}

export interface TrainOptions { opt: OptName; lr: number; l2?: number; dropout?: number; batch?: number }
/** One pass over the points in mini-batches, for a two-class network with one output. Returns the average loss. */
export function trainEpoch(net: Net, s: OptState, pts: { x: Vec; y: number }[], o: TrainOptions, r: () => number): number {
  const order = shuffle(pts, r);
  const size = o.batch ?? 16;
  let total = 0;
  for (let i = 0; i < order.length; i += size) {
    const chunk = order.slice(i, i + size);
    const acc = new Array(flatten(net).length).fill(0);
    for (const p of chunk) {
      const keep = 1 - (o.dropout ?? 0);
      const mask = o.dropout ? net.B.slice(0, -1).map((b) => b.map(() => (r() < keep ? 1 / keep : 0))) : undefined;
      const t = forward(net, p.x, mask);
      const prob = sigmoid(t.a[t.a.length - 1][0]);
      total += crossEntropy(prob, p.y);
      flatten(backward(net, t, [prob - p.y], mask)).forEach((g, k) => (acc[k] += g / chunk.length));
    }
    const w = flatten(net);
    optStep(o.opt, w, acc, s, o.lr, o.l2 ?? 0);
    unflatten(net, w);
  }
  return total / pts.length;
}
export const predict = (net: Net, x: Vec): number => {
  const a = forward(net, x).a;
  return sigmoid(a[a.length - 1][0]);
};

/* ----------------------------------------------------------------- images */
export function convolve(img: Mat, kernel: Mat, stride = 1): Mat {
  const k = kernel.length;
  const n = Math.floor((img.length - k) / stride) + 1;
  const m = Math.floor((img[0].length - k) / stride) + 1;
  return range(n).map((i) =>
    range(m).map((j) => {
      let s = 0;
      for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) s += kernel[a][b] * img[i * stride + a][j * stride + b];
      return s;
    }),
  );
}
export function pool(img: Mat, size: number, how: "max" | "mean"): Mat {
  return range(Math.floor(img.length / size)).map((i) =>
    range(Math.floor(img[0].length / size)).map((j) => {
      const cells = range(size * size).map((k) => img[i * size + Math.floor(k / size)][j * size + (k % size)]);
      return how === "max" ? Math.max(...cells) : mean(cells);
    }),
  );
}

/* --------------------------------------------------------------- language */
/** Byte-pair encoding: repeatedly glue the most frequent neighbouring pair. "_" marks a word's start. */
export function learnMerges(text: string, count: number): { merges: [string, string][]; vocab: string[] } {
  const words = new Map<string, number>();
  for (const w of text.toLowerCase().match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) ?? []) words.set("_" + w, (words.get("_" + w) ?? 0) + 1);
  let split = [...words].map(([w, n]) => ({ parts: [...w], n }));
  const vocab = new Set(split.flatMap((s) => s.parts));
  const merges: [string, string][] = [];
  for (let k = 0; k < count; k++) {
    const pairs = new Map<string, number>();
    for (const { parts, n } of split) for (let i = 1; i < parts.length; i++) {
      const key = parts[i - 1] + " " + parts[i];
      pairs.set(key, (pairs.get(key) ?? 0) + n);
    }
    const top = [...pairs].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    if (!top || top[1] < 2) break;
    const [a, b] = top[0].split(" ");
    merges.push([a, b]);
    vocab.add(a + b);
    split = split.map((s) => ({ ...s, parts: glue(s.parts, a, b) }));
  }
  return { merges, vocab: [...vocab] };
}
function glue(parts: string[], a: string, b: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === a && parts[i + 1] === b) {
      out.push(a + b);
      i++;
    } else out.push(parts[i]);
  }
  return out;
}
export function tokenize(text: string, merges: [string, string][]): string[] {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) ?? [];
  return words.flatMap((w) => merges.reduce((parts, [a, b]) => glue(parts, a, b), [..."_" + w]));
}

/** Counts of what follows each context of up to `order` words. The simplest language model there is. */
export type NGram = { order: number; table: Map<string, Map<string, number>>; vocab: string[] };
export function trainNGram(tokens: string[], order: number, into?: NGram, weight = 1): NGram {
  const table = new Map([...(into?.table ?? [])].map(([k, v]) => [k, new Map(v)] as const));
  tokens.forEach((next, i) => {
    for (let k = 0; k <= order && k <= i; k++) {
      const key = tokens.slice(i - k, i).join(" ");
      const row = table.get(key) ?? new Map<string, number>();
      row.set(next, (row.get(next) ?? 0) + weight);
      table.set(key, row);
    }
  });
  return { order, table, vocab: [...new Set([...(into?.vocab ?? []), ...tokens])] };
}
/** Probabilities for the next token. Long contexts are trusted most; shorter ones fill in what they never saw. */
export function nextToken(m: NGram, context: string[]): { token: string; p: number }[] {
  let p = new Map(m.vocab.map((v) => [v, 1 / m.vocab.length]));
  for (let k = 0; k <= Math.min(m.order, context.length); k++) {
    const row = m.table.get(context.slice(context.length - k).join(" "));
    if (!row) break;
    const total = sum([...row.values()]);
    const trust = total / (total + 0.5);
    p = new Map(m.vocab.map((v) => [v, trust * ((row.get(v) ?? 0) / total) + (1 - trust) * p.get(v)!]));
  }
  return [...p].map(([token, q]) => ({ token, p: q })).sort((a, b) => b.p - a.p);
}

/* ------------------------------------------------------------ attention */
export function attention(Q: Mat, K: Mat, V: Mat, causal = false): { scores: Mat; weights: Mat; out: Mat } {
  const scale = Math.sqrt(K[0].length);
  const scores = matmul(Q, transpose(K)).map((row) => row.map((s) => s / scale));
  const weights = scores.map((row, i) => softmax(row.map((s, j) => (causal && j > i ? -1e9 : s))));
  return { scores, weights, out: matmul(weights, V) };
}
export function positional(pos: number, dim: number): Vec {
  return range(dim).map((i) => {
    const w = pos / 10000 ** ((2 * Math.floor(i / 2)) / dim);
    return i % 2 ? Math.cos(w) : Math.sin(w);
  });
}

/* ------------------------------------------------------------ compression */
/** Round to evenly spaced levels, symmetric around zero. */
export function quantize(v: Vec, bits: number): { q: Vec; step: number } {
  const levels = 2 ** (bits - 1) - 1 || 1;
  const step = Math.max(...v.map(Math.abs)) / levels || 1;
  return { q: v.map((x) => clamp(Math.round(x / step), -levels, levels) * step), step };
}
/** Best rank-r approximation of a matrix (truncated SVD). */
export function lowRank(M: Mat, r: number): Mat {
  const vs = topEigen(matmul(transpose(M), M), r).map((e) => e.vector);
  return M.map((row) => {
    const c = vs.map((v) => dot(row, v));
    return row.map((_, j) => sum(vs.map((v, k) => c[k] * v[j])));
  });
}

/* -------------------------------------------------------------- shrinkage */
/** Lasso: least squares plus an L1 penalty, by coordinate descent. Expects centred columns; returns one weight per column. */
export function lasso(X: Mat, y: Vec, penalty: number, sweeps = 1500): Vec {
  const n = y.length;
  const cols = transpose(X);
  const size = cols.map((c) => dot(c, c) / n || 1e-9);
  const w = cols.map(() => 0);
  const rest = [...y];
  for (let s = 0; s < sweeps; s++) {
    cols.forEach((c, j) => {
      const pull = dot(c, rest) / n + size[j] * w[j];
      const next = (Math.sign(pull) * Math.max(0, Math.abs(pull) - penalty)) / size[j];
      if (next === w[j]) return;
      c.forEach((v, i) => (rest[i] += (w[j] - next) * v));
      w[j] = next;
    });
  }
  return w;
}

/** Fit y = wx + b under a robust loss, by reweighting least squares. `weight` says how much an error of that size counts. */
export function robustLine(xs: Vec, ys: Vec, weight: (error: number) => number): { w: number; b: number } {
  let [w, b] = [0, mean(ys)];
  for (let k = 0; k < 200; k++) {
    const c = xs.map((x, i) => weight(ys[i] - w * x - b));
    const total = sum(c);
    const mx = dot(c, xs) / total;
    const my = dot(c, ys) / total;
    w = sum(xs.map((x, i) => c[i] * (x - mx) * (ys[i] - my))) / (sum(xs.map((x, i) => c[i] * (x - mx) ** 2)) || 1);
    b = my - w * mx;
  }
  return { w, b };
}

export function kmeansStep(pts: Vec[], centres: Vec[]): Vec[] {
  const home = pts.map((p) => nearest(centres, p));
  return centres.map((c, k) => {
    const mine = pts.filter((_, i) => home[i] === k);
    return mine.length ? [mean(mine.map((p) => p[0])), mean(mine.map((p) => p[1]))] : c;
  });
}

/* ---------------------------------------------------- number formats */
/** What is left of a number when it is stored in 16, 32 or 64 bits. */
export function store(v: number, bits: number): number {
  if (bits >= 64 || v === 0 || !Number.isFinite(v)) return v;
  if (bits === 32) return Math.fround(v);
  if (Math.abs(v) >= 65520) return v > 0 ? Infinity : -Infinity;
  const step = 2 ** (Math.max(-14, Math.floor(Math.log2(Math.abs(v)))) - 10);
  return Math.round(v / step) * step;
}

/* ---------------------------------------------- fewer dimensions */
/** Principal components of the rows of X. With fewer rows than columns it works on the small table of row products instead. */
export function pca(X: Mat, k: number): { mid: Vec; axes: Mat; spread: Vec; total: number } {
  const mid = transpose(X).map(mean);
  const Z = X.map((x) => x.map((v, j) => v - mid[j]));
  const total = sum(Z.map((z) => dot(z, z))) / X.length;
  const wide = X[0].length > X.length;
  const T = transpose(Z);
  const eig = topEigen((wide ? matmul(Z, T) : matmul(T, Z)).map((r) => r.map((v) => v / X.length)), k);
  const axes = eig.map((e) => {
    if (!wide) return e.vector;
    const v = matvec(T, e.vector);
    const n = norm(v) || 1;
    return v.map((x) => x / n);
  });
  return { mid, axes, spread: eig.map((e) => Math.max(0, e.value)), total };
}

/* --------------------------------------------- networks in a chain */
/** The slope of the loss for the network's own input: what a network placed in front of it needs. */
export const inputBlame = (net: Net, g: Grads): Vec => transpose(net.W[0]).map((col) => dot(col, g.delta[0]));
/** Take one optimizer step from the summed slopes of a batch. */
export function update(net: Net, s: OptState, total: Vec, opt: OptName, lr: number): void {
  const w = flatten(net);
  optStep(opt, w, total, s, lr);
  unflatten(net, w);
}
const add = (into: Vec, g: Grads, scale: number) => flatten(g).forEach((v, i) => (into[i] += v * scale));

export interface Coder { enc: Net; dec: Net; se: OptState; sd: OptState }
export function makeCoder(inputs: number, hidden: number, code: number, sampled: boolean, seed: number): Coder {
  const enc = makeNet([inputs, hidden, sampled ? 2 * code : code], "tanh", seed);
  const dec = makeNet([code, hidden, inputs], "tanh", seed + 1);
  return { enc, dec, se: optInit(flatten(enc).length), sd: optInit(flatten(dec).length) };
}
export const encode = (c: Coder, x: Vec): Vec => forward(c.enc, x).a[2].slice(0, c.dec.sizes[0]);
export const decode = (c: Coder, z: Vec): Vec => forward(c.dec, z).a[2].map(sigmoid);
/**
 * One pass over X: squeeze each row to a short code, rebuild it, and correct both networks.
 * With `beta` set, the encoder gives a mean and a log-variance, the code is drawn at random from them,
 * and codes are pulled towards a standard bell curve (a variational autoencoder).
 */
export function coderEpoch(c: Coder, X: Mat, o: { lr: number; noise?: number; beta?: number; batch?: number }, r: () => number): { miss: number; pull: number } {
  const k = c.dec.sizes[0];
  const size = o.batch ?? 16;
  let miss = 0;
  let pull = 0;
  const order = shuffle(X, r);
  for (let i = 0; i < order.length; i += size) {
    const chunk = order.slice(i, i + size);
    const ge: Vec = new Array(c.se.m.length).fill(0);
    const gd: Vec = new Array(c.sd.m.length).fill(0);
    for (const x of chunk) {
      const te = forward(c.enc, o.noise ? x.map((v) => v + normal(r, 0, o.noise)) : x);
      const out = te.a[2];
      const mu = out.slice(0, k);
      const half = out.slice(k).map((s) => Math.exp(clamp(s, -12, 6) / 2));
      const luck = half.map(() => normal(r));
      const td = forward(c.dec, o.beta === undefined ? mu : mu.map((m, j) => m + half[j] * luck[j]));
      const seen = td.a[2].map(sigmoid);
      miss += mean(seen.map((p, j) => (p - x[j]) ** 2));
      const back = backward(c.dec, td, seen.map((p, j) => p - x[j]));
      const gz = inputBlame(c.dec, back);
      const b = o.beta ?? 0;
      const blame = o.beta === undefined ? gz : [...gz.map((g, j) => g + b * mu[j]), ...gz.map((g, j) => 0.5 * g * half[j] * luck[j] + b * 0.5 * (half[j] ** 2 - 1))];
      if (o.beta !== undefined) pull += 0.5 * sum(mu.map((m, j) => m * m + half[j] ** 2 - 2 * Math.log(half[j]) - 1));
      add(gd, back, 1 / chunk.length);
      add(ge, backward(c.enc, te, blame), 1 / chunk.length);
    }
    update(c.dec, c.sd, gd, "adam", o.lr);
    update(c.enc, c.se, ge, "adam", o.lr);
  }
  return { miss: miss / X.length, pull: pull / X.length };
}

/** One step of a generator (noise in, points out) and its critic (points in, "is it real?" out). */
export function ganStep(g: Net, d: Net, sg: OptState, sd: OptState, real: Mat, o: { lrG: number; lrD: number; critic: number; batch: number }, r: () => number): void {
  const n = o.batch;
  const noise = () => range(g.sizes[0]).map(() => normal(r));
  for (let k = 0; k < o.critic; k++) {
    const total: Vec = new Array(sd.m.length).fill(0);
    for (let i = 0; i < n; i++) {
      const t = forward(d, real[Math.floor(r() * real.length)]);
      add(total, backward(d, t, [sigmoid(t.a[t.a.length - 1][0]) - 1]), 0.5 / n);
      const f = forward(d, forward(g, noise()).a[g.W.length]);
      add(total, backward(d, f, [sigmoid(f.a[f.a.length - 1][0])]), 0.5 / n);
    }
    update(d, sd, total, "rmsprop", o.lrD);
  }
  const total: Vec = new Array(sg.m.length).fill(0);
  for (let i = 0; i < n; i++) {
    const tg = forward(g, noise());
    const td = forward(d, tg.a[g.W.length]);
    const back = backward(d, td, [sigmoid(td.a[td.a.length - 1][0]) - 1]);
    add(total, backward(g, tg, inputBlame(d, back)), 1 / n);
  }
  update(g, sg, total, "rmsprop", o.lrG);
}

/* ------------------------------------------------- very deep networks */
export interface Deep { skip: boolean; net: Net }
/** Many equal tanh layers, with or without a shortcut around each. Layer 0 widens the input, the last one gives a single score. */
export function makeDeep(depth: number, width: number, skip: boolean, seed: number): Deep {
  return { skip, net: makeNet([2, ...range(depth + 1).map(() => width), 1], "tanh", seed) };
}
export function deepForward(m: Deep, x: Vec): Trace {
  const a = [x];
  const z: Vec[] = [];
  const last = m.net.W.length - 1;
  m.net.W.forEach((W, l) => {
    const zl = W.map((row, j) => dot(row, a[l]) + m.net.B[l][j]);
    z.push(zl);
    a.push(l === last ? zl : zl.map((v, j) => Math.tanh(v) + (m.skip && l > 0 ? a[l][j] : 0)));
  });
  return { z, a };
}
export function deepBackward(m: Deep, t: Trace, out: number): Grads {
  const L = m.net.W.length;
  const delta: Vec[] = new Array(L);
  delta[L - 1] = [out];
  let blame = m.net.W[L - 1][0].map((w) => w * out);
  for (let l = L - 2; l >= 0; l--) {
    delta[l] = t.z[l].map((z, j) => blame[j] * (1 - Math.tanh(z) ** 2));
    const through = transpose(m.net.W[l]).map((col) => dot(col, delta[l]));
    blame = through.map((v, j) => v + (m.skip && l > 0 ? blame[j] : 0));
  }
  return { delta, B: delta, W: delta.map((d, l) => d.map((dj) => t.a[l].map((ai) => dj * ai))) };
}
/** One full-batch step. Returns the loss and how strong the gradient is in every layer. */
export function deepStep(m: Deep, s: OptState, pts: { x: Vec; y: number }[], lr: number): { loss: number; strength: Vec } {
  const total: Vec = new Array(s.m.length).fill(0);
  let loss = 0;
  const strength = m.net.W.map(() => 0);
  for (const q of pts) {
    const t = deepForward(m, q.x);
    const p = sigmoid(t.a[t.a.length - 1][0]);
    loss += crossEntropy(p, q.y) / pts.length;
    const g = deepBackward(m, t, p - q.y);
    g.delta.forEach((d, l) => (strength[l] += norm(d) / pts.length));
    add(total, g, 1 / pts.length);
  }
  update(m.net, s, total, "sgd", lr);
  return { loss, strength };
}
