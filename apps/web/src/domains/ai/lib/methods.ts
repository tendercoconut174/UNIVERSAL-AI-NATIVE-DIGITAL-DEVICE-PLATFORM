/** The maths behind the machine learning lessons on many features, honest testing, preparing data, kernels, maps and trying things out. */
import { clamp, dataset, dot, mean, normal, pick, range, rng, shuffle, softmax, solve, std, sum, transpose, type Mat, type Point, type Vec } from "./ml.ts";

/* ------------------------------------------------ regression with many features */
export type Columns = "size" | "both" | "copy";
/** Flats with a size, an age and a number of rooms that follows the size. The price depends on size and age alone. */
export function flats(n: number, tie: number, seed: number): { size: number; age: number; rooms: number; price: number }[] {
  const r = rng(seed);
  return range(n).map(() => {
    const size = normal(r), age = normal(r), rooms = tie * size + Math.sqrt(1 - tie * tie) * normal(r);
    return { size, age, rooms, price: 60 + 12 * size - 6 * age + normal(r, 0, 5) };
  });
}
const row = (f: { size: number; age: number; rooms: number }, use: Columns): Vec => (use === "size" ? [1, f.size] : use === "both" ? [1, f.size, f.age] : [1, f.size, f.age, f.rooms]);
/** Least squares with any number of columns: solve XᵀX w = Xᵀy. */
export function leastSquares(X: Mat, y: Vec, ridge = 0): Vec {
  const T = transpose(X);
  return solve(T.map((a, i) => T.map((b, j) => dot(a, b) + (i === j ? (i ? ridge : 0) + 1e-9 : 0))), T.map((a) => dot(a, y)));
}
export const rSquared = (y: Vec, guess: Vec): number => { const m = mean(y); return 1 - sum(y.map((v, i) => (v - guess[i]) ** 2)) / sum(y.map((v) => (v - m) ** 2)); };
export function priceModel(n: number, tie: number, use: Columns): { w: Vec; swing: number; known: number; fresh: number; dots: Mat } {
  const fit = (seed: number) => { const d = flats(n, tie, seed); return leastSquares(d.map((f) => row(f, use)), d.map((f) => f.price)); };
  const [d, test] = [flats(n, tie, 1), flats(500, tie, 999)];
  const w = fit(1), guess = (all: typeof d) => all.map((f) => dot(w, row(f, use)));
  return { w, swing: std(range(40).map((s) => fit(s + 1)[1])), known: rSquared(d.map((f) => f.price), guess(d)), fresh: rSquared(test.map((f) => f.price), guess(test)), dots: test.slice(0, 120).map((f, i) => [guess(test)[i], f.price]) };
}

/* -------------------------------------------------------------- mini-batches */
const TARGET = [1.2, -0.8];
export const batchData = (): { X: Mat; y: Vec } => { const r = rng(12); const X = range(512).map(() => [normal(r), normal(r)]); return { X, y: X.map((x) => dot(TARGET, x) + normal(r, 0, 1)) }; };
const DATA = batchData();
export const batchLoss = (w: Vec): number => mean(DATA.X.map((x, i) => (dot(w, x) - DATA.y[i]) ** 2));
export const batchBest = (): Vec => leastSquares(DATA.X.map((x) => [1e-9, ...x]), DATA.y).slice(1);
/** Gradient descent that looks at `batch` examples per step, until `read` examples were read. */
export function descendInBatches(batch: number, lr: number, read: number): Mat {
  const r = rng(5);
  let order: number[] = [];
  const path = [[-2, 2]];
  for (let done = 0; done + batch <= read && Math.hypot(...path[path.length - 1]) < 1e4; done += batch) {
    if (order.length < batch) order = shuffle(range(512), r);
    const now = order.splice(0, batch), w = path[path.length - 1];
    const miss = now.map((i) => dot(w, DATA.X[i]) - DATA.y[i]);
    path.push(w.map((v, j) => v - lr * 2 * mean(now.map((i, k) => miss[k] * DATA.X[i][j]))));
  }
  return path;
}

