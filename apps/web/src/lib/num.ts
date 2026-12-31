/** Numbers, lists and repeatable chance: what the shared charts and the labs of every domain need. */
export type Vec = number[];
export type Mat = number[][];
export type Point = { x: number; y: number; c: number };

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

export const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** A stable number from a name (FNV-1a), so the same name always seeds the same shuffle. */
export function seedOf(name: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/**
 * The order to show `count` things in, shuffled by name: the same name always
 * gives the same order (so server and browser agree, and a re-render never
 * moves anything), while different names spread every position evenly.
 */
export function orderOf(count: number, name: string): number[] {
  return shuffle(range(count), rng(seedOf(name)));
}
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
