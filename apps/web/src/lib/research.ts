/** Small, complete versions of research experiments. Everything is trained or simulated on the spot. */
import { argmax, backward, clamp, dataset, dot, flatten, forward, makeNet, mean, norm, normal, optInit, optStep, predict, range, rng, shuffle, unflatten, type Mat, type Net, type OptState, type Point, type Vec } from "./ml.ts";
import { adam, adamStep, backprop, surprise, type Adam } from "./tensor.ts";
import { makeGpt, runGpt, type Gpt } from "./transformer.ts";

/* ----------------------------------------- inside a model: copying heads */
export const LETTERS = "abcdefghijkl".split("");
export const LENGTH = 16;
/** A phrase of 4 to 8 different letters, repeated. How far back to look differs from text to text, so counting places does not help. */
export interface Phrase { ids: number[]; every: number }
export const phrase = (r: () => number, every = 4 + Math.floor(r() * 5)): Phrase => { const a = shuffle(range(LETTERS.length), r).slice(0, every); return { ids: range(LENGTH).map((i) => a[i % every]), every }; };
export interface Copier { m: Gpt; s: Adam; t: number; r: () => number }
export function makeCopier(layers: number, heads: number, seed: number): Copier {
  const m = makeGpt({ vocab: LETTERS.length, dim: 24, heads, layers, span: LENGTH - 1, seed });
  return { m, s: adam(m.all), t: 0, r: rng(seed + 40) };
}
const rows = (texts: Phrase[]) => ({ ids: texts.flatMap((t) => t.ids.slice(0, -1)), next: texts.flatMap((t) => t.ids.slice(1)) });
export function copierStep(c: Copier, lr = 0.004): number {
  const { ids, next } = rows(range(16).map(() => phrase(c.r)));
  const loss = surprise(runGpt(c.m, ids).scores, next);
  backprop(loss);
  adamStep(c.m.all, c.s, lr);
  c.t++;
  return loss.v[0];
}
/** How often a repetition is continued rightly, on fresh texts and with some heads silenced. */
export function copyScore(m: Gpt, texts: Phrase[], mute?: (l: number, h: number) => boolean): number {
  const { ids, next } = rows(texts);
  const { scores } = runGpt(m, ids, m.plan.span, mute);
  const n = m.plan.span;
  return mean(next.flatMap((y, i) => ((i % n) >= texts[Math.floor(i / n)].every ? [+(argmax(Array.from(scores.v.subarray(i * scores.cols, (i + 1) * scores.cols))) === y)] : [])));
}
/** What each head looks at: the letter before, or the letter that followed the last time (an induction head). */
export function headHabits(m: Gpt, texts: Phrase[]): { layer: number; head: number; before: number; after: number }[] {
  const n = m.plan.span;
  const { looks } = runGpt(m, rows(texts).ids);
  return looks.flatMap((look, layer) => look.shown.map((w, head) => {
    const at = (t: number, i: number, j: number) => w[(t * n + i) * n + j];
    return { layer, head, before: mean(texts.flatMap((_, t) => range(n - 1).map((i) => at(t, i + 1, i)))), after: mean(texts.flatMap((q, t) => range(n - q.every).map((i) => at(t, i + q.every, i + 1)))) };
  }));
}

