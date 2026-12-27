/** Small, complete experiments for the newer lessons on research. Everything is worked out on the spot. */
import { argmax, clamp, dataset, flatten, forward, makeNet, mean, normal, optInit, predict, range, rng, shuffle, solve, softmax, sum, trainEpoch, transpose, unflatten, type Mat, type Net, type Point, type Vec } from "./ml.ts";

/* ----------------------------------------------------- activation patching */
/** A tiny transformer without training: two attention heads whose weights are set by hand, so that it continues a repeated text. */
export const SEATS = 6;
export const NAMES = ["k", "b", "f", "m", "d", "h"];
export const TEXTS: Record<string, { say: string; a: string; b: string }> = {
  answer: { say: "The letter that was copied", a: "kbfdkb", b: "kbmdkb" },
  last: { say: "The last letter", a: "kbfdkb", b: "kbfdkd" },
  before: { say: "The letter in place 2", a: "kbfdkb", b: "khfdkb" },
};
/** What each place holds: its own letter, a note about the letter before it, and the letter it has copied. */
export type Notes = { own: Vec; before: Vec; copied: Vec }[];
const unit = (i: number): Vec => NAMES.map((_, j) => +(i === j));
const blend = (weights: Vec, rows: Mat): Vec => NAMES.map((_, k) => sum(weights.map((w, i) => w * rows[i][k])));
const inner = (a: Vec, b: Vec): number => sum(a.map((v, i) => v * b[i]));
/** Runs the text through both layers. `patch` replaces what one place holds at one stage: 0 the letters, 1 after layer 1, 2 after layer 2. */
export function readText(text: string, patch?: { stage: number; place: number; from: Notes[] }): { stages: Notes[]; odds: Vec } {
  const none = NAMES.map(() => 0);
  const swap = (s: Notes, stage: number): Notes => (patch?.stage === stage ? s.map((v, i) => (i === patch.place ? patch.from[stage][i] : v)) : s);
  const letters = swap([...text].map((t) => ({ own: unit(NAMES.indexOf(t)), before: none, copied: none })), 0);
  // Layer 1: every place looks at the place before it and writes that letter down.
  const one = swap(letters.map((s, i) => ({ ...s, before: i ? blend(softmax(letters.slice(0, i + 1).map((_, j) => (j === i - 1 ? 6 : 0))), letters.map((l) => l.own)) : none })), 1);
  // Layer 2: every place looks for a note that names its own letter, and copies the letter that stands there.
  const two = swap(one.map((s, i) => ({ ...s, copied: blend(softmax(one.slice(0, i + 1).map((q) => 6 * inner(s.own, q.before))), one.map((q) => q.own)) })), 2);
  return { stages: [letters, one, two], odds: softmax(two[SEATS - 1].copied.map((v) => 6 * v)) };
}
/** For every stage and place: how far does the patch move the answer from text A to text B? 1 is all the way. */
export function patchMap(which: string): { right: number; other: number; a: Vec; b: Vec; moved: Mat; odds: Vec[][] } {
  const { a, b } = TEXTS[which], A = readText(a), B = readText(b), right = argmax(A.odds);
  const odds = range(3).map((stage) => range(SEATS).map((place) => readText(a, { stage, place, from: B.stages }).odds));
  return { right, other: argmax(B.odds), a: A.odds, b: B.odds, odds, moved: odds.map((row) => row.map((o) => (A.odds[right] - o[right]) / (A.odds[right] - B.odds[right]))) };
}

