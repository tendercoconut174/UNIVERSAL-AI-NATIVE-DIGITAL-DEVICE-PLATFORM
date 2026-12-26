import { matmul, matvec, mean, norm, normal, range, rng, shuffle, std, sum, topEigen, transpose, type Mat, type Vec } from "./ml.ts";

/* -------------------------------------------------------------- vectors */
/** Three ways to measure how long an arrow is. */
export const lengthBy = (v: Vec, how: string): number => (how === "l1" ? sum(v.map(Math.abs)) : how === "max" ? Math.max(...v.map(Math.abs)) : norm(v));
export const det2 = (M: Mat): number => M[0][0] * M[1][1] - M[0][1] * M[1][0];
/** How many directions the columns of a 2 × 2 matrix really reach. */
export const rank2 = (M: Mat, tiny = 1e-6): number => (Math.abs(det2(M)) > tiny ? 2 : M.flat().some((v) => Math.abs(v) > tiny) ? 1 : 0);
export const inverse2 = (M: Mat): Mat | null => {
  const d = det2(M);
  return Math.abs(d) < 1e-9 ? null : [[M[1][1] / d, -M[0][1] / d], [-M[1][0] / d, M[0][0] / d]];
};

/* ------------------------------------------------------------- matrices */
export const MOVES: Record<string, Mat> = { rotate: [[0, -1], [1, 0]], stretch: [[2, 0], [0, 1]], shear: [[1, 1], [0, 1]], flip: [[-1, 0], [0, 1]], half: [[0.5, 0], [0, 0.5]] };
/** The corners of a letter F: not symmetric, so every turn and flip shows. */
export const LETTER: Mat = [[0, 0], [0, 2], [1.2, 2], [1.2, 1.6], [0.4, 1.6], [0.4, 1.2], [1, 1.2], [1, 0.8], [0.4, 0.8], [0.4, 0], [0, 0]];
/** Move every point, spoil it with small errors, and undo the move. */
export function thereAndBack(M: Mat, error: number, seed = 4): { moved: Mat; back: Mat | null; miss: number } {
  const r = rng(seed), undo = inverse2(M);
  const moved = LETTER.map((q) => matvec(M, q).map((v) => v + normal(r, 0, error)));
  const back = undo && moved.map((q) => matvec(undo, q));
  return { moved, back, miss: back ? mean(back.map((q, i) => norm(q.map((v, j) => v - LETTER[i][j])))) : Infinity };
}
/** Pictures of 24 × 24 pixels with more or less structure. */
export function tile(kind: string): Mat {
  const r = rng(3);
  return range(24).map((y) => range(24).map((x) => (kind === "checks" ? (Math.floor(x / 4) % 2 === Math.floor(y / 6) % 2 ? 0.9 : 0.15) : kind === "ring" ? Math.exp(-((Math.hypot(x - 11.5, y - 11.5) - 7.5) ** 2) / 3) : r())));
}
/** The singular values of a matrix, largest first, with the arrows that belong to them. */
export function singular(M: Mat, k: number): { value: number; left: Vec; right: Vec }[] {
  const found = topEigen(matmul(transpose(M), M), k), top = Math.sqrt(found[0].value);
  // Below a millionth of the largest there is only rounding error left.
  return found.map(({ value: square, vector }) => {
    const value = Math.sqrt(Math.max(0, square)), real = value > 1e-6 * top;
    return { value: real ? value : 0, right: vector, left: matvec(M, vector).map((v) => (real ? v / value : 0)) };
  });
}
export const putTogether = (parts: { value: number; left: Vec; right: Vec }[]): Mat => parts[0].left.map((_, i) => parts[0].right.map((_, j) => sum(parts.map((s) => s.value * s.left[i] * s.right[j]))));