/* --------------------------------------------------- sparse autoencoders */
export interface Mix { dirs: Mat; X: Mat; on: Mat }
/** More ideas than directions: each is an arrow in the plane, and only a few are present at a time. */
export function mixtures(ideas: number, busy: number, n: number, seed: number): Mix {
  const r = rng(seed);
  const dirs = range(ideas).map((i) => { const a = ((i + 0.25) / ideas) * 2 * Math.PI; return [Math.cos(a), Math.sin(a)]; });
  const on = range(n).map(() => dirs.map(() => (r() < busy ? 0.5 + 0.5 * r() : 0)));
  return { dirs, on, X: on.map((s) => [0, 1].map((k) => s.reduce((t, v, i) => t + v * dirs[i][k], 0) + normal(r, 0, 0.01))) };
}
/** Units with an arrow for reading, an arrow of length 1 for writing, and a threshold. */
export interface Sparse { read: Mat; write: Mat; bias: Vec; s: OptState; t: number; r: () => number }
const unit = (v: Vec) => { const l = norm(v) || 1; return v.map((x) => x / l); };
export function makeSparse(units: number, seed: number): Sparse {
  const r = rng(seed);
  const write = range(units).map(() => unit([normal(r), normal(r)]));
  return { write, read: write.map((v) => [...v]), bias: write.map(() => 0), s: optInit(units * 5), t: 0, r };
}
export const wakes = (m: Sparse, x: Vec): Vec => m.read.map((w, j) => Math.max(0, dot(w, x) + m.bias[j]));
export const rebuild = (m: Sparse, a: Vec): Vec => [0, 1].map((k) => a.reduce((t, v, j) => t + v * m.write[j][k], 0));
export function sparseStep(m: Sparse, X: Mat, price: number, lr = 0.01): { miss: number; active: number } {
  const n = m.write.length;
  const g = new Array(n * 5).fill(0);
  const B = 64;
  let [miss, active] = [0, 0];
  for (let b = 0; b < B; b++) {
    const x = X[Math.floor(m.r() * X.length)];
    const a = wakes(m, x);
    const e = rebuild(m, a).map((v, k) => v - x[k]);
    miss += dot(e, e) / B;
    a.forEach((v, j) => {
      if (v <= 0) return;
      active += 1 / B;
      const d = 2 * dot(e, m.write[j]) + price;
      for (const k of [0, 1]) { g[j * 5 + k] += (d * x[k]) / B; g[j * 5 + 2 + k] += (2 * e[k] * v) / B; }
      g[j * 5 + 4] += d / B;
    });
  }
  const w = m.write.flatMap((_, j) => [...m.read[j], ...m.write[j], m.bias[j]]);
  optStep("adam", w, g, m.s, lr);
  range(n).forEach((j) => { m.read[j] = w.slice(j * 5, j * 5 + 2); m.write[j] = unit(w.slice(j * 5 + 2, j * 5 + 4)); m.bias[j] = w[j * 5 + 4]; });
  m.t++;
  return { miss, active };
}
/** For every true idea: the unit whose arrow comes closest, and how close (1 is the same direction). Units that never wake do not count. */
export function matches(m: Sparse, d: Mix): { unit: number; close: number }[] {
  const used = m.write.map((_, j) => d.X.slice(0, 400).some((x) => wakes(m, x)[j] > 0.02));
  return d.dirs.map((v) => { const c = m.write.map((w, j) => (used[j] ? dot(w, v) : -1)); const u = argmax(c); return { unit: u, close: c[u] }; });
}

/* ----------------------------------------------------- continual learning */
export type Keep = "nothing" | "replay" | "anchor";
const ROOMS = [[-0.62, "moons"], [0, "xor"], [0.62, "circle"]] as const;
/** Three jobs side by side in one plane. */
export const job = (k: number, n: number, seed: number): Point[] => dataset(ROOMS[k][1], n, 0.05, seed).map((p) => ({ x: ROOMS[k][0] + p.x * 0.3, y: p.y * 0.85, c: k === 1 ? 1 - p.c : p.c }));
const seenAs = (p: Point): Vec => [p.x * 3, p.y * 2];
export const answer = (net: Net, x: number, y: number): number => predict(net, seenAs({ x, y, c: 0 }));
export interface Learner { net: Net; s: OptState; t: number; r: () => number; anchors: { w: Vec; weight: Vec }[]; old: Point[]; table: Mat }
export const PASSES = 90;
export function makeLearner(seed: number, units = 24): Learner {
  const net = makeNet([2, units, units, 1], "tanh", seed);
  return { net, s: optInit(flatten(net).length), t: 0, r: rng(seed + 9), anchors: [], old: [], table: [] };
}
const slopes = (net: Net, p: Point): Vec => { const x = seenAs(p); return flatten(backward(net, forward(net, x), [predict(net, x) - p.c])); };
/** One pass over the job of the moment. At the end of a job, whatever is meant to protect it is stored. */
export function learnerPass(l: Learner, how: { keep: Keep; memory: number; hold: number }): void {
  const k = Math.floor(l.t / PASSES);
  if (k > 2) return;
  const now = job(k, 120, k + 1);
  const data = how.keep === "replay" ? [...now, ...l.old] : now;
  const order = shuffle(range(data.length), l.r);
  for (let i = 0; i < order.length; i += 12) {
    const part = order.slice(i, i + 12);
    const g: Vec = new Array(l.s.m.length).fill(0);
    part.forEach((q) => slopes(l.net, data[q]).forEach((v, j) => { g[j] += v / part.length; }));
    const w = flatten(l.net);
    if (how.keep === "anchor") for (const a of l.anchors) w.forEach((v, j) => { g[j] += how.hold * a.weight[j] * (v - a.w[j]); });
    optStep("adam", w, g, l.s, 0.01);
    unflatten(l.net, w);
  }
  l.t++;
  if (l.t % PASSES) return;
  l.table.push(range(3).map((q) => jobScore(l.net, q)));
  l.old.push(...now.slice(0, how.memory));
  // How much the answers to this job react to each weight: the diagonal of the Fisher information.
  const weight: Vec = new Array(l.s.m.length).fill(0);
  now.forEach((p) => { const x = seenAs(p); const q = predict(l.net, x); flatten(backward(l.net, forward(l.net, x), [1])).forEach((v, j) => { weight[j] += (q * (1 - q) * v * v) / now.length; }); });
  l.anchors.push({ w: flatten(l.net), weight });
  l.s = optInit(l.s.m.length);
}
export const jobScore = (net: Net, k: number): number => mean(job(k, 150, 50 + k).map((p) => +(answer(net, p.x, p.y) >= 0.5 === !!p.c)));