/* ----------------------------------------------------------- linear probes */
export const QUESTIONS_FOR_A_PROBE = { ring: "Is the point inside the ring?", right: "Is it in the right half?", coin: "Did a coin show heads?" } as const;
export type Asked = keyof typeof QUESTIONS_FOR_A_PROBE;
/** A network with two hidden layers of 12 units that learns to tell the inside of a ring from the outside. */
export function ringNet(trained: boolean): Net {
  const net = makeNet([2, 12, 12, 1], "tanh", 3), s = optInit(flatten(net).length), r = rng(8);
  const data = dataset("circle", 160, 0.04, 9).map((p) => ({ x: [p.x, p.y], y: p.c }));
  if (trained) for (let i = 0; i < 60; i++) trainEpoch(net, s, data, { opt: "adam", lr: 0.01 }, r);
  return net;
}
/** Fits a straight line through the numbers of one layer, with a little restraint. */
export function fitProbe(X: Mat, y: Vec, restraint = 0.1): Vec {
  const rows = X.map((x) => [...x, 1]), T = transpose(rows);
  const S = T.map((a, i) => T.map((b, j) => inner(a, b) + (i === j ? restraint : 0)));
  return solve(S, T.map((a) => inner(a, y.map((v) => 2 * v - 1))));
}
export const probeSays = (w: Vec, x: Vec): number => inner(w, [...x, 1]);
/** Trains a probe on `n` points and tests it on 200 others. `layer` 0 is the input itself. */
export function probe(net: Net, layer: number, asked: Asked, n: number, seed: number): { seen: number; fresh: number; w: Vec; test: { at: Vec; y: number; says: number }[] } {
  const r = rng(seed), coin = rng(seed + 50);
  const pts = [...shuffle(dataset("circle", 200, 0.04, 21), r), ...dataset("circle", 200, 0.04, 22)];
  const y = pts.map((p) => (asked === "ring" ? p.c : asked === "right" ? +(p.x > 0) : +(coin() < 0.5)));
  const X = pts.map((p) => forward(net, [p.x, p.y]).a[layer]);
  const w = fitProbe(X.slice(0, n), y.slice(0, n));
  const right = (from: number, to: number) => mean(range(to - from).map((i) => +(probeSays(w, X[from + i]) > 0 === !!y[from + i])));
  return { seen: right(0, n), fresh: right(200, 400), w, test: range(200).map((i) => ({ at: [pts[200 + i].x, pts[200 + i].y], y: y[200 + i], says: probeSays(w, X[200 + i]) })) };
}

/* ----------------------------------------------------------- model merging */
export const mixNets = (a: Net, b: Net, t: number): Net => {
  const out: Net = { ...a, W: a.W.map((m) => m.map((r) => [...r])), B: a.B.map((v) => [...v]) }, x = flatten(a), y = flatten(b);
  unflatten(out, x.map((v, i) => (1 - t) * v + t * y[i]));
  return out;
};
const asInput = (p: Point) => ({ x: [p.x, p.y], y: p.c });
export const hits = (net: Net, pts: Point[]): number => mean(pts.map((p) => +(predict(net, [p.x, p.y]) >= 0.5 === !!p.c)));
export const MOONS = { train: dataset("moons", 240, 0.05, 31), test: dataset("moons", 300, 0.05, 32) };
/** One pass after the other over the same points. */
export function teach(net: Net, pts: Point[], passes: number, seed: number): Net {
  const s = optInit(flatten(net).length), r = rng(seed);
  for (let i = 0; i < passes; i++) trainEpoch(net, s, pts.map(asInput), { opt: "adam", lr: 0.01 }, r);
  return net;
}
/** Two models of the same size. `together`: both go on from one model that has practised on 40 points. `halves`: A learns only the left side, and B only the right. */
export function twoModels(together: boolean, halves: boolean, seed = 1): { a: Net; b: Net } {
  const fresh = (s: number) => makeNet([2, 10, 10, 1], "tanh", s), start = teach(fresh(seed), MOONS.train.slice(0, 40), 40, 5);
  const side = (right: boolean) => (halves ? MOONS.train.filter((p) => p.x > 0.05 === right) : MOONS.train);
  return { a: teach(together ? mixNets(start, start, 0) : fresh(seed), side(false), 60, 6), b: teach(together ? mixNets(start, start, 0) : fresh(seed + 7), side(true), 60, 7) };
}
/** Asks both models and averages their answers. This needs twice the work at every question. */
export const bothSay = (a: Net, b: Net, pts: Point[]): number => mean(pts.map((p) => +((predict(a, [p.x, p.y]) + predict(b, [p.x, p.y])) / 2 >= 0.5 === !!p.c)));

