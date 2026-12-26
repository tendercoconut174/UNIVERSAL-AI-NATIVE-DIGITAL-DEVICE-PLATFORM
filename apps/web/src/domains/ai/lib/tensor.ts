/**
 * Tables of numbers that remember how they were made, so that slopes can be worked out by themselves.
 * This is the idea behind PyTorch, small enough to read. Each operation stores how to pass blame back to its inputs.
 */
import { ACT, clamp, normal, type Activation, type Mat } from "./ml.ts";

export interface Tensor { rows: number; cols: number; v: Float64Array; g: Float64Array; from: Tensor[]; back: () => void }

export function tensor(rows: number, cols: number, from: Tensor[] = [], v = new Float64Array(rows * cols)): Tensor {
  return { rows, cols, v, g: new Float64Array(rows * cols), from, back: () => {} };
}
/** Weights: a table of small random numbers. */
export function weights(rows: number, cols: number, r: () => number, scale = Math.sqrt(1 / cols)): Tensor {
  const t = tensor(rows, cols);
  for (let i = 0; i < t.v.length; i++) t.v[i] = normal(r, 0, scale);
  return t;
}
export const constant = (m: Mat): Tensor => tensor(m.length, m[0].length, [], Float64Array.from(m.flat()));
export const table = (t: Tensor): Mat => Array.from({ length: t.rows }, (_, i) => Array.from(t.v.subarray(i * t.cols, (i + 1) * t.cols)));

/** Backpropagation: visit everything the result was made from, last first, and pass the blame on. */
export function backprop(result: Tensor): void {
  const order: Tensor[] = [];
  const seen = new Set<Tensor>();
  const visit = (t: Tensor) => { if (seen.has(t)) return; seen.add(t); t.from.forEach(visit); order.push(t); };
  visit(result);
  result.g.fill(1);
  for (let i = order.length - 1; i >= 0; i--) order[i].back();
}

export function times(a: Tensor, b: Tensor): Tensor {
  const [n, k, m] = [a.rows, a.cols, b.cols];
  const o = tensor(n, m, [a, b]);
  for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) {
    const x = a.v[i * k + q];
    if (x) for (let j = 0; j < m; j++) o.v[i * m + j] += x * b.v[q * m + j];
  }
  o.back = () => {
    for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) {
      const x = a.v[i * k + q];
      let s = 0;
      for (let j = 0; j < m; j++) { const g = o.g[i * m + j]; s += g * b.v[q * m + j]; b.g[q * m + j] += x * g; }
      a.g[i * k + q] += s;
    }
  };
  return o;
}

/** Sum of two tables. A single row is added to every row. */
export function plus(a: Tensor, b: Tensor): Tensor {
  const o = tensor(a.rows, a.cols, [a, b]);
  const m = b.v.length;
  for (let i = 0; i < o.v.length; i++) o.v[i] = a.v[i] + b.v[i % m];
  o.back = () => { for (let i = 0; i < o.v.length; i++) { a.g[i] += o.g[i]; b.g[i % m] += o.g[i]; } };
  return o;
}

export function bend(a: Tensor, act: Activation): Tensor {
  const o = tensor(a.rows, a.cols, [a]);
  const { f, d } = ACT[act];
  for (let i = 0; i < o.v.length; i++) o.v[i] = f(a.v[i]);
  o.back = () => { for (let i = 0; i < o.v.length; i++) a.g[i] += o.g[i] * d(a.v[i]); };
  return o;
}

/** Scales every row to a typical size of 1, then stretches each column by a learned gain (RMSNorm). */
export function level(a: Tensor, gain: Tensor): Tensor {
  const o = tensor(a.rows, a.cols, [a, gain]);
  const c = a.cols;
  const size = new Float64Array(a.rows);
  for (let i = 0; i < a.rows; i++) {
    let s = 0;
    for (let j = 0; j < c; j++) s += a.v[i * c + j] ** 2;
    size[i] = Math.sqrt(s / c + 1e-6);
    for (let j = 0; j < c; j++) o.v[i * c + j] = (a.v[i * c + j] / size[i]) * gain.v[j];
  }
  o.back = () => {
    for (let i = 0; i < a.rows; i++) {
      let along = 0;
      for (let j = 0; j < c; j++) { const g = o.g[i * c + j]; along += g * gain.v[j] * a.v[i * c + j]; gain.g[j] += (g * a.v[i * c + j]) / size[i]; }
      for (let j = 0; j < c; j++) a.g[i * c + j] += (o.g[i * c + j] * gain.v[j]) / size[i] - (along * a.v[i * c + j]) / (c * size[i] ** 3);
    }
  };
  return o;
}