/* ------------------------------------------------------------------- softmax */
/** Kinds of fruit around a circle, by two measurements. */
export function fruit(kinds: number, spread: number, n: number, seed: number): { X: Mat; y: Vec } {
  const r = rng(seed);
  const y = range(n).map((i) => i % kinds);
  return { X: y.map((c) => { const a = (2 * Math.PI * c) / kinds + 0.5; return [0.55 * Math.cos(a) + normal(r, 0, spread), 0.55 * Math.sin(a) + normal(r, 0, spread)]; }), y };
}
export interface Softmax { W: Mat; b: Vec }
export const chances = (m: Softmax, x: Vec): Vec => softmax(m.W.map((w, k) => dot(w, x) + m.b[k]));
export function trainSoftmax(X: Mat, y: Vec, kinds: number, steps: number, lr = 2): Softmax {
  let m: Softmax = { W: range(kinds).map(() => [0, 0]), b: range(kinds).map(() => 0) };
  for (let t = 0; t < steps; t++) {
    // For each class: the chance it was given, minus 1 if it was the right one.
    const off = X.map((x, i) => chances(m, x).map((p, k) => p - +(k === y[i])));
    m = { W: m.W.map((w, k) => w.map((v, j) => v - lr * mean(off.map((o, i) => o[k] * X[i][j])))), b: m.b.map((v, k) => v - lr * mean(off.map((o) => o[k]))) };
  }
  return m;
}

/* ------------------------------------------------------------ cross-validation */
/** The share that k nearest neighbours gets right on some points after learning others. */
export const voteScore = (learn: Point[], ask: Point[], k = 5): number => mean(ask.map((q) => {
  const near = [...learn].sort((a, b) => (a.x - q.x) ** 2 + (a.y - q.y) ** 2 - (b.x - q.x) ** 2 - (b.y - q.y) ** 2).slice(0, k);
  return +(+(mean(near.map((p) => p.c)) > 0.5) === q.c);
}));
export const plain = (n: number, seed: number): Point[] => dataset("moons", n, 0.25, seed);
/** Each part is held back once, and the model learns from all the others. */
export function crossValidate(pts: Point[], folds: number, seed: number): Vec {
  const order = shuffle(range(pts.length), rng(seed));
  return range(folds).map((f) => voteScore(order.filter((_, i) => i % folds !== f).map((i) => pts[i]), order.filter((_, i) => i % folds === f).map((i) => pts[i])));
}

/* ---------------------------------------------------------------- data leakage */
export type Leak = "none" | "choose" | "twice" | "later";
const labels = (n: number, r: () => number): Vec => range(n).map(() => +(r() < 0.5));
const nearestMean = (X: Mat, y: Vec) => { const mid = [0, 1].map((c) => transpose(X.filter((_, i) => y[i] === c)).map(mean)); return (x: Vec) => +(sum(x.map((v, j) => (v - mid[1][j]) ** 2)) < sum(x.map((v, j) => (v - mid[0][j]) ** 2))); };
const nearestOne = (X: Mat, y: Vec) => (x: Vec) => y[X.reduce((best, z, i) => { const d = sum(z.map((v, j) => (v - x[j]) ** 2)); return d < best[0] ? [d, i] : best; }, [Infinity, 0])[1]];
/** Patients whose measurements say nothing about the illness. An honest test must land near 50%. */
export function leakTrial(leak: Leak, n: number, columns: number, seed: number): { test: number; use: number } {
  const r = rng(seed * 101);
  const people = (m: number) => { const y = labels(m, r); return { y, X: y.map(() => range(columns).map(() => normal(r))) }; };
  const all = people(n), fresh = people(300);
  let rowsOf = range(n).map((i) => ({ x: all.X[i], y: all.y[i] })), later = fresh.X;
  // Two scans of each person, nearly the same, in random order.
  if (leak === "twice") rowsOf = rowsOf.slice(0, n / 2).flatMap((q) => [q, { ...q, x: q.x.map((v) => v + normal(r, 0, 0.2)) }]);
  // A column that is filled in once the illness is known. In real use it is still empty.
  if (leak === "later") { rowsOf = rowsOf.map((q) => ({ ...q, x: [...q.x, 6 * q.y + normal(r)] })); later = fresh.X.map((x) => [...x, 0]); }
  const mixed = shuffle(rowsOf, r), cut = Math.round(n * 0.7), [learn, ask] = [mixed.slice(0, cut), mixed.slice(cut)];
  const looked = leak === "choose" ? mixed : learn;
  const pull = looked[0].x.map((_, j) => Math.abs(mean(looked.filter((q) => q.y).map((q) => q.x[j])) - mean(looked.filter((q) => !q.y).map((q) => q.x[j]))));
  const keep = leak === "twice" ? pull.map((_, j) => j) : range(pull.length).sort((a, b) => pull[b] - pull[a]).slice(0, 10);
  const cutTo = (x: Vec) => keep.map((j) => x[j]);
  const f = (leak === "twice" ? nearestOne : nearestMean)(learn.map((q) => cutTo(q.x)), learn.map((q) => q.y));
  return { test: mean(ask.map((q) => +(f(cutTo(q.x)) === q.y))), use: mean(later.map((x, i) => +(f(cutTo(x)) === fresh.y[i]))) };
}