/* ----------------------------------------------------------------- minimax */
export interface Knot2 { value: number; seen: boolean; best: number; kids: Knot2[]; leaf: boolean }
/** A made-up game in which each player has two moves. The numbers at the end are points for you. */
export function gameTree(depth: number, seed: number): Vec { const r = rng(seed); return range(2 ** depth).map(() => 1 + Math.floor(r() * 9)); }
/** Works backwards from the end. You take the largest value, the other player the smallest. With `skip`, lines that cannot matter are left out (alpha-beta). */
export function workBack(ends: Vec, skip: boolean, foe: "best" | "random" = "best"): { root: Knot2; looked: number } {
  let looked = 0;
  const go = (from: number, to: number, mine: boolean, lo: number, hi: number): Knot2 => {
    if (to - from === 1) { looked++; return { value: ends[from], seen: true, best: 0, kids: [], leaf: true }; }
    const mid = (from + to) / 2, kids: Knot2[] = [];
    let best = mine ? -Infinity : Infinity, at = 0;
    [[from, mid], [mid, to]].forEach(([a, b], i) => {
      if (skip && i && lo >= hi) { kids.push(unseen(b - a)); return; }
      const k = go(a, b, !mine, lo, hi);
      kids.push(k);
      if (mine ? k.value > best : k.value < best) { best = k.value; at = i; }
      if (mine) lo = Math.max(lo, best); else hi = Math.min(hi, best);
    });
    if (!mine && foe === "random") best = mean(kids.map((k) => k.value));
    return { value: best, seen: true, best: at, kids, leaf: false };
  };
  const unseen = (n: number): Knot2 => ({ value: NaN, seen: false, best: 0, leaf: n === 1, kids: n === 1 ? [] : [unseen(n / 2), unseen(n / 2)] });
  return { root: go(0, ends.length, true, -Infinity, Infinity), looked };
}
/** Puts the better line first at every turn, as a good first guess about the moves would. */
export function bestFirst(ends: Vec, mine = true): Vec {
  if (ends.length === 1) return ends;
  const h = ends.length / 2, [a, b] = [bestFirst(ends.slice(0, h), !mine), bestFirst(ends.slice(h), !mine)];
  const val = (e: Vec) => (e.length === 1 ? e[0] : workBackFor(e, !mine));
  return (mine ? val(a) >= val(b) : val(a) <= val(b)) ? [...a, ...b] : [...b, ...a];
}
const workBackFor = (e: Vec, mine: boolean): number => (e.length === 1 ? e[0] : (mine ? Math.max : Math.min)(workBackFor(e.slice(0, e.length / 2), !mine), workBackFor(e.slice(e.length / 2), !mine)));

/* -------------------------------------------------------- self-consistency */
/** Asks a model `votes` times and takes the answer that comes most often. `trap` is the share of questions that it misunderstands in the same way every time. */
export function askAgain(o: { right: number; votes: number; wrongs: number; trap: number }, times = 2000, seed = 1): number {
  const r = rng(seed);
  let won = 0;
  for (let q = 0; q < times; q++) {
    if (r() < o.trap) continue;
    const count = new Array(o.wrongs + 1).fill(0);
    for (let v = 0; v < o.votes; v++) count[r() < o.right ? 0 : 1 + Math.floor(r() * o.wrongs)]++;
    const top = Math.max(...count), tied = count.filter((c) => c === top).length;
    if (count[0] === top && r() < 1 / tied) won++;
  }
  return won / times;
}

/* ------------------------------------------------------ imitation learning */
export const ROAD = 1;
const DRIVE = 120;
export interface Seen { y: number; h: number; steer: number }
/** What the teacher does: steer back to the middle, and against the direction of travel. */
export const teacher = (y: number, h: number): number => clamp(-0.5 * y - 1.2 * h, -0.4, 0.4);
/** The pupil finds the most similar moment it was shown, and does what the teacher did there. */
export function pupil(shown: Seen[], y: number, h: number): number {
  let best = shown[0], near = Infinity;
  for (const s of shown) { const d = (s.y - y) ** 2 + 4 * (s.h - h) ** 2; if (d < near) { near = d; best = s; } }
  return best.steer;
}
/** Drives until the end or until the car leaves the road. `wind` pushes the car, `nudge` is a push on purpose while recording. */
export function drive(steer: (y: number, h: number) => number, wind: number, r: () => number, nudge = 0): { path: Vec; seen: Seen[]; off: boolean } {
  let y = 0, h = 0;
  const path = [0], seen: Seen[] = [];
  for (let t = 0; t < DRIVE; t++) {
    const s = steer(y, h);
    seen.push({ y, h, steer: teacher(y, h) });
    h += s + normal(r, 0, wind);
    if (nudge && r() < 0.08) h += (r() < 0.5 ? -1 : 1) * nudge;
    y += 0.25 * h;
    path.push(y);
    if (Math.abs(y) > ROAD) return { path, seen, off: true };
  }
  return { path, seen, off: false };
}
/** Records the teacher, then lets the pupil drive `rounds` times while the teacher writes down what they would have done there. */
export function schooling(o: { shown: number; rounds: number; nudge: boolean; calm: number; wind: number }, seed: number): { shown: Seen[]; runs: ReturnType<typeof drive>[]; example: Vec } {
  const r = rng(seed);
  let shown: Seen[] = [], example: Vec = [];
  while (shown.length < o.shown) { const d = drive(teacher, o.calm, r, o.nudge ? 0.5 : 0); if (!example.length) example = d.path; shown = shown.concat(d.seen); }
  shown = shown.slice(0, o.shown);
  for (let k = 0; k < o.rounds; k++) { const now = shown; shown = now.concat(range(3).flatMap(() => drive((y, h) => pupil(now, y, h), o.wind, r).seen)); }
  const test = rng(seed + 90);
  return { shown, example, runs: range(20).map(() => drive((y, h) => pupil(shown, y, h), o.wind, test)) };
}

