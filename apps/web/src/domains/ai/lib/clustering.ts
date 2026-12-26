import { kmeansStep, mean, nearest, normal, range, rng, shuffle, std, sum, transpose, type Mat, type Vec } from "./ml.ts";

/* ----------------------------------------------------------------- data */
/** Sixty customers of a shop: visits a month and rupees spent a month. `kind` is what really made them, or 0 for all if there are no groups. */
export function customers(groups: boolean): { X: Mat; kind: number[] } {
  const r = rng(5);
  const homes = [[5, 700], [20, 1100], [7, 3700]];
  const kind = range(60).map((i) => (groups ? i % 3 : 0));
  return { kind, X: kind.map((k) => (groups ? [homes[k][0] + normal(r, 0, 2), homes[k][1] + normal(r, 0, 330)] : [1 + 27 * r(), 200 + 4400 * r()])) };
}
/** Every column shifted to mean 0 and stretched to spread 1, so that no unit counts more than another. */
export function standardise(X: Mat): Mat {
  const cols = transpose(X).map((c) => [mean(c), std(c) || 1]);
  return X.map((row) => row.map((v, j) => (v - cols[j][0]) / cols[j][1]));
}

const HOMES = [[-0.62, 0.5], [0.6, 0.55], [0.02, -0.1], [-0.6, -0.62], [0.66, -0.6]];
/** Round crowds around the first `groups` of five places. */
export function crowds(groups: number, spread: number, n = 120, seed = 14): Mat {
  const r = rng(seed);
  return range(n).map((i) => HOMES[i % groups].map((v) => v + normal(r, 0, spread)));
}

export type Form = "crowds" | "moons" | "rings" | "bridge" | "uneven";
/** Points and the group that each was made for. -1 marks strays that belong nowhere. */
export function shapes(form: Form, strays = 0, seed = 7): { X: Mat; kind: number[] } {
  const r = rng(seed), X: Mat = [], kind: number[] = [];
  const add = (x: number, y: number, k: number, s: number) => { X.push([x + normal(r, 0, s), y + normal(r, 0, s)]); kind.push(k); };
  if (form === "crowds") for (const i of range(120)) { const [x, y] = [[-0.55, 0.45], [0.55, 0.4], [0, -0.55]][i % 3]; add(x, y, i % 3, 0.11); }
  if (form === "moons") for (const i of range(160)) { const a = Math.PI * r(), k = i % 2; add(k ? 0.28 + 0.55 * Math.cos(a) : -0.28 + 0.55 * Math.cos(a), k ? 0.15 - 0.6 * Math.sin(a) : -0.15 + 0.6 * Math.sin(a), k, 0.045); }
  if (form === "rings") for (const i of range(180)) { const k = +(i % 3 > 0), a = 2 * Math.PI * r(), d = k ? 0.8 : 0.28; add(d * Math.cos(a), d * Math.sin(a), k, 0.04); }
  if (form === "bridge") { for (const i of range(28)) add(i % 2 ? 0.6 : -0.6, 0, i % 2, 0.13); for (const i of range(5)) add(-0.3 + i * 0.15, 0, i < 3 ? 0 : 1, 0.012); }
  if (form === "uneven") for (const i of range(150)) { const k = i % 3; add([-0.6, -0.3, 0.42][k], [0.5, 0.5, -0.3][k], k, k < 2 ? 0.04 : 0.24); }
  for (let i = 0; i < strays; i++) { X.push([2 * r() - 1, 2 * r() - 1]); kind.push(-1); }
  return { X, kind };
}

/* -------------------------------------------------------------- k-means */
export const gap = (a: Vec, b: Vec): number => Math.hypot(...a.map((v, i) => v - b[i]));

/** K-means from several random starts. The run with the smallest total squared distance wins. */
export function kmeans(X: Mat, k: number, starts = 10): { group: number[]; centres: Mat; total: number } {
  let best = { group: X.map(() => 0), centres: X.slice(0, k), total: Infinity };
  for (let s = 0; s < starts; s++) {
    let centres = shuffle(X, rng(s * 31 + 1)).slice(0, k);
    for (let t = 0; t < 60; t++) {
      const next = kmeansStep(X, centres);
      const still = next.every((c, i) => gap(c, centres[i]) < 1e-9);
      centres = next;
      if (still) break;
    }
    const group = X.map((p) => nearest(centres, p));
    const total = sum(X.map((p, i) => gap(p, centres[group[i]]) ** 2));
    if (total < best.total) best = { group, centres, total };
  }
  return best;
}

/** For every point: how much nearer it is to its own group than to the next one, from -1 to 1. */
export function silhouette(X: Mat, group: number[]): Vec {
  const names = [...new Set(group)];
  return X.map((p, i) => {
    const far = names.map((g) => X.filter((_, j) => group[j] === g && j !== i).map((q) => gap(p, q)));
    const own = far[names.indexOf(group[i])];
    if (!own.length || names.length < 2) return 0;
    const a = mean(own), b = Math.min(...far.filter((_, g) => names[g] !== group[i]).map(mean));
    return (b - a) / Math.max(a, b);
  });
}

/** Of all pairs of points, the share that both divisions treat alike: together in both, or apart in both. */
export function agreement(a: number[], b: number[]): number {
  let same = 0, all = 0;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) { all++; same += +((a[i] === a[j]) === (b[i] === b[j])); }
  return same / all;
}