/* --------------------------------------------------------------------- kernels */
export type Kernel = "linear" | "square" | "rbf";
export const alike = (kind: Kernel, gamma: number, a: Vec, b: Vec): number => (kind === "linear" ? dot(a, b) : kind === "square" ? (dot(a, b) + 1) ** 2 : Math.exp(-gamma * sum(a.map((v, i) => (v - b[i]) ** 2))));
export interface KernelModel { at: Mat; pull: Vec; kind: Kernel; gamma: number }
/** A support vector machine that sees the points only through their kernel values. Each point's pull is improved in turn. */
export function kernelSvm(pts: Point[], C: number, kind: Kernel, gamma: number, sweeps = 60): KernelModel {
  const at = pts.map((p) => [p.x, p.y]), y = pts.map((p) => (p.c ? 1 : -1));
  const K = at.map((a) => at.map((b) => alike(kind, gamma, a, b) + 1));
  const a = y.map(() => 0), f = y.map(() => 0);
  for (let t = 0; t < sweeps; t++) for (let i = 0; i < y.length; i++) {
    const now = clamp(a[i] + (1 - y[i] * f[i]) / K[i][i], 0, C), step = (now - a[i]) * y[i];
    if (step) { a[i] = now; for (let j = 0; j < y.length; j++) f[j] += step * K[i][j]; }
  }
  const hold = range(y.length).filter((i) => a[i] > 1e-6);
  return { at: hold.map((i) => at[i]), pull: hold.map((i) => a[i] * y[i]), kind, gamma };
}
export const askKernel = (m: KernelModel, x: number, y: number): number => sum(m.at.map((p, i) => m.pull[i] * (alike(m.kind, m.gamma, p, [x, y]) + 1)));
export const kernelScore = (m: KernelModel, pts: Point[]): number => mean(pts.map((p) => +(+(askKernel(m, p.x, p.y) > 0) === p.c)));

/* -------------------------------------------------------------- tuning settings */
/** log₁₀ of C and of gamma, from corner to corner of the map. */
export const SPAN = { c: [-2, 4], g: [-2, 3] };
const [LEARN, CHECK, FINAL] = [dataset("moons", 60, 0.2, 3), dataset("moons", 120, 0.2, 31), dataset("moons", 1000, 0.2, 32)];
const settingsAt = (u: number, v: number): [number, number] => [10 ** (SPAN.c[0] + u * (SPAN.c[1] - SPAN.c[0])), 10 ** (SPAN.g[0] + v * (SPAN.g[1] - SPAN.g[0]))];
export const checked = (u: number, v: number, final = false): number => { const [C, g] = settingsAt(u, v); return kernelScore(kernelSvm(LEARN, C, "rbf", g, 40), final ? FINAL : CHECK); };
/** Where to try: a regular grid, or anywhere. Both use the same number of tries. */
export function placesToTry(how: string, side: number, seed: number): Mat {
  const r = rng(seed * 13);
  return range(side * side).map((i) => (how === "grid" ? [(i % side + 0.5) / side, (Math.floor(i / side) + 0.5) / side] : [r(), r()]));
}