/** Picks rows by number. This is all an embedding table does. */
export function take(a: Tensor, rows: ArrayLike<number>): Tensor {
  const c = a.cols;
  const o = tensor(rows.length, c, [a]);
  for (let i = 0; i < rows.length; i++) o.v.set(a.v.subarray(rows[i] * c, (rows[i] + 1) * c), i * c);
  o.back = () => { for (let i = 0; i < rows.length; i++) for (let j = 0; j < c; j++) a.g[rows[i] * c + j] += o.g[i * c + j]; };
  return o;
}
/** Adds small tables back into the given rows of a large one, each row multiplied by a share. */
export function gather(parts: { part: Tensor; rows: number[]; share: Tensor; col: number }[], n: number, c: number): Tensor {
  const o = tensor(n, c, parts.flatMap((p) => [p.part, p.share]));
  const each = (f: (p: (typeof parts)[number], from: number, to: number, s: number) => void) => parts.forEach((p) => p.rows.forEach((row, i) => f(p, i * c, row * c, row * p.share.cols + p.col)));
  each((p, from, to, s) => { for (let j = 0; j < c; j++) o.v[to + j] += p.part.v[from + j] * p.share.v[s]; });
  o.back = () => each((p, from, to, s) => { for (let j = 0; j < c; j++) { p.part.g[from + j] += o.g[to + j] * p.share.v[s]; p.share.g[s] += o.g[to + j] * p.part.v[from + j]; } });
  return o;
}

/** Turns every row into shares that add up to 1. Entries that are not kept get nothing. */
export function shares(a: Tensor, keep?: Uint8Array): Tensor {
  const o = tensor(a.rows, a.cols, [a]);
  const c = a.cols;
  for (let i = 0; i < a.rows; i++) {
    let top = -Infinity;
    for (let j = 0; j < c; j++) if (!keep || keep[i * c + j]) top = Math.max(top, a.v[i * c + j]);
    let z = 0;
    for (let j = 0; j < c; j++) if (!keep || keep[i * c + j]) z += o.v[i * c + j] = Math.exp(a.v[i * c + j] - top);
    for (let j = 0; j < c; j++) o.v[i * c + j] /= z;
  }
  o.back = () => {
    for (let i = 0; i < a.rows; i++) {
      let s = 0;
      for (let j = 0; j < c; j++) s += o.g[i * c + j] * o.v[i * c + j];
      for (let j = 0; j < c; j++) a.g[i * c + j] += o.v[i * c + j] * (o.g[i * c + j] - s);
    }
  };
  return o;
}

/**
 * Attention with several heads. The rows are texts of `span` tokens, one after another, and no token looks into another text.
 * `shown[h]` holds the shares of head h, and `raw[h]` the scores before the softmax.
 */
export function attend(q: Tensor, k: Tensor, v: Tensor, heads: number, span: number, causal = true): { out: Tensor; shown: Float64Array[]; raw: Float64Array[] } {
  const [n, c] = [q.rows, q.cols];
  const d = c / heads;
  const o = tensor(n, c, [q, k, v]);
  const shown = Array.from({ length: heads }, () => new Float64Array(n * span));
  const raw = Array.from({ length: heads }, () => new Float64Array(n * span));
  const root = Math.sqrt(d);
  const last = (i: number) => (causal ? i % span : Math.min(span, n - i + (i % span)) - 1);
  for (let h = 0; h < heads; h++) for (let i = 0; i < n; i++) {
    const start = i - (i % span);
    const end = last(i);
    let top = -Infinity;
    for (let j = 0; j <= end; j++) {
      let s = 0;
      for (let e = h * d; e < (h + 1) * d; e++) s += q.v[i * c + e] * k.v[(start + j) * c + e];
      raw[h][i * span + j] = s /= root;
      top = Math.max(top, s);
    }
    let z = 0;
    for (let j = 0; j <= end; j++) z += shown[h][i * span + j] = Math.exp(raw[h][i * span + j] - top);
    for (let j = 0; j <= end; j++) {
      const w = (shown[h][i * span + j] /= z);
      for (let e = h * d; e < (h + 1) * d; e++) o.v[i * c + e] += w * v.v[(start + j) * c + e];
    }
  }
  o.back = () => {
    const blame = new Float64Array(span);
    for (let h = 0; h < heads; h++) for (let i = 0; i < n; i++) {
      const start = i - (i % span);
      const end = last(i);
      let along = 0;
      for (let j = 0; j <= end; j++) {
        const w = shown[h][i * span + j];
        let s = 0;
        for (let e = h * d; e < (h + 1) * d; e++) { const g = o.g[i * c + e]; s += g * v.v[(start + j) * c + e]; v.g[(start + j) * c + e] += w * g; }
        blame[j] = s;
        along += w * s;
      }
      for (let j = 0; j <= end; j++) {
        const g = (shown[h][i * span + j] * (blame[j] - along)) / root;
        for (let e = h * d; e < (h + 1) * d; e++) { q.g[i * c + e] += g * k.v[(start + j) * c + e]; k.g[(start + j) * c + e] += g * q.v[i * c + e]; }
      }
    }
  };
  return { out: o, shown, raw };
}

