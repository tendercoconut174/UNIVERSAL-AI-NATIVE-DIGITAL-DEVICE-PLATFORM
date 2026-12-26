/** A small joint-embedding predictive architecture, trained by gradient descent on pictures of a moving ball. */
import { clamp, matvec, mean, normal, range, rng, solve, type Mat, type Vec } from "./ml.ts";
import { adam, adamStep, backprop, bend, constant, miss, plus, table, tensor, times, weights, type Adam, type Tensor } from "./tensor.ts";

export const SIDE = 10;
/** A ball, and next to it pixels that flicker at random and mean nothing. */
export function picture(x: number, y: number, flicker: number, r: () => number): Vec {
  return range(SIDE * SIDE).map((i) => Math.exp(-(((i % SIDE) - x) ** 2 + (Math.floor(i / SIDE) - y) ** 2) / 2.2) + (flicker ? normal(r, 0, flicker) : 0));
}
export interface Move { x: number; y: number; dx: number; dy: number }
const edge = (v: number) => clamp(v, 1, SIDE - 2);
export function move(r: () => number): Move {
  const [x, y] = [1 + r() * (SIDE - 3), 1 + r() * (SIDE - 3)];
  return { x, y, dx: edge(x + r() * 5 - 2.5) - x, dy: edge(y + r() * 5 - 2.5) - y };
}

export interface Rules {
  /** What the predictor has to hit: the target encoder's summary, or the next picture itself. */
  goal: "summary" | "pixels";
  dim: number;
  /** The target encoder is a slow copy that is never trained itself. Otherwise one encoder does both jobs and learns from both. */
  slow: boolean;
  /** Keeps the summaries spread out, so that they cannot all become the same point. */
  guard: boolean;
  /** Is the predictor told how the ball was pushed? */
  told: boolean;
  flicker: number;
  lr: number;
}
type Two = [Tensor, Tensor, Tensor, Tensor];
export interface Jepa { eye: Two; slowEye: Two; guess: Two; s: Adam; r: () => number }
const two = (a: number, h: number, b: number, r: () => number): Two => [weights(a, h, r), tensor(1, h), weights(h, b, r), tensor(1, b)];
const through = (n: Two, x: Tensor) => plus(times(bend(plus(times(x, n[0]), n[1]), "gelu"), n[2]), n[3]);

export function makeJepa(o: Rules, seed: number): Jepa {
  const r = rng(seed);
  const eye = two(SIDE * SIDE, 40, o.dim, r);
  const slowEye = eye.map((t) => tensor(t.rows, t.cols, [], t.v.slice())) as Two;
  const guess = two(o.dim + 2, 40, o.goal === "summary" ? o.dim : SIDE * SIDE, r);
  return { eye, slowEye, guess, s: adam([...eye, ...guess]), r };
}
export const look = (eye: Two, pictures: Mat): Mat => table(through(eye, constant(pictures)));
const withPush = (z: Tensor, push: Mat): Tensor => {
  const o = tensor(z.rows, z.cols + 2, [z]);
  for (let i = 0; i < z.rows; i++) { for (let j = 0; j < z.cols; j++) o.v[i * o.cols + j] = z.v[i * z.cols + j]; o.v[i * o.cols + z.cols] = push[i][0]; o.v[i * o.cols + z.cols + 1] = push[i][1]; }
  o.back = () => { for (let i = 0; i < z.rows; i++) for (let j = 0; j < z.cols; j++) z.g[i * z.cols + j] += o.g[i * o.cols + j]; };
  return o;
};
export const foresee = (m: Jepa, z: Mat, push: Mat): Mat => table(through(m.guess, withPush(constant(z), push)));

/** VICReg's guard: every number of the summary should vary (spread at least 1), and no two should say the same. */
export function apart(z: Tensor): Tensor {
  const [n, d] = [z.rows, z.cols];
  const o = tensor(1, 1, [z]);
  const mid = range(d).map((j) => mean(range(n).map((i) => z.v[i * d + j])));
  const at = (i: number, j: number) => z.v[i * d + j] - mid[j];
  const cov = range(d).map((a) => range(d).map((b) => { let s = 0; for (let i = 0; i < n; i++) s += at(i, a) * at(i, b); return s / (n - 1); }));
  const sd = cov.map((row, j) => Math.sqrt(row[j] + 1e-4));
  sd.forEach((s) => { o.v[0] += Math.max(0, 1 - s) / d; });
  cov.forEach((row, a) => row.forEach((c, b) => { if (a !== b) o.v[0] += (c * c) / d; }));
  o.back = () => {
    for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) {
      let g = sd[j] < 1 ? -at(i, j) / (sd[j] * (n - 1) * d) : 0;
      for (let b = 0; b < d; b++) if (b !== j) g += (4 * cov[j][b] * at(i, b)) / (d * (n - 1));
      z.g[i * d + j] += o.g[0] * g;
    }
  };
  return o;
}

export function jepaStep(m: Jepa, o: Rules, batch = 48): number {
  const moves = range(batch).map(() => move(m.r));
  const before = constant(moves.map((q) => picture(q.x, q.y, o.flicker, m.r)));
  const after = constant(moves.map((q) => picture(q.x + q.dx, q.y + q.dy, o.flicker, m.r)));
  const push = moves.map((q) => (o.told ? [q.dx / 2, q.dy / 2] : [0, 0]));
  const z = through(m.eye, before);
  const goal = o.goal === "pixels" ? after.v : o.slow ? through(m.slowEye, after).v : through(m.eye, after);
  const loss = miss(through(m.guess, withPush(z, push)), goal);
  backprop(o.guard && o.goal === "summary" ? plus(loss, apart(z)) : loss);
  adamStep([...m.eye, ...m.guess], m.s, o.lr, 5);
  const keep = o.slow ? 0.95 : 0;
  m.slowEye.forEach((t, k) => { for (let i = 0; i < t.v.length; i++) t.v[i] = keep * t.v[i] + (1 - keep) * m.eye[k].v[i]; });
  return loss.v[0];
}

/** Best straight-line reading of the ball's place from the summaries. Never used in training. */
export function readPlace(Z: Mat, places: Mat): (z: Vec) => Vec {
  const X = Z.map((z) => [...z, 1]);
  const d = X[0].length;
  const G = range(d).map((a) => range(d).map((b) => X.reduce((s, x) => s + x[a] * x[b], 0) + (a === b ? 1e-6 : 0)));
  const W = [0, 1].map((k) => solve(G, range(d).map((a) => X.reduce((s, x, i) => s + x[a] * places[i][k], 0))));
  return (z) => matvec(W, [...z, 1]);
}
/** Share of the ball's place that the summaries explain: 1 is all of it, 0 none. */
export function known(Z: Mat, places: Mat, read: (z: Vec) => Vec): number {
  const mid = [0, 1].map((k) => mean(places.map((p) => p[k])));
  const wrong = mean(Z.map((z, i) => { const p = read(z); return (p[0] - places[i][0]) ** 2 + (p[1] - places[i][1]) ** 2; }));
  return clamp(1 - wrong / mean(places.map((p) => (p[0] - mid[0]) ** 2 + (p[1] - mid[1]) ** 2)), 0, 1);
}