/* -------------------------------------------------------- one scale for all columns */
export type Scaling = "none" | "standard" | "minmax" | "robust";
/** Who takes a loan: it depends on age and income alike. One very rich person can be added. */
export function borrowers(n: number, seed: number, rich = false): { X: Mat; y: Vec } {
  const r = rng(seed);
  const X = range(n).map(() => [20 + 50 * r(), 20000 + 80000 * r()]);
  const y = X.map(([age, pay]) => +(((age - 45) / 25) * ((pay - 60000) / 40000) + normal(r, 0, 0.08) > 0));
  if (rich) { X[0] = [40, 5e6]; }
  return { X, y };
}
const quantile = (v: Vec, q: number): number => { const s = [...v].sort((a, b) => a - b); return s[Math.round(q * (s.length - 1))]; };
/** What to subtract from each column, and what to divide by. Worked out from the training rows. */
export function scaler(X: Mat, how: Scaling): { from: Vec; by: Vec } {
  const cols = transpose(X);
  return {
    from: cols.map((c) => (how === "none" ? 0 : how === "standard" ? mean(c) : how === "minmax" ? Math.min(...c) : quantile(c, 0.5))),
    by: cols.map((c) => (how === "none" ? 1 : how === "standard" ? std(c) : how === "minmax" ? Math.max(...c) - Math.min(...c) : quantile(c, 0.75) - quantile(c, 0.25)) || 1),
  };
}
export const rescale = (X: Mat, s: { from: Vec; by: Vec }): Mat => X.map((x) => x.map((v, j) => (v - s.from[j]) / s.by[j]));
/** The k nearest rows to one row, and the share of a typical distance that comes from the second column. */
export function nearestRows(X: Mat, x: Vec, k: number): { rows: number[]; second: number } {
  const rows = range(X.length).sort((a, b) => sum(X[a].map((v, j) => (v - x[j]) ** 2)) - sum(X[b].map((v, j) => (v - x[j]) ** 2))).slice(0, k);
  const part = (j: number) => quantile(X.map((z) => (z[j] - x[j]) ** 2), 0.5);
  return { rows, second: part(1) / (part(0) + part(1)) };
}

/* ------------------------------------------------------------------- categories */
export type Written = "number" | "onehot" | "average";
/** Orders from many towns. Every town has its own usual amount. */
export function townOrders(towns: number, n: number, seed: number): { town: number[]; amount: Vec; usual: Vec } {
  const r = rng(77), usual = range(towns).map(() => normal(r, 50, 10)), q = rng(seed);
  const town = range(n).map(() => Math.min(towns - 1, Math.floor(towns * q() ** 2)));
  return { town, usual, amount: town.map((t) => usual[t] + normal(q, 0, 20)) };
}
/** What a linear model answers for each town, depending on how the town was written down. */
export function townGuess(d: { town: number[]; amount: Vec }, towns: number, how: Written, extra: number): Vec {
  const all = mean(d.amount);
  if (how === "number") { const [b, w] = leastSquares(d.town.map((t) => [1, t / towns]), d.amount); return range(towns).map((t) => b + (w * t) / towns); }
  return range(towns).map((t) => {
    const mine = d.amount.filter((_, i) => d.town[i] === t);
    if (!mine.length) return all;
    return how === "onehot" ? mean(mine) : (sum(mine) + extra * all) / (mine.length + extra);
  });
}
export const typicalMiss = (guess: Vec, truth: Vec): number => Math.sqrt(mean(guess.map((g, i) => (g - truth[i]) ** 2)));

/* --------------------------------------------------------------- missing values */
export type Why = "chance" | "age" | "itself";
export type Fill = "drop" | "mean" | "model";
/** Incomes that rise with age. Some are missing: by chance, more often among the young, or because they are high. */
export function survey(why: Why, share: number, n = 300, seed = 6): { age: number; pay: number; gone: boolean }[] {
  const r = rng(seed);
  const all = range(n).map(() => { const age = 20 + 45 * r(); return { age, pay: 15 + 0.9 * (age - 20) + normal(r, 0, 7), u: r() }; });
  // The more a row deserves to be missing, the earlier it is taken.
  const rank = all.map((p) => (why === "chance" ? p.u : why === "age" ? p.age / 45 + 0.5 * p.u : -p.pay / 40 + 0.5 * p.u));
  const limit = [...rank].sort((a, b) => a - b)[Math.max(0, Math.round(share * n) - 1)];
  return all.map((p, i) => ({ age: p.age, pay: p.pay, gone: share > 0 && rank[i] <= limit }));
}
export function fillIn(d: ReturnType<typeof survey>, how: Fill): { age: number; pay: number; gone: boolean }[] {
  const known = d.filter((p) => !p.gone);
  if (how === "drop") return known;
  const middle = mean(known.map((p) => p.pay));
  const [b, w] = leastSquares(known.map((p) => [1, p.age]), known.map((p) => p.pay));
  return d.map((p) => (p.gone ? { ...p, pay: how === "mean" ? middle : b + w * p.age } : p));
}