/** Average surprise, in nats, about the right answer of each row. */
export function surprise(scores: Tensor, right: ArrayLike<number>): Tensor {
  const p = shares(scores);
  const o = tensor(1, 1, [scores]);
  const [n, c] = [scores.rows, scores.cols];
  for (let i = 0; i < n; i++) o.v[0] -= Math.log(p.v[i * c + right[i]] + 1e-300) / n;
  o.back = () => { for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) scores.g[i * c + j] += (o.g[0] * (p.v[i * c + j] - +(right[i] === j))) / n; };
  return o;
}

/** Average squared difference. Given plain numbers as target, no blame flows into them. Given a table, both sides are blamed. */
export function miss(a: Tensor, goal: Float64Array | Tensor): Tensor {
  const [target, too] = goal instanceof Float64Array ? [goal, null] : [goal.v, goal];
  const o = tensor(1, 1, too ? [a, too] : [a]);
  const n = a.v.length;
  for (let i = 0; i < n; i++) o.v[0] += (a.v[i] - target[i]) ** 2 / n;
  o.back = () => {
    for (let i = 0; i < n; i++) {
      const g = (o.g[0] * 2 * (a.v[i] - target[i])) / n;
      a.g[i] += g;
      if (too) too.g[i] -= g;
    }
  };
  return o;
}
/** Adds up everything in `a` multiplied by fixed numbers. */
export function weigh(a: Tensor, by: (row: number, col: number) => number): Tensor {
  const o = tensor(1, 1, [a]);
  const each = (f: (i: number, w: number) => void) => { for (let i = 0; i < a.v.length; i++) f(i, by(Math.floor(i / a.cols), i % a.cols)); };
  each((i, w) => { o.v[0] += a.v[i] * w; });
  o.back = () => each((i, w) => { a.g[i] += o.g[0] * w; });
  return o;
}

/** Adam for a list of tables. Slopes are shortened if together they are longer than `clip`, and cleared afterwards. */
export interface Adam { t: number; m: Float64Array[]; v: Float64Array[] }
export const adam = (ps: Tensor[]): Adam => ({ t: 0, m: ps.map((p) => new Float64Array(p.v.length)), v: ps.map((p) => new Float64Array(p.v.length)) });
export function adamStep(ps: Tensor[], s: Adam, lr: number, clip = 1): number {
  let length = 0;
  for (const p of ps) for (let i = 0; i < p.g.length; i++) length += p.g[i] ** 2;
  length = Math.sqrt(length);
  const cut = clamp(clip / (length + 1e-12), 0, 1);
  s.t++;
  ps.forEach((p, k) => {
    for (let i = 0; i < p.v.length; i++) {
      const g = p.g[i] * cut;
      s.m[k][i] = 0.9 * s.m[k][i] + 0.1 * g;
      s.v[k][i] = 0.99 * s.v[k][i] + 0.01 * g * g;
      p.v[i] -= (lr * (s.m[k][i] / (1 - 0.9 ** s.t))) / (Math.sqrt(s.v[k][i] / (1 - 0.99 ** s.t)) + 1e-8);
    }
    p.g.fill(0);
  });
  return length;
}
