/** The maths behind diffusion, graphs, scaling, prompts, vector search, explanations, fairness, attacks and streams. */
import { clamp, dot, kmeansStep, logisticStep, mean, nearest, normal, range, rng, shuffle, sigmoid, std, sum, type Logistic, type Mat, type Vec } from "./ml.ts";

/* -------------------------------------------------------------- diffusion */
export type Cloud = "ring" | "moons" | "faces";
export interface Spot { x: number; y: number; c: number }
/** The centres of the data. Each stands for a tiny round cloud of real examples. */
export function cloud(kind: Cloud): Spot[] {
  if (kind === "ring") return range(48).map((i) => { const a = (i / 48) * 2 * Math.PI; return { x: Math.cos(a), y: Math.sin(a), c: +(Math.sin(a) > 0) }; });
  if (kind === "moons") return range(48).map((i) => { const a = (Math.floor(i / 2) / 23) * Math.PI; return i % 2 ? { x: 0.5 + Math.cos(a), y: 0.25 - Math.sin(a), c: 1 } : { x: -0.5 + Math.cos(a), y: -0.25 + Math.sin(a), c: 0 }; });
  return [...range(8).map((i) => ({ x: i < 4 ? -0.55 : 0.55, y: 0.75 + 0.1 * (i % 4) - 0.15, c: 1 })), ...range(24).map((i) => { const a = Math.PI * (1.12 + (0.76 * i) / 23); return { x: 1.1 * Math.cos(a), y: 0.35 + 1.1 * Math.sin(a), c: 0 }; })];
}
const BLUR = 0.05;
/** How much of the picture is left at time t, from 1 (all) to 0 (only noise). */
export const kept = (t: number): number => clamp(Math.cos((t * Math.PI) / 2) ** 2, 1e-4, 0.9999);
/** The best possible guess of the clean point behind a noisy one, worked out exactly from the data. */
export function clean(x: number, y: number, t: number, data: Spot[], want?: number): [number, number] {
  const a = kept(t), s = Math.sqrt(a), v = 1 - a + a * BLUR ** 2;
  let top = -Infinity;
  const logs = data.map((d) => { const l = want !== undefined && d.c !== want ? -Infinity : -((x - s * d.x) ** 2 + (y - s * d.y) ** 2) / (2 * v); top = Math.max(top, l); return l; });
  let [w, px, py] = [0, 0, 0];
  data.forEach((d, i) => { const g = Math.exp(logs[i] - top), pull = (s * BLUR ** 2) / v; w += g; px += g * (d.x + pull * (x - s * d.x)); py += g * (d.y + pull * (y - s * d.y)); });
  return [px / w, py / w];
}
export const spoil = (d: Spot[], t: number, seed = 1): Spot[] => { const r = rng(seed), a = kept(t); return range(160).map((i) => { const p = d[i % d.length]; return { c: p.c, x: Math.sqrt(a) * (p.x + normal(r, 0, BLUR)) + Math.sqrt(1 - a) * normal(r), y: Math.sqrt(a) * (p.y + normal(r, 0, BLUR)) + Math.sqrt(1 - a) * normal(r) }; }); };
/** Start from noise and walk back in `steps` steps. `guide` pushes towards the orange kind. Returns every stage. */
export function invent(data: Spot[], steps: number, o: { random: boolean; guide: number }, n = 160, seed = 9): [number, number][][] {
  const r = rng(seed);
  let now = range(n).map(() => [normal(r), normal(r)] as [number, number]);
  const all = [now];
  for (let i = steps; i > 0; i--) {
    const [t, u] = [i / steps, (i - 1) / steps], [a, b] = [kept(t), kept(u)];
    const jump = o.random && i > 1 ? Math.sqrt(((1 - b) / (1 - a)) * (1 - a / b)) : 0;
    now = now.map(([x, y]) => {
      let [cx, cy] = clean(x, y, t, data);
      if (o.guide > 0) { const [gx, gy] = clean(x, y, t, data, 1); cx += o.guide * (gx - cx); cy += o.guide * (gy - cy); }
      const left = Math.sqrt(Math.max(0, 1 - b - jump ** 2));
      const go = (v: number, c: number) => Math.sqrt(b) * c + left * ((v - Math.sqrt(a) * c) / Math.sqrt(1 - a)) + jump * normal(r);
      return [go(x, cx), go(y, cy)];
    });
    all.push(now);
  }
  return all;
}
export const nearData = (pts: [number, number][], data: Spot[]): number => mean(pts.map(([x, y]) => +(Math.min(...data.map((d) => Math.hypot(x - d.x, y - d.y))) < 0.15)));