/* ------------------------------------------------- maps of many-sided data: t-SNE */
export type Many = "groups" | "noise" | "ring";
/** 90 points with 10 measurements each: three groups (two close, one far), pure noise, or a ring. */
export function manySided(kind: Many, n = 90, seed = 9): { X: Mat; kind: number[] } {
  const r = rng(seed);
  const homes = [range(10).map((j) => (j === 0 ? 4 : 0)), range(10).map((j) => (j === 1 ? 4 : 0)), range(10).map((j) => (j === 2 ? 30 : 0))];
  const which = range(n).map((i) => (kind === "ring" ? Math.floor((3 * i) / n) : i % 3));
  return { kind: which, X: which.map((c, i) => { const a = (2 * Math.PI * i) / n; const base = kind === "groups" ? homes[c] : kind === "ring" ? range(10).map((j) => 5 * Math.cos(a - (j * Math.PI) / 5)) : range(10).map(() => 0); return base.map((v) => v + normal(r, 0, kind === "ring" ? 0.3 : 1)); }) };
}
const gaps = (X: Mat): Mat => X.map((a) => X.map((b) => sum(a.map((v, j) => (v - b[j]) ** 2))));
/** For each point, chances that say who its neighbours are. The width is set so that about `perplexity` of them count. */
export function neighbourChances(X: Mat, perplexity: number): Mat {
  const D = gaps(X), n = X.length;
  const P = D.map((d, i) => {
    let [lo, hi, beta] = [0, Infinity, 1 / (2 * (mean(d) || 1))], p: Vec = [];
    for (let t = 0; t < 50; t++) {
      const near = Math.min(...d.filter((_, j) => j !== i));
      const w = d.map((v, j) => (j === i ? 0 : Math.exp(-beta * (v - near)))), s = sum(w);
      p = w.map((v) => v / s);
      const wide = 2 ** -sum(p.map((v) => (v > 0 ? v * Math.log2(v) : 0)));
      if (Math.abs(wide - perplexity) < 0.01) break;
      if (wide > perplexity) { lo = beta; beta = hi === Infinity ? beta * 2 : (beta + hi) / 2; } else { hi = beta; beta = (lo + beta) / 2; }
    }
    return p;
  });
  return P.map((row, i) => row.map((v, j) => Math.max((v + P[j][i]) / (2 * n), 1e-12)));
}
export interface Mapped { Y: Mat; speed: Mat; t: number }
export const firstMap = (n: number, seed = 2): Mapped => { const r = rng(seed); return { Y: range(n).map(() => [normal(r, 0, 0.01), normal(r, 0, 0.01)]), speed: range(n).map(() => [0, 0]), t: 0 }; };
/** One step: neighbours pull each other closer, everybody pushes everybody else away. */
export function mapStep(m: Mapped, P: Mat): Mapped {
  const near = gaps(m.Y).map((d, i) => d.map((v, j) => (i === j ? 0 : 1 / (1 + v)))), all = sum(near.map(sum));
  const early = m.t < 80 ? 4 : 1, hold = m.t < 80 ? 0.5 : 0.8;
  const speed = m.Y.map((a, i) => [0, 1].map((k) => { let g = 0; for (let j = 0; j < m.Y.length; j++) g += 4 * (early * P[i][j] - near[i][j] / all) * near[i][j] * (a[k] - m.Y[j][k]); return hold * m.speed[i][k] - 30 * g; }));
  const Y = m.Y.map((a, i) => a.map((v, k) => v + speed[i][k])), mid = transpose(Y).map(mean);
  return { Y: Y.map((a) => a.map((v, k) => v - mid[k])), speed, t: m.t + 1 };
}
/** The share of each point's 10 nearest neighbours that are still among its 10 nearest on the map. */
export function keptNeighbours(X: Mat, Y: Mat, k = 10): number {
  const near = (M: Mat) => gaps(M).map((d, i) => new Set(range(d.length).filter((j) => j !== i).sort((a, b) => d[a] - d[b]).slice(0, k)));
  const [a, b] = [near(X), near(Y)];
  return mean(a.map((s, i) => [...s].filter((j) => b[i].has(j)).length / k));
}