/* ---------------------------------------------------------- hierarchical */
export type Linkage = "single" | "complete" | "average";
export interface Merge { a: number; b: number; at: number }
/** Joins the two closest groups again and again. Points are 0 to n - 1, and the group made by merge m is called n + m. */
export function mergeTree(X: Mat, linkage: Linkage): Merge[] {
  const groups = new Map<number, number[]>(X.map((_, i) => [i, [i]]));
  const merges: Merge[] = [];
  while (groups.size > 1) {
    let best: Merge = { a: -1, b: -1, at: Infinity };
    const list = [...groups];
    for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) {
      const far = list[i][1].flatMap((p) => list[j][1].map((q) => gap(X[p], X[q])));
      const at = linkage === "single" ? Math.min(...far) : linkage === "complete" ? Math.max(...far) : mean(far);
      if (at < best.at) best = { a: list[j][0], b: list[i][0], at };
    }
    groups.set(X.length + merges.length, [...groups.get(best.a)!, ...groups.get(best.b)!]);
    groups.delete(best.a);
    groups.delete(best.b);
    merges.push(best);
  }
  return merges;
}
/** The groups that exist once every merge up to this height is done. */
export function cutTree(n: number, merges: Merge[], height: number): number[] {
  const up = range(n + merges.length);
  merges.forEach((m, i) => { if (m.at <= height) up[m.a] = up[m.b] = n + i; });
  const top = (i: number): number => (up[i] === i ? i : top(up[i]));
  const names: number[] = [];
  return range(n).map((i) => { const t = top(i); if (!names.includes(t)) names.push(t); return names.indexOf(t); });
}

/* --------------------------------------------------------------- DBSCAN */
/** Groups of points that are linked by dense neighbourhoods. -1 is noise. */
export function dbscan(X: Mat, radius: number, enough: number): { group: number[]; core: boolean[] } {
  const near = X.map((p) => range(X.length).filter((j) => gap(p, X[j]) <= radius));
  const core = near.map((n) => n.length >= enough);
  const group = X.map(() => -1);
  let g = 0;
  for (let i = 0; i < X.length; i++) {
    if (!core[i] || group[i] >= 0) continue;
    const queue = [i];
    group[i] = g;
    for (let p; (p = queue.pop()) !== undefined; ) {
      if (!core[p]) continue;
      for (const q of near[p]) if (group[q] < 0) { group[q] = g; queue.push(q); }
    }
    g++;
  }
  return { group, core };
}

/* ----------------------------------------------------- Gaussian mixture */
/** One bell in two dimensions: its share of the points, its middle, and its shape as [xx, xy, yy]. */
export interface Bell { share: number; mid: Vec; form: Vec }
export function density(b: Bell, p: Vec): number {
  const [xx, xy, yy] = b.form, det = xx * yy - xy * xy, [u, v] = [p[0] - b.mid[0], p[1] - b.mid[1]];
  return Math.exp(-(yy * u * u - 2 * xy * u * v + xx * v * v) / det / 2) / (2 * Math.PI * Math.sqrt(det));
}
/** How much each bell is responsible for a point. The shares add up to 1. */
export function shares(bells: Bell[], p: Vec): Vec {
  const w = bells.map((b) => b.share * density(b, p)), all = sum(w) || 1e-300;
  return w.map((v) => v / all);
}
/** One round: work out all shares, then give every bell the average, spread and weight of its share of the points. */
export function emStep(X: Mat, bells: Bell[]): Bell[] {
  const s = X.map((p) => shares(bells, p));
  return bells.map((b, k) => {
    const n = sum(s.map((r) => r[k])) || 1e-9;
    const avg = (f: (p: Vec) => number) => sum(X.map((p, i) => s[i][k] * f(p))) / n;
    const mid = [avg((p) => p[0]), avg((p) => p[1])];
    // A little width is always kept, or a bell could shrink onto a single point.
    return { share: n / X.length, mid, form: [avg((p) => (p[0] - mid[0]) ** 2) + 1e-4, avg((p) => (p[0] - mid[0]) * (p[1] - mid[1])), avg((p) => (p[1] - mid[1]) ** 2) + 1e-4] };
  });
}
/** Average of the logarithm of how likely the mixture finds each point. Higher is better. */
export const fitOf = (X: Mat, bells: Bell[]): number => mean(X.map((p) => Math.log(sum(bells.map((b) => b.share * density(b, p))) + 1e-300)));
export function firstBells(X: Mat, k: number, seed: number): Bell[] {
  return shuffle(X, rng(seed * 17 + 3)).slice(0, k).map((mid) => ({ share: 1 / k, mid, form: [0.08, 0, 0.08] }));
}
export type Blend = "stretched" | "overlap" | "round";
/** Two groups: long and slanted, overlapping with different widths, or round and apart. */
export function blend(kind: Blend): { X: Mat; kind: number[] } {
  const r = rng(23);
  const of = range(200).map((i) => i % 2);
  return { kind: of, X: of.map((k) => {
    const [a, b] = [normal(r), normal(r)];
    if (kind === "stretched") return [0.42 * a, 0.3 * a + 0.07 * b + (k ? 0.22 : -0.22)];
    if (kind === "overlap") return k ? [0.28 + 0.3 * a, 0.3 * b] : [-0.3 + 0.12 * a, 0.12 * b];
    return [(k ? 0.5 : -0.5) + 0.14 * a, (k ? 0.35 : -0.35) + 0.14 * b];
  }) };
}