/* ------------------------------------------------------------------ graphs */
export interface Graph { at: [number, number][]; side: number[]; links: [number, number][]; start: Vec }
/** Two groups of friends. Each person carries a noisy hint of the group they belong to. */
export function friends(across: number, noise: number, seed: number, n = 24): Graph {
  const r = rng(seed), side = range(n).map((i) => +(i >= n / 2)), links: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (r() < (side[i] === side[j] ? 0.35 : across)) links.push([j, i]);
  return { side, links, at: range(n).map((i) => { const k = i % (n / 2), a = (k / (n / 2)) * 2 * Math.PI, d = 0.45 + 0.4 * (k % 2); return [(side[i] ? 1.15 : -1.15) + d * Math.cos(a), d * Math.sin(a)]; }), start: side.map((s) => (s ? 0.5 : -0.5) + normal(r, 0, noise)) };
}
/** One round: everybody takes the average of their own value and those of their friends. */
export function pass(g: Graph, h: Vec): Vec {
  const total = [...h], n = h.map(() => 1);
  for (const [a, b] of g.links) { total[a] += h[b]; total[b] += h[a]; n[a]++; n[b]++; }
  return total.map((v, i) => v / n[i]);
}
export const passes = (g: Graph, rounds: number): Vec => range(rounds).reduce((h) => pass(g, h), g.start);
export const sorted = (g: Graph, h: Vec): number => mean(h.map((v, i) => +(+(v > 0) === g.side[i])));
export const manyGraphs = (across: number, noise: number, rounds: number): { right: number; spread: number } => { const all = range(120).map((s) => { const g = friends(across, noise, s + 1), h = passes(g, rounds); return [sorted(g, h), std(h)]; }); return { right: mean(all.map((a) => a[0])), spread: mean(all.map((a) => a[1])) }; };

/* ------------------------------------------------------------ scaling laws */
/** Loss of a language model with N weights and D training tokens: the Chinchilla formula with the values of Besiroglu and others (2024). */
export const scaled = (N: number, D: number): number => 1.8172 + 482.01 / N ** 0.3478 + 2085.43 / D ** 0.3658;
/** Training costs about 6 operations per weight and token, so size and data share one budget. */
export const tokensFor = (budget: number, N: number): number => budget / (6 * N);
export function bestSize(budget: number): number { const logs = range(801).map((i) => 6 + i / 100); return 10 ** logs.reduce((a, l) => (scaled(10 ** l, tokensFor(budget, 10 ** l)) < scaled(10 ** a, tokensFor(budget, 10 ** a)) ? l : a)); }

/* ---------------------------------------------------- learning in a prompt */
export const RULES: { name: string; f: (x: number) => number; prior: number }[] = [
  { name: "double it", f: (x) => 2 * x, prior: 0.3 }, { name: "add 3", f: (x) => x + 3, prior: 0.3 }, { name: "always 6", f: () => 6, prior: 0.15 },
  { name: "triple, minus 3", f: (x) => 3 * x - 3, prior: 0.1 }, { name: "square, minus 3", f: (x) => x * x - 3, prior: 0.1 }, { name: "something else", f: () => NaN, prior: 0.05 },
];
/** Which rule fits the examples? Every rule may slip in 5% of the cases. An instruction makes its rule twenty times as likely. */
export function whichRule(examples: [number, number][], told: boolean, ask: number): { shares: Vec; answers: { value: string; p: number }[] } {
  const w = RULES.map((r, i) => r.prior * (told && i === 0 ? 20 : 1) * examples.reduce((s, [x, y]) => s * (Number.isNaN(r.f(x)) ? 0.05 : r.f(x) === y ? 0.95 : 0.05 / 20), 1));
  const shares = w.map((x) => x / sum(w));
  const by = new Map<string, number>();
  RULES.forEach((r, i) => { const v = r.f(ask); const k = Number.isNaN(v) ? "other" : String(v); by.set(k, (by.get(k) ?? 0) + shares[i]); });
  return { shares, answers: [...by].map(([value, p]) => ({ value, p })).sort((a, b) => b.p - a.p) };
}

