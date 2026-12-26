/** Models for tables of data: linear, neural network, forest and nearest neighbours. All train on this device. */
import type { Ready, Task } from "./data.ts";
import { ACT, argmax, clamp, mean, range, rng, shuffle, softmax, type Activation, type Mat, type Vec } from "./ml.ts";
import { adam, adamStep, backprop, bend, constant, miss, plus, surprise, table, tensor, times, weights, type Adam, type Tensor } from "./tensor.ts";

export type Kind = "guess" | "linear" | "network" | "forest" | "near";
export interface Setup { kind: Kind; layers: number; units: number; act: Activation; rate: number; decay: number; dropout: number; even: boolean; batch: number; trees: number; depth: number; k: number; seed: number }
/** Weights and biases of a network. A linear model is a network without hidden layers. */
export interface Mlp { act: Activation; W: Tensor[]; B: Tensor[] }
export const outputs = (t: Task) => (t.kind === "class" ? t.classes.length : 1);

export function makeMlp(sizes: number[], act: Activation, seed: number): Mlp {
  const r = rng(seed);
  return { act, W: sizes.slice(1).map((n, i) => weights(sizes[i], n, r, Math.sqrt((act === "relu" || act === "gelu" ? 2 : 1) / sizes[i]) * (i === sizes.length - 2 ? 0.3 : 1))), B: sizes.slice(1).map((n) => tensor(1, n)) };
}
export const mlpSize = (m: Mlp) => [...m.W, ...m.B].reduce((s, t) => s + t.v.length, 0);
export const copyMlp = (m: Mlp): Mlp => { const c = (t: Tensor) => tensor(t.rows, t.cols, [], t.v.slice()); return { act: m.act, W: m.W.map(c), B: m.B.map(c) }; };

/** Switches off random units while training and strengthens the others to match. */
function drop(a: Tensor, part: number, r: () => number): Tensor {
  const o = tensor(a.rows, a.cols, [a]);
  const keep = o.v.map(() => (r() < part ? 0 : 1 / (1 - part)));
  for (let i = 0; i < o.v.length; i++) o.v[i] = a.v[i] * keep[i];
  o.back = () => { for (let i = 0; i < o.v.length; i++) a.g[i] += o.g[i] * keep[i]; };
  return o;
}
export function runMlp(m: Mlp, X: Mat, dropout = 0, r: () => number = Math.random): Tensor {
  return m.W.reduce((x, W, l) => {
    const z = plus(times(x, W), m.B[l]);
    if (l === m.W.length - 1) return z;
    const a = bend(z, m.act);
    return dropout ? drop(a, dropout, r) : a;
  }, constant(X));
}
/** One pass over the given rows in small batches. With `frozen`, the first layers keep their weights. */
export function mlpEpoch(m: Mlp, s: Adam, d: { X: Mat; Y: Vec; task: Task }, rows: number[], o: Pick<Setup, "rate" | "decay" | "dropout" | "even" | "batch">, r: () => number, frozen = 0): number {
  const all = [...m.W, ...m.B];
  let total = 0;
  let order = shuffle(rows, r);
  if (o.even && d.task.kind === "class") {
    // Draw every class equally often, so that a rare one is not ignored.
    const groups = d.task.classes.map((_, c) => rows.filter((i) => d.Y[i] === c)).filter((g) => g.length);
    order = rows.map((_, i) => { const g = groups[i % groups.length]; return g[Math.floor(r() * g.length)]; });
  }
  for (let i = 0; i < order.length; i += o.batch) {
    const part = order.slice(i, i + o.batch);
    const out = runMlp(m, part.map((k) => d.X[k]), o.dropout, r);
    const y = part.map((k) => d.Y[k]);
    const loss = d.task.kind === "class" ? surprise(out, y) : miss(out, Float64Array.from(y));
    backprop(loss);
    if (o.decay) m.W.forEach((w) => { for (let j = 0; j < w.v.length; j++) w.g[j] += o.decay * w.v[j]; });
    m.W.forEach((w, l) => { if (l < frozen) { w.g.fill(0); m.B[l].g.fill(0); } });
    adamStep(all, s, o.rate, 5);
    total += loss.v[0] * part.length;
  }
  return total / order.length;
}
export const mlpAdam = (m: Mlp): Adam => adam([...m.W, ...m.B]);