/* ----------------------------------------------------- planning by search */
export type Board = number[]; // 0 empty, 1 crosses, -1 noughts
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const lineOf = (b: Board): number[] | undefined => LINES.find(([x, y, z]) => b[x] && b[x] === b[y] && b[y] === b[z]);
export const winner = (b: Board): number => { const l = lineOf(b); return l ? b[l[0]] : 0; };
export const free = (b: Board): number[] => b.flatMap((v, i) => (v ? [] : [i]));
export const over = (b: Board): boolean => !!winner(b) || b.every(Boolean);
const put = (b: Board, i: number, who: number): Board => b.map((v, j) => (j === i ? who : v));
interface Knot { b: Board; who: number; move: number; n: number; won: number; kids: Knot[]; left: number[] }
export interface Thought { move: number; n: number; value: number }
/** Monte Carlo tree search. `value` is the average result for the player to move: 1 a win, 0 a draw, -1 a loss. `curious` weighs trying little-known moves. */
export function think(b: Board, who: number, games: number, curious: number, r: () => number): Thought[] {
  const knot = (board: Board, w: number, move: number): Knot => ({ b: board, who: w, move, n: 0, won: 0, kids: [], left: over(board) ? [] : shuffle(free(board), r) });
  const root = knot(b, who, -1);
  for (let g = 0; g < games; g++) {
    const path = [root];
    let k = root;
    while (!k.left.length && k.kids.length) {
      const all = Math.log(k.n);
      k = k.kids.reduce((best, c) => (rate(c, all) > rate(best, all) ? c : best));
      path.push(k);
    }
    if (k.left.length) { const m = k.left.pop()!; const c = knot(put(k.b, m, k.who), -k.who, m); k.kids.push(c); path.push(c); k = c; }
    let [s, w] = [k.b, k.who];
    while (!over(s)) { const f = free(s); s = put(s, f[Math.floor(r() * f.length)], w); w = -w; }
    const end = winner(s);
    // Each knot is judged by the player who moved into it.
    for (const p of path) { p.n++; p.won += -p.who * end; }
  }
  function rate(c: Knot, all: number) { return c.won / c.n + curious * Math.sqrt(all / c.n); }
  return root.kids.map((c) => ({ move: c.move, n: c.n, value: c.won / c.n })).sort((x, y) => y.n - x.n);
}
const solved = new Map<string, number>();
/** The true result for the player to move, if both sides play perfectly. */
export function truth(b: Board, who: number): number {
  const key = b.join("") + who;
  const old = solved.get(key);
  if (old !== undefined) return old;
  const v = winner(b) ? winner(b) * who : b.every(Boolean) ? 0 : Math.max(...free(b).map((i) => -truth(put(b, i, who), -who)));
  solved.set(key, v);
  return v;
}
export const place = put;
/** Plays against an opponent that never errs. Returns the share of games not lost. */
export function match(games: number, thinking: number, curious: number, seed: number): number {
  const r = rng(seed);
  return mean(range(games).map((g) => {
    let b: Board = range(9).map(() => 0);
    let who = g % 2 ? 1 : -1;
    while (!over(b)) {
      const f = free(b);
      const best = who === 1 ? 0 : Math.max(...f.map((i) => -truth(put(b, i, who), -who)));
      const m = who === 1 ? (thinking ? think(b, 1, thinking, curious, r)[0].move : f[Math.floor(r() * f.length)]) : shuffle(f.filter((i) => -truth(put(b, i, who), -who) === best), r)[0];
      b = put(b, m, who);
      who = -who;
    }
    return +(winner(b) !== -1);
  }));
}