/* ----------------------------------------------------------- vector search */
export interface Index { pts: Vec[]; centres: Vec[]; lists: number[][] }
export function buildIndex(lists: number, n = 1500, seed = 8): Index {
  const r = rng(seed), hubs = range(14).map(() => [r() * 1.7 - 0.85, r() * 1.7 - 0.85]);
  const pts = range(n).map(() => { const h = hubs[Math.floor(r() * hubs.length)]; return [clamp(h[0] + normal(r, 0, 0.12), -1, 1), clamp(h[1] + normal(r, 0, 0.12), -1, 1)]; });
  let centres = shuffle(pts, r).slice(0, lists);
  for (let i = 0; i < 8; i++) centres = kmeansStep(pts, centres);
  const out: number[][] = centres.map(() => []);
  pts.forEach((p, i) => out[nearest(centres, p)].push(i));
  return { pts, centres, lists: out };
}
const far = (a: Vec, b: Vec) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const closest = (ix: Index, ids: number[], q: Vec, k: number) => ids.map((i) => [far(ix.pts[i], q), i]).sort((a, b) => a[0] - b[0]).slice(0, k).map((x) => x[1]);
/** Look only into the lists whose centres are nearest to the question. */
export function searchIndex(ix: Index, q: Vec, probes: number, k = 10): { open: number[]; found: number[]; truth: number[]; compared: number } {
  const open = ix.centres.map((c, i) => [far(c, q), i]).sort((a, b) => a[0] - b[0]).slice(0, probes).map((x) => x[1]);
  const ids = open.flatMap((l) => ix.lists[l]);
  return { open, found: closest(ix, ids, q, k), truth: closest(ix, range(ix.pts.length), q, k), compared: ids.length + ix.centres.length };
}
export function indexScore(ix: Index, probes: number): { recall: number; work: number } { const r = rng(77); const all = range(80).map(() => { const p = ix.pts[Math.floor(r() * ix.pts.length)]; const s = searchIndex(ix, [p[0] + normal(r, 0, 0.05), p[1] + normal(r, 0, 0.05)], probes); return [s.found.filter((i) => s.truth.includes(i)).length / s.truth.length, s.compared]; }); return { recall: mean(all.map((a) => a[0])), work: mean(all.map((a) => a[1])) }; }

/* ------------------------------------------------- explaining predictions */
export const ASKED = ["Income", "Debt", "Years in the job", "Late payments"];
/** A loan model with a trap: late payments weigh more if the debt is high. All inputs run from 0 to 10. */
export const loan = ([income, debt, years, late]: Vec): number => sigmoid(0.45 * (income - 5) - 0.3 * (debt - 4) + 0.15 * (years - 4) - 0.09 * late * debt + 0.6);
const crowd = (() => { const r = rng(12); return range(150).map(() => [clamp(normal(r, 5, 2), 0, 10), clamp(normal(r, 4, 2), 0, 10), clamp(normal(r, 4, 2.5), 0, 10), clamp(normal(r, 1.5, 1.5), 0, 10)]); })();
/** The mean answer if only the inputs in `known` are fixed and the others come from the crowd. */
export const knowing = (x: Vec, known: boolean[]): number => mean(crowd.map((c) => loan(x.map((v, i) => (known[i] ? v : c[i])))));
/** Shapley values: what each input adds, averaged over every order in which the inputs could become known. */
export function shapley(x: Vec): { base: number; parts: Vec; out: number } {
  const n = x.length, fact = (k: number): number => (k < 2 ? 1 : k * fact(k - 1));
  const value = range(2 ** n).map((s) => knowing(x, x.map((_, i) => Boolean(s & (1 << i)))));
  const parts = x.map((_, i) => sum(range(2 ** n).filter((s) => !(s & (1 << i))).map((s) => { const k = x.filter((_, j) => s & (1 << j)).length; return ((fact(k) * fact(n - k - 1)) / fact(n)) * (value[s | (1 << i)] - value[s]); })));
  return { base: value[0], parts, out: value[2 ** n - 1] };
}

/* ---------------------------------------------------------------- fairness */
export type Rule = "cut" | "share" | "chance";
export interface Side { cut: number; taken: number; found: number; right: number; good: number; bars: { good: number; bad: number }[] }
interface Applicant { s: number; good: number }
/** Two groups. The score is an honest chance in both, but fewer in group B can pay back. */
const group = (rate: number, seed: number): Applicant[] => { const r = rng(seed); return range(4000).map(() => { const good = +(r() < rate), x = normal(r, good ? 0.9 : -0.9, 1); return { good, s: sigmoid(Math.log(rate / (1 - rate)) + 1.8 * x) }; }); };
const judge = (g: Applicant[], cut: number): Side => { const taken = g.filter((a) => a.s >= cut), good = g.filter((a) => a.good); return { cut, taken: taken.length / g.length, found: taken.filter((a) => a.good).length / good.length, right: taken.length ? mean(taken.map((a) => a.good)) : 0, good: good.length / g.length, bars: range(10).map((b) => { const here = g.filter((a) => Math.min(9, Math.floor(a.s * 10)) === b); const k = here.filter((a) => a.good).length; return { good: k / g.length, bad: (here.length - k) / g.length }; }) }; };
/** Group A is judged by `cut`. The rule then says how the cut for group B follows. */
export function twoGroups(cut: number, rateB: number, rule: Rule): { a: Side; b: Side; repaid: number } {
  const [A, B] = [group(0.6, 21), group(rateB, 22)], a = judge(A, cut);
  let cutB = cut;
  if (rule !== "cut") { const from = (rule === "share" ? B : B.filter((x) => x.good)).map((x) => x.s).sort((p, q) => q - p); cutB = from[clamp(Math.round((rule === "share" ? a.taken : a.found) * from.length) - 1, 0, from.length - 1)]; }
  const b = judge(B, cutB);
  return { a, b, repaid: (a.right * a.taken + b.right * b.taken) / (a.taken + b.taken || 1) };
}