/* ---------------------------------------------------------- people of similar taste */
/** How alike two people rate, over the films that both have rated, compared with what each usually gives. */
export function sameTaste(a: Vec, b: Vec, sa: boolean[], sb: boolean[]): number {
  const both = range(a.length).filter((j) => sa[j] && sb[j]);
  if (both.length < 2) return 0;
  const usual = (v: Vec, s: boolean[]) => mean(v.filter((_, j) => s[j]));
  const [x, y] = [both.map((j) => a[j] - usual(a, sa)), both.map((j) => b[j] - usual(b, sb))];
  return dot(x, y) / (Math.sqrt(dot(x, x) * dot(y, y)) || 1);
}
/** Guess a rating from the k most similar people who know the film. */
export function guessByTaste(full: Mat, seen: boolean[][], i: number, j: number, k: number): { guess: number; from: { who: number; alike: number }[] } {
  const usual = full.map((v, q) => mean(v.filter((_, c) => seen[q][c])));
  const from = range(full.length).filter((q) => q !== i && seen[q][j]).map((who) => ({ who, alike: sameTaste(full[i], full[who], seen[i], seen[who]) })).filter((q) => q.alike > 0).sort((a, b) => b.alike - a.alike).slice(0, k);
  const weight = sum(from.map((q) => q.alike));
  return { from, guess: clamp(usual[i] + (weight ? sum(from.map((q) => q.alike * (full[q.who][j] - usual[q.who]))) / weight : 0), 1, 5) };
}

/* ------------------------------------------------------------- a series in parts */
/** Sales per day: a line, a weekly rhythm and noise. */
export function sales(o: { rise: number; week: number; noise: number }, days = 84, seed = 4): Vec {
  const r = rng(seed), rhythm = [-8, -10, -6, -2, 6, 14, 6];
  return range(days).map((d) => 100 + o.rise * d + (o.week * rhythm[d % 7]) / 10 + normal(r, 0, o.noise));
}
/** Moving average, then the usual distance for each place in the rhythm, then what is left. */
export function takeApart(y: Vec, rhythm: number): { trend: (number | null)[]; season: Vec; rest: (number | null)[]; explained: number } {
  const n = y.length, half = rhythm >> 1;
  // An even rhythm needs half a day at each end.
  const trend = y.map((_, d) => { if (d < half || d >= n - half) return null; const w = range(2 * half + 1).map((i) => (rhythm % 2 === 0 && (i === 0 || i === 2 * half) ? 0.5 : 1)); return sum(w.map((v, i) => v * y[d - half + i])) / rhythm; });
  const usual = range(rhythm).map((k) => mean(y.flatMap((v, d) => (d % rhythm === k && trend[d] !== null ? [v - (trend[d] as number)] : []))));
  const off = mean(usual), season = y.map((_, d) => usual[d % rhythm] - off);
  const rest = y.map((v, d) => (trend[d] === null ? null : v - (trend[d] as number) - season[d]));
  const flat = y.flatMap((v, d) => (trend[d] === null ? [] : [v - (trend[d] as number)])), left = rest.filter((v): v is number => v !== null);
  return { trend, season, rest, explained: clamp(1 - std(left) ** 2 / (std(flat) ** 2 || 1), 0, 1) };
}
/** How alike the series is to itself `lag` days earlier, after the line through it was removed. */
export function selfAlike(y: Vec, lag: number): number {
  const [b, w] = leastSquares(y.map((_, d) => [1, d]), y), z = y.map((v, d) => v - b - w * d);
  return sum(z.slice(lag).map((v, d) => v * z[d])) / (sum(z.map((v) => v * v)) || 1);
}