/* ----------------------------------------------------------------- trees */
export type Branch = { value: Vec; n: number } | { f: number; at: number; lo: Branch; hi: Branch; n: number };
/** Grows a tree that cuts the rows so that each side is as uniform as possible. Works for classes and for numbers. */
export function grow(X: Mat, T: Mat, rows: number[], depth: number, tries: number, r: () => number, least = 3): Branch {
  const k = T[0].length;
  const total = range(k).map((c) => { let s = 0; for (const i of rows) s += T[i][c]; return s; });
  const leaf = { value: total.map((v) => v / rows.length), n: rows.length };
  if (!depth || rows.length < 2 * least) return leaf;
  const worth = (s: Vec, n: number) => { let t = 0; for (const v of s) t += v * v; return t / n; };
  const now = worth(total, rows.length);
  let best = { gain: 1e-9, f: -1, at: 0 };
  for (const f of shuffle(range(X[0].length), r).slice(0, tries)) {
    const sorted = [...rows].sort((a, b) => X[a][f] - X[b][f]);
    const left = total.map(() => 0);
    for (let q = 1; q < sorted.length; q++) {
      const before = T[sorted[q - 1]];
      for (let c = 0; c < k; c++) left[c] += before[c];
      const [a, b] = [X[sorted[q - 1]][f], X[sorted[q]][f]];
      if (a === b || q < least || sorted.length - q < least) continue;
      const gain = worth(left, q) + worth(total.map((v, c) => v - left[c]), sorted.length - q) - now;
      if (gain > best.gain) best = { gain, f, at: (a + b) / 2 };
    }
  }
  if (best.f < 0) return leaf;
  const go = (low: boolean) => grow(X, T, rows.filter((i) => X[i][best.f] <= best.at === low), depth - 1, tries, r, least);
  return { f: best.f, at: best.at, n: rows.length, lo: go(true), hi: go(false) };
}
export const askBranch = (b: Branch, x: Vec): Vec => { while ("f" in b) b = x[b.f] <= b.at ? b.lo : b.hi; return b.value; };
const nodes = (b: Branch): number => ("f" in b ? 1 + nodes(b.lo) + nodes(b.hi) : 1);

/* ------------------------------------------------------------- any model */
export interface Model { setup: Setup; task: Task; t: number; mlp?: Mlp; s?: Adam; best?: { mlp: Mlp; loss: number; t: number }; trees: Branch[]; memory?: { X: Mat; T: Mat }; r: () => number; plain: Vec }
const asTargets = (d: Ready): Mat => d.Y.map((y) => (d.task.kind === "class" ? d.task.classes.map((_, c) => +(c === y)) : [y]));

export function makeModel(d: Ready, setup: Setup, train: number[]): Model {
  const T = asTargets(d);
  const m: Model = { setup, task: d.task, t: 0, trees: [], r: rng(setup.seed), plain: T[0].map((_, c) => mean(train.map((i) => T[i][c]))) };
  if (setup.kind === "linear" || setup.kind === "network") {
    m.mlp = makeMlp([d.X[0].length, ...(setup.kind === "network" ? range(setup.layers).map(() => setup.units) : []), outputs(d.task)], setup.act, setup.seed);
    m.s = mlpAdam(m.mlp);
  }
  if (setup.kind === "near") m.memory = { X: train.map((i) => d.X[i]), T: train.map((i) => T[i]) };
  return m;
}
/** One more round of training: a pass over the data, or one more tree. */
export function trainMore(m: Model, d: Ready, train: number[], check: number[]): void {
  if (m.mlp && m.s) {
    mlpEpoch(m.mlp, m.s, d, train, m.setup, m.r);
    const loss = lossOf(predictAll(m, check.map((i) => d.X[i])), check.map((i) => d.Y[i]), m.task);
    if (!m.best || loss < m.best.loss) m.best = { mlp: copyMlp(m.mlp), loss, t: m.t + 1 };
  } else if (m.setup.kind === "forest") {
    const tries = Math.max(1, Math.round(m.task.kind === "class" ? Math.sqrt(d.X[0].length) : d.X[0].length / 3));
    m.trees.push(grow(d.X, asTargets(d), train.map(() => train[Math.floor(m.r() * train.length)]), m.setup.depth, m.setup.trees === 1 ? d.X[0].length : Math.max(tries, 2), m.r));
  }
  m.t++;
}
export const rounds = (s: Setup) => (s.kind === "forest" ? s.trees : s.kind === "guess" || s.kind === "near" ? 0 : 300);