/* ---------------------------------------------------- adversarial examples */
const FAINT = 0.12;
/** Two faint shapes, a ring and a cross, on a noisy picture with side × side points. */
export const shape = (ring: boolean, side: number): Vec => range(side * side).map((i) => { const [y, x] = [Math.floor(i / side), i % side].map((v) => (2 * (v + 0.5)) / side - 1); return ring ? FAINT * +(Math.abs(Math.hypot(x, y) - 0.65) < 0.2) : FAINT * +(Math.min(Math.abs(x), Math.abs(y)) < 0.17 && Math.max(Math.abs(x), Math.abs(y)) < 0.9); });
export const photos = (n: number, side: number, seed: number): { X: Mat; y: Vec } => { const r = rng(seed), s = [shape(false, side), shape(true, side)]; const y = range(n).map((i) => i % 2); return { X: y.map((c) => s[c].map((v) => 0.35 + v + normal(r, 0, 0.12))), y }; };
/** Move every point by at most `eps`, each in the direction that hurts. */
export const attack = (m: Logistic, x: Vec, y: number, eps: number): Vec => x.map((v, i) => v + eps * Math.sign(m.w[i]) * (y ? -1 : 1));
export function trainPhotos(side: number, hard: number): Logistic {
  const { X, y } = photos(160, side, 31);
  const mid = X[0].map((_, j) => mean(X.map((x) => x[j])));
  let m: Logistic = { w: mid.map(() => 0), b: 0 };
  for (let t = 0; t < 120; t++) m = logisticStep(m, X.map((x, i) => (hard ? attack(m, x, y[i], hard) : x).map((v, j) => v - mid[j])), y, 2.4 / side);
  return { w: m.w, b: m.b - dot(m.w, mid) };
}
export function photoScore(m: Logistic, side: number, eps: number): { calm: number; noisy: number; attacked: number } {
  const { X, y } = photos(200, side, 32), r = rng(5);
  const right = (f: (x: Vec, i: number) => Vec) => mean(X.map((x, i) => +(+(dot(m.w, f(x, i)) + m.b > 0) === y[i])));
  return { calm: right((x) => x), noisy: right((x) => x.map((v) => v + (r() < 0.5 ? -eps : eps))), attacked: right((x, i) => attack(m, x, y[i], eps)) };
}

/* ----------------------------------------------------------------- streams */
export interface Happened { at: number; seen: number }
/** Orders of one hour. Most reach the server within seconds or minutes, and some phones were in a tunnel. */
export const stream = (): Happened[] => { const r = rng(14); return range(600).map(() => { const at = r() * 60; return { at, seen: at - Math.log(1 - r()) * (r() < 0.12 ? 14 : 0.8) }; }); };
/** Count in windows of ten minutes. `wait` is how long a window stays open after its end. */
export function windows(o: { by: "event" | "arrival"; wait: number; fix: boolean }): { rows: { truth: number; first: number; final: number }[]; wrong: number; lost: number; ready: number } {
  const all = stream();
  const rows = range(6).map((w) => {
    const [from, to] = [10 * w, 10 * w + 10];
    const mine = all.filter((e) => e.at >= from && e.at < to), came = all.filter((e) => e.seen >= from && e.seen < to);
    const first = o.by === "arrival" ? came.length : mine.filter((e) => e.seen < to + o.wait).length;
    return { truth: mine.length, first, final: o.by === "event" && o.fix ? mine.length : first };
  });
  return { rows, wrong: sum(rows.map((r) => Math.abs(r.first - r.truth))) / all.length, lost: sum(rows.map((r) => Math.abs(r.truth - r.final))), ready: o.by === "arrival" ? 0 : o.wait };
}