/* ----------------------------------------------------------- world models */
export type State = [number, number, number, number]; // place and speed
export const GOAL = [0.75, 0.65];
/** What really moves the puck: friction, the push, and a fan in the middle that blows it round. Gives the new speed. */
const forces = (s: State, push: Vec, fan: number): Vec => {
  const near = 0.18 * fan * Math.exp(-(s[0] ** 2 + s[1] ** 2) / 0.18);
  return [0.9 * s[2] + 0.06 * push[0] - near * s[1], 0.9 * s[3] + 0.06 * push[1] + near * (s[0] - 0.17)];
};
/** The walls are given, to the real room and to the imagined one. */
const slide = (s: State, [vx, vy]: Vec): State => { const [x, y] = [s[0] + vx, s[1] + vy]; return [clamp(x, -1, 1), clamp(y, -1, 1), Math.abs(x) > 1 ? 0 : vx, Math.abs(y) > 1 ? 0 : vy]; };
export const world = (s: State, push: Vec, fan: number): State => slide(s, forces(s, push, fan));
export interface Dream { net: Net; s: OptState; r: () => number; t: number; data: { x: Vec; y: Vec }[] }
const input = (s: State, push: Vec): Vec => [s[0], s[1], s[2] * 6, s[3] * 6, push[0], push[1]];
/** Random pushes in the real room, and what followed. */
export function explore(tries: number, fan: number, seed: number): { x: Vec; y: Vec }[] {
  const r = rng(seed);
  const out: { x: Vec; y: Vec }[] = [];
  let s: State = [-0.7, -0.7, 0, 0];
  let push = [0, 0];
  for (let i = 0; i < tries; i++) {
    if (i % 25 === 0) s = [2 * r() - 1, 2 * r() - 1, 0, 0];
    if (i % 4 === 0) { const a = r() * 2 * Math.PI; push = [Math.cos(a), Math.sin(a)]; }
    const v = forces(s, push, fan);
    out.push({ x: input(s, push), y: [(v[0] - s[2]) * 15, (v[1] - s[3]) * 15] });
    s = slide(s, v);
  }
  return out;
}
export const makeDream = (tries: number, fan: number, seed: number): Dream => { const net = makeNet([6, 24, 2], "tanh", seed); return { net, s: optInit(flatten(net).length), r: rng(seed + 3), t: 0, data: explore(tries, fan, seed) }; };
export function dreamStep(d: Dream): number {
  const g: Vec = new Array(d.s.m.length).fill(0);
  let miss = 0;
  for (let b = 0; b < 32; b++) {
    const q = d.data[Math.floor(d.r() * d.data.length)];
    const t = forward(d.net, q.x);
    const e = t.a[t.a.length - 1].map((v, i) => v - q.y[i]);
    miss += dot(e, e) / 32;
    flatten(backward(d.net, t, e)).forEach((v, j) => { g[j] += v / 32; });
  }
  const w = flatten(d.net);
  optStep("adam", w, g, d.s, d.t < 1500 ? 0.01 : 0.003);
  unflatten(d.net, w);
  d.t++;
  return miss;
}
/** One step of the imagined room. */
export function imagine(d: Dream, s: State, push: Vec): State {
  const a = forward(d.net, input(s, push)).a;
  const [ax, ay] = a[a.length - 1];
  return slide(s, [s[2] + ax / 15, s[3] + ay / 15]);
}
/** Tries many plans in the imagination and returns the best, with the path it expects. */
export function plan(next: (s: State, push: Vec) => State, s: State, ahead: number, plans: number, r: () => number): { push: Vec; path: State[]; others: State[][] } {
  let best = { cost: Infinity, push: [0, 0], path: [s] };
  const others: State[][] = [];
  for (let k = 0; k < plans; k++) {
    let q = s;
    const path = [s];
    let cost = 0;
    let push: Vec = [0, 0];
    let first: Vec = push;
    for (let i = 0; i < ahead; i++) {
      if (i % 4 === 0) { const a = r() * 2 * Math.PI; const f = Math.sqrt(r()); push = [f * Math.cos(a), f * Math.sin(a)]; if (!i) first = push; }
      q = next(q, push);
      path.push(q);
      cost += Math.hypot(q[0] - GOAL[0], q[1] - GOAL[1]);
    }
    if (k < 24) others.push(path);
    if (cost < best.cost) best = { cost, push: first, path };
  }
  return { push: best.push, path: best.path, others };
}