/* --------------------------------------------------------------- chance */
export const EVENTS: Record<string, { name: string; dice: number; p: number; happens: (d: number[]) => boolean }> = {
  six: { name: "a six", dice: 1, p: 1 / 6, happens: (d) => d[0] === 6 },
  even: { name: "an even number", dice: 1, p: 1 / 2, happens: (d) => d[0] % 2 === 0 },
  double: { name: "two sixes with two dice", dice: 2, p: 1 / 36, happens: (d) => d[0] === 6 && d[1] === 6 },
  any: { name: "at least one six in four throws", dice: 4, p: 1 - (5 / 6) ** 4, happens: (d) => d.includes(6) },
};
/** How often the event has happened after 1, 2, … n tries. */
export function tries(event: string, n: number, seed: number): number[] {
  const r = rng(seed), e = EVENTS[event];
  let hits = 0;
  return range(n).map(() => (hits += +e.happens(range(e.dice).map(() => 1 + Math.floor(r() * 6)))));
}
export const median = (v: Vec): number => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** The chance of exactly 0, 1, 2 … successes. */
export function binomial(n: number, p: number): Vec {
  return range(n + 1).map((k) => range(k).reduce((c, i) => (c * (n - i)) / (i + 1), 1) * p ** k * (1 - p) ** (n - k));
}
export function poisson(rate: number, upTo: number): Vec {
  const out = [Math.exp(-rate)];
  for (let k = 1; k <= upTo; k++) out.push((out[k - 1] * rate) / k);
  return out;
}
export const covariance = (a: Vec, b: Vec): number => { const [ma, mb] = [mean(a), mean(b)]; return mean(a.map((x, i) => (x - ma) * (b[i] - mb))); };
export const correlation = (a: Vec, b: Vec): number => covariance(a, b) / (std(a) * std(b) || 1);
/** Pairs of values that are tied together by a line, by a curve, or only by one stray point. */
export function pairs(shape: string, strength: number, n = 80, seed = 15): Mat {
  const r = rng(seed);
  return range(n).map((i) => {
    const x = normal(r), e = normal(r), even = -2 + (4 * i) / (n - 1);
    if (shape === "curve") return [even, even * even - 1.3 + 0.25 * e];
    if (shape === "stray") return i ? [0.35 * x, 0.35 * e] : [4, 4];
    return [x, strength * x + Math.sqrt(1 - strength ** 2) * e];
  });
}

/* ----------------------------------------------------------- statistics */
/** The logarithm of how likely the values are if they come from this bell curve. */
export const logLikelihood = (xs: Vec, mu: number, sd: number): number => sum(xs.map((x) => -((x - mu) ** 2) / (2 * sd * sd) - Math.log(sd * Math.sqrt(2 * Math.PI))));
export const HEIGHTS = [158, 163, 165, 168, 171, 177];
/** Two groups of people. The second one is `effect` better on average. */
export function twoGroups(effect: number, n: number, seed: number): [Vec, Vec] {
  const r = rng(seed);
  return [range(n).map(() => normal(r, 50, 10)), range(n).map(() => normal(r, 50 + effect, 10))];
}
/** Mix up who was in which group, again and again, and write down the difference each time. */
export function mixUp(a: Vec, b: Vec, rounds = 2000): { seen: number; byLuck: Vec; p: number } {
  const r = rng(11), all = [...a, ...b], seen = mean(b) - mean(a);
  const byLuck = range(rounds).map(() => { const m = shuffle(all, r); return mean(m.slice(a.length)) - mean(m.slice(0, a.length)); });
  return { seen, byLuck, p: byLuck.filter((d) => Math.abs(d) >= Math.abs(seen) - 1e-9).length / rounds };
}

/* ---------------------------------------------------------- information */
/** The shortest yes-or-no codes for these chances (Huffman). What never happens, or always, needs none. */
export function shortCodes(p: Vec): string[] {
  const codes = p.map(() => "");
  let piles = p.flatMap((v, i) => (v > 0 ? [{ v, who: [i] }] : []));
  while (piles.length > 1) {
    piles = piles.sort((a, b) => a.v - b.v);
    const [x, y, ...rest] = piles;
    y.who.forEach((i) => (codes[i] = "0" + codes[i]));
    x.who.forEach((i) => (codes[i] = "1" + codes[i]));
    piles = [...rest, { v: x.v + y.v, who: [...x.who, ...y.who] }];
  }
  return codes;
}

/* --------------------------------------------------------- optimization */
export const WISH = [4, 3];
/** What you lose by standing at (x, y) instead of at your wish. */
export const regret = (x: number, y: number): number => (x - WISH[0]) ** 2 + (y - WISH[1]) ** 2;
/** The best place if every unit of x + y costs `price` on top. */
export const bestAt = (price: number): Vec => WISH.map((w) => w - price / 2);
/** The price at which exactly the budget is spent. */
export const rightPrice = (budget: number): number => Math.max(0, sum(WISH) - budget);