/* ---------------------------------------------------------- roofline model */
/** Work of a few well-known jobs: calculations and bytes that have to come from memory. */
export const WORKLOADS = {
  add: { say: "Add two long lists", work: () => ({ sums: 1, bytes: 12 }) },
  word: { say: "Write a word with a language model", work: (batch: number) => ({ sums: 2 * batch, bytes: 1 }) },
  read: { say: "Read a prompt of 500 words", work: (batch: number) => ({ sums: 2 * 500 * batch, bytes: 1 }) },
} as const;
export type Job = keyof typeof WORKLOADS;
/** `peak` in billions of calculations per second, `road` in billions of bytes per second. */
export function roofline(job: Job, batch: number, peak: number, road: number): { per: number; speed: number; share: number; corner: number; waits: boolean } {
  const { sums, bytes } = WORKLOADS[job].work(batch), per = sums / bytes, speed = Math.min(peak, per * road);
  return { per, speed, share: speed / peak, corner: peak / road, waits: per * road < peak };
}

/* --------------------------------------------------------------- bootstrap */
/** Waiting times in minutes: most are short, a few are very long. */
export const waits = (n: number, r: () => number): Vec => range(n).map(() => Math.exp(normal(r, 1.5, 0.8)));
export const MEASURES = {
  mean: { say: "Mean", f: mean },
  median: { say: "Median", f: (v: Vec): number => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; } },
  slow: { say: "95% wait less than", f: (v: Vec): number => { const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(0.95 * s.length))]; } },
} as const;
export type Measure = keyof typeof MEASURES;
export const inner95 = (v: Vec): [number, number] => { const s = [...v].sort((a, b) => a - b); return [s[Math.floor(0.025 * s.length)], s[Math.min(s.length - 1, Math.floor(0.975 * s.length))]]; };
/** Draws `times` new samples out of the one sample, with repetition, and measures each. */
export function bootstrap(xs: Vec, f: (v: Vec) => number, times: number, r: () => number): Vec {
  return range(times).map(() => f(xs.map(() => xs[Math.floor(r() * xs.length)])));
}
/** The truth to compare with: many real samples of the same size. */
export const realSamples = (n: number, f: (v: Vec) => number, times = 1000): Vec => { const r = rng(77); return range(times).map(() => f(waits(n, r))); };

/* ---------------------------------------------------- multiple comparisons */
const tail = (z: number): number => { // chance beyond z in a normal distribution, two sides
  const t = 1 / (1 + 0.3275911 * (z / Math.SQRT2));
  return ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp((-z * z) / 2);
};
export type Rule = "each" | "bonferroni" | "bh";
/** Which of these p-values count as found, if 5% is the limit? */
export function findings(ps: Vec, rule: Rule, limit = 0.05): boolean[] {
  const n = ps.length;
  if (rule === "each") return ps.map((p) => p < limit);
  if (rule === "bonferroni") return ps.map((p) => p < limit / n);
  const order = [...ps].sort((a, b) => a - b), last = order.reduce((k, p, i) => (p <= (limit * (i + 1)) / n ? i : k), -1);
  return ps.map((p) => last >= 0 && p <= order[last]);
}
/** Tests `ideas` ideas, of which the first `good` really help. A good one shifts the measurement by 3 standard errors. */
export function testIdeas(ideas: number, good: number, seed: number, strength = 3): Vec {
  const r = rng(seed);
  return range(ideas).map((i) => tail(Math.abs(normal(r, i < good ? strength : 0, 1))));
}
/** The same day of tests a thousand times. */
export function manyDays(ideas: number, good: number, rule: Rule, days = 1000): { any: number; wrong: number; found: number } {
  let any = 0, share = 0, found = 0;
  for (let d = 0; d < days; d++) {
    const f = findings(testIdeas(ideas, good, 1000 + d), rule), wrong = f.slice(good).filter(Boolean).length, all = f.filter(Boolean).length;
    any += +(wrong > 0); share += all ? wrong / all : 0; found += all - wrong;
  }
  return { any: any / days, wrong: share / days, found: good ? found / days / good : 0 };
}