/* ---------------------------------------------------------- systolic array */
export interface Chip { size: number; W: Mat; X: Mat; t: number; right: Mat; down: Mat; out: Mat; busy: number; reads: number }
/** A grid of multipliers holding one weight each. Inputs flow to the right, sums flow down. */
export const makeChip = (W: Mat, X: Mat): Chip => { const n = W.length; const empty = () => range(n).map(() => range(n).map(() => 0)); return { size: n, W, X, t: 0, right: empty(), down: empty(), out: X.map(() => W[0].map(() => 0)), busy: 0, reads: 0 }; };
export const cyclesFor = (size: number, rowsOfX: number): number => rowsOfX + 2 * size - 2 + 1;
/** Which row of X a cell works on in this cycle, or -1. The rows enter slanted, one cycle later per line. */
export const working = (c: Chip, i: number, j: number, t = c.t): number => { const k = t - i - j; return k >= 0 && k < c.X.length ? k : -1; };
export function tick(c: Chip): void {
  const n = c.size;
  const [right, down] = [c.right.map((r) => [...r]), c.down.map((r) => [...r])];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = working(c, i, j);
    const x = j ? c.right[i][j - 1] : k >= 0 ? c.X[k][i] : 0;
    if (!j && k >= 0) c.reads++;
    right[i][j] = x;
    down[i][j] = (i ? c.down[i - 1][j] : 0) + x * c.W[i][j];
    if (k >= 0) c.busy++;
    if (i === n - 1 && k >= 0) c.out[k][j] = down[i][j];
  }
  c.right = right;
  c.down = down;
  c.t++;
}

/* ------------------------------------------------------------ benchmarking */
export interface Contest { a: number; b: number; questions: number; leak: number; tries: number; paired: boolean }
/** Two models sit an exam many times over. Questions differ in difficulty, and both models find the same ones hard. */
export function contest(o: Contest, times: number, seed: number): { a: number; b: number }[] {
  const r = rng(seed);
  const pass = (skill: number, hard: number) => +(r() < clamp(skill + hard, 0, 1));
  return range(times).map(() => {
    const swing = Math.min(0.18, 1 - Math.max(o.a, o.b));
    const paper = () => range(o.questions).map(() => (r() < 0.5 ? swing : -swing));
    const [p, q] = [paper(), o.paired ? null : paper()];
    const sit = (skill: number, exam: Vec, leak: number) => mean(exam.map((h) => (r() < leak ? 1 : pass(skill, h))));
    // Model B is tried with several prompts, and only its best result is reported.
    return { a: sit(o.a, p, 0), b: Math.max(...range(o.tries).map(() => sit(o.b, q ?? p, o.leak))) };
  });
}
/** The middle 95% of a list. */
export const middle = (v: Vec): [number, number] => { const s = [...v].sort((x, y) => x - y); return [s[Math.floor(s.length * 0.025)], s[Math.min(s.length - 1, Math.floor(s.length * 0.975))]]; };
/** Several samples of an answer, then a vote. */
export const vote = (right: number, voters: number, times: number, seed: number): number => { const r = rng(seed); return mean(range(times).map(() => +(range(voters).filter(() => r() < right).length > voters / 2))); };