/** Shares for every class, or one number per row. */
export function predictAll(m: Model, X: Mat): Mat {
  if (!X.length) return [];
  if (m.mlp) return finish(table(runMlp(m.mlp, X)), m.task);
  if (m.trees.length) return X.map((x) => { const v = m.trees.map((b) => askBranch(b, x)); return v[0].map((_, c) => mean(v.map((q) => q[c]))); });
  if (m.memory) {
    const { X: M, T } = m.memory;
    const k = Math.min(m.setup.k, M.length);
    return X.map((x) => {
      const near = M.map((q, i) => { let s = 0; for (let j = 0; j < x.length; j++) s += (x[j] - q[j]) ** 2; return [s, i]; }).sort((a, b) => a[0] - b[0]).slice(0, k);
      return T[0].map((_, c) => mean(near.map(([, i]) => T[i][c])));
    });
  }
  return X.map(() => m.plain);
}
export const finish = (raw: Mat, t: Task): Mat => (t.kind === "class" ? raw.map((r) => softmax(r)) : raw);
export const sizeOfModel = (m: Model) => (m.mlp ? mlpSize(m.mlp) : m.memory ? m.memory.X.length * (m.memory.X[0].length + 1) : m.trees.length ? m.trees.reduce((s, b) => s + 3 * nodes(b), 0) : m.plain.length);

/* --------------------------------------------------------------- measure */
export const lossOf = (P: Mat, Y: Vec, t: Task) => mean(P.map((p, i) => (t.kind === "class" ? -Math.log(clamp(p[Y[i]], 1e-9, 1)) : (p[0] - Y[i]) ** 2)));
export interface Report { score: number; table: Mat; each: { name: string; n: number; precision: number; recall: number }[]; typical: number; large: number }
/** Accuracy and a table of mix-ups for classes. For numbers: the share explained (R²) and the typical error in real units. */
export function report(P: Mat, Y: Vec, t: Task): Report {
  if (t.kind === "class") {
    const m = t.classes.map(() => t.classes.map(() => 0));
    P.forEach((p, i) => { m[Y[i]][argmax(p)]++; });
    const each = t.classes.map((name, c) => { const [hit, said, real] = [m[c][c], m.reduce((s, r) => s + r[c], 0), m[c].reduce((a, b) => a + b, 0)]; return { name, n: real, precision: said ? hit / said : 0, recall: real ? hit / real : 0 }; });
    return { score: mean(P.map((p, i) => +(argmax(p) === Y[i]))), table: m, each, typical: 0, large: 0 };
  }
  const off = P.map((p, i) => Math.abs(p[0] - Y[i]) * t.spread);
  const mid = mean(Y);
  return { score: 1 - mean(P.map((p, i) => (p[0] - Y[i]) ** 2)) / (mean(Y.map((y) => (y - mid) ** 2)) || 1), table: [], each: [], typical: mean(off), large: Math.sqrt(mean(off.map((v) => v * v))) };
}
/** How much worse the model gets when one column is shuffled: what it relies on. */
export function reliance(m: Model, d: Ready, rows: number[]): { name: string; cost: number }[] {
  const Y = rows.map((i) => d.Y[i]);
  const good = report(predictAll(m, rows.map((i) => d.X[i])), Y, d.task).score;
  let at = 0;
  return d.recipe.map((q) => {
    const width = q.kind === "number" ? 1 : q.values.length;
    const from = at;
    at += width;
    const mixed = shuffle(rows, rng(5));
    const X = rows.map((i, k) => d.X[i].map((v, j) => (j >= from && j < from + width ? d.X[mixed[k]][j] : v)));
    return { name: q.from, cost: good - report(predictAll(m, X), Y, d.task).score };
  }).sort((a, b) => b.cost - a.cost);
}

/** The same network with every weight table rounded to a few levels. */
export function shrink(m: Mlp, bits: number): Mlp {
  const c = copyMlp(m);
  if (bits < 32) c.W.forEach((w) => {
    const top = w.v.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
    const step = top / (2 ** (bits - 1) - 1) || 1;
    for (let i = 0; i < w.v.length; i++) w.v[i] = Math.round(w.v[i] / step) * step;
  });
  return c;
}
export const bytes = (m: Mlp, bits: number) => m.W.reduce((s, w) => s + Math.ceil((w.v.length * bits) / 8) + (bits < 32 ? 4 : 0), 0) + m.B.reduce((s, b) => s + 4 * b.v.length, 0);
export const apply = (m: Mlp, x: Vec): Vec => m.W.reduce((a, W, l) => { const z = range(W.cols).map((j) => { let s = m.B[l].v[j]; for (let i = 0; i < W.rows; i++) s += a[i] * W.v[i * W.cols + j]; return s; }); return l < m.W.length - 1 ? z.map(ACT[m.act].f) : z; }, x);