/* ----------------------------------------------------------- trying and choosing */
export type Curious = "never" | "sometimes" | "bounds" | "belief";
/** Adverts with an unknown chance of a click. `lost` counts the clicks that the best one would have brought. */
export function runBandit(how: Curious, eps: number, chance: Vec, tries: number, seed: number): { shown: number[]; clicks: number[]; lost: Vec; right: Vec } {
  const r = rng(seed * 37), n = chance.map(() => 0), hit = chance.map(() => 0), best = Math.max(...chance), lost: Vec = [0], right: Vec = [];
  // A Beta draw as a ratio of two sums of exponentials.
  const gamma = (k: number) => -sum(range(k).map(() => Math.log(1 - r())));
  const top = (v: Vec) => { const m = Math.max(...v); return pick(v.map((x) => +(x === m)), r); };
  for (let t = 0; t < tries; t++) {
    const unseen = n.indexOf(0);
    const a = how === "belief" ? top(n.map((c, i) => { const x = gamma(hit[i] + 1); return x / (x + gamma(c - hit[i] + 1)); }))
      : unseen >= 0 ? unseen
      : how === "sometimes" && r() < eps ? Math.floor(r() * n.length)
      : top(n.map((c, i) => hit[i] / c + (how === "bounds" ? Math.sqrt((0.5 * Math.log(t + 1)) / c) : 0)));
    n[a]++; hit[a] += +(r() < chance[a]);
    lost.push(lost[t] + best - chance[a]); right.push(+(chance[a] === best));
  }
  return { shown: n, clicks: hit, lost, right };
}

/* ------------------------------------------------------- the worth of a way to act */
export const CLIFF = [".......", ".#####.", "S.....G", "..PPP.."];
const [HIGH, WIDE] = [CLIFF.length, CLIFF[0].length], TURN = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const squareAt = (s: number) => CLIFF[Math.floor(s / WIDE)][s % WIDE];
const goTo = (s: number, a: number): number => { const [i, j] = [Math.floor(s / WIDE) + TURN[a][0], (s % WIDE) + TURN[a][1]]; return i < 0 || j < 0 || i >= HIGH || j >= WIDE || CLIFF[i][j] === "#" ? s : i * WIDE + j; };
const pay = (s: number) => (squareAt(s) === "G" ? 1 : squareAt(s) === "P" ? -1 : -0.04);
/** What an action is worth: the pay for where it leads, plus the discounted worth of that place. A slip goes sideways. */
export function worthOf(V: Vec, s: number, a: number, gamma: number, slip: number): number {
  return sum([[a, 1 - slip], [(a + 1) % 4, slip / 2], [(a + 3) % 4, slip / 2]].map(([b, p]) => { const to = goTo(s, b); return p * (pay(to) + ("GP".includes(squareAt(to)) ? 0 : gamma * V[to])); }));
}
/** 0 up, 1 right, 2 down, 3 left, one row per row of the map. */
const WAYS: Record<string, string[]> = { short: ["1111112", "0#####2", "111111G", "00PPP00"], long: ["1111112", "0#####2", "033331G", "03PPP10"] };
export type Way = "short" | "long" | "random" | "best";
export function judgeWay(way: Way, gamma: number, slip: number): { V: Vec; act: (number | null)[]; start: number } {
  const all = range(HIGH * WIDE).filter((s) => ".S".includes(squareAt(s)));
  let V: Vec = range(HIGH * WIDE).map(() => 0);
  const value = (V: Vec, s: number) => { const q = range(4).map((a) => worthOf(V, s, a, gamma, slip)); return way === "random" ? mean(q) : way === "best" ? Math.max(...q) : q[+WAYS[way][Math.floor(s / WIDE)][s % WIDE]]; };
  for (let t = 0; t < 400; t++) { const next = [...V]; all.forEach((s) => (next[s] = value(V, s))); V = next; }
  const act = range(HIGH * WIDE).map((s) => { if (!all.includes(s) || way === "random") return null; if (way !== "best") return +WAYS[way][Math.floor(s / WIDE)][s % WIDE]; const q = range(4).map((a) => worthOf(V, s, a, gamma, slip)); return q.indexOf(Math.max(...q)); });
  return { V, act, start: V[CLIFF.join("").indexOf("S")] };
}
