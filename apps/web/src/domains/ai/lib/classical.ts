/** The maths behind the lessons on classical methods: directions, estimates, tables, votes, series and ratings. */
import { clamp, dot, logisticStep, mean, normal, pick, range, rng, sigmoid, softmax, std, sum, type Logistic, type Mat, type Vec } from "./ml.ts";

/* ----------------------------------------------------------- eigenvectors */
export type Two = [number, number, number, number];
export const apply2 = ([a, b, c, d]: Two, [x, y]: Vec): Vec => [a * x + b * y, c * x + d * y];
/** Values and directions that a 2 × 2 matrix only stretches. Empty if it turns everything. */
export function eigen2(m: Two): { value: number; angle: number }[] {
  const [a, b, c, d] = m;
  const [half, det] = [(a + d) / 2, a * d - b * c];
  const root = half * half - det;
  if (root < -1e-9) return [];
  const values = root < 1e-9 ? [half] : [half + Math.sqrt(root), half - Math.sqrt(root)];
  return values.map((value) => {
    const v = Math.abs(b) > 1e-9 ? [b, value - a] : Math.abs(c) > 1e-9 ? [value - d, c] : Math.abs(value - a) < 1e-9 ? [1, 0] : [0, 1];
    return { value, angle: ((Math.atan2(v[1], v[0]) * 180) / Math.PI + 360) % 180 };
  }).sort((p, q) => Math.abs(q.value) - Math.abs(p.value));
}
/** The angle between two lines, from 0 to 90 degrees. */
export const between = (a: number, b: number): number => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d); };

/* -------------------------------------------------- estimates and tests */
/** The chance of exactly k heads in n tosses. */
export function binomial(n: number, k: number, p: number): number {
  let log = 0;
  for (let i = 1; i <= k; i++) log += Math.log((n - k + i) / i);
  return Math.exp(log + (k ? k * Math.log(p || 1e-300) : 0) + (n - k ? (n - k) * Math.log(1 - p || 1e-300) : 0));
}
/** How often a fair coin gives a result at least as uneven as k of n. */
export const pValue = (n: number, k: number): number => { const far = Math.abs(k - n / 2) - 1e-9; return Math.min(1, sum(range(n + 1).filter((i) => Math.abs(i - n / 2) >= far).map((i) => binomial(n, i, 0.5)))); };
/** A 95% interval for a share (Wilson), which also behaves for small n. */
export function interval(n: number, k: number, z = 1.96): [number, number] {
  const p = k / n;
  const mid = (p + (z * z) / (2 * n)) / (1 + (z * z) / n);
  const half = (z / (1 + (z * z) / n)) * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}
export const toss = (n: number, p: number, seed: number): number => { const r = rng(seed * 7919); return range(n).filter(() => r() < p).length; };
/** The same experiment 400 times: how often the interval holds the truth, and how often a fair coin is ruled out. */
export function repeatTosses(n: number, p: number): { holds: number; ruledOut: number } {
  const ks = range(400).map((s) => toss(n, p, s + 1));
  return { holds: mean(ks.map((k) => { const [a, b] = interval(n, k); return +(a <= p && p <= b); })), ruledOut: mean(ks.map((k) => +(pValue(n, k) < 0.05))) };
}

/* ------------------------------------------------------ preparing a table */
export interface Person { age: number; income: number | null; city: number; buys: number }
export const CITIES = ["Delhi", "Pune", "Kochi", "Surat"];
const PULL = [1.6, -1.6, 1.4, -1.5];
/** Whether somebody buys depends on age, income and city. The poor answer the question about income less often. */
export const people = (n: number, seed: number): Person[] => {
  const r = rng(seed);
  return range(n).map(() => {
    const age = Math.round(20 + r() * 50), wealth = normal(r), city = Math.floor(r() * 4);
    const income = Math.round(clamp(60000 + 22000 * wealth, 9000, 160000) / 1000) * 1000;
    const buys = +(r() < sigmoid(1.3 * wealth + 0.045 * (age - 45) + PULL[city]));
    return { age, income: r() < (wealth < -0.3 ? 0.55 : 0.05) ? null : income, city, buys };
  });
};
export type Gaps = "zero" | "middle" | "flag";
export interface Prep { scale: boolean; onehot: boolean; gaps: Gaps }
/** What the model is given for each person. Middles and spreads come from the training rows alone. */
export function prepared(rows: Person[], train: Person[], o: Prep): Mat {
  const known = train.flatMap((p) => p.income ?? []).sort((a, b) => a - b);
  const middle = known[known.length >> 1];
  const raw = (p: Person) => [p.age, p.income ?? (o.gaps === "zero" ? 0 : middle), ...(o.gaps === "flag" ? [+(p.income === null)] : []), ...(o.onehot ? CITIES.map((_, i) => +(p.city === i)) : [p.city + 1])];
  const T = train.map(raw);
  const mid = T[0].map((_, j) => mean(T.map((x) => x[j]))), wide = T[0].map((_, j) => std(T.map((x) => x[j])) || 1);
  return rows.map(raw).map((x) => (o.scale ? x.map((v, j) => (v - mid[j]) / wide[j]) : x));
}
export function tableScore(o: Prep): { right: number; always: number; inputs: number; shown: Mat } {
  const [train, test] = [people(400, 5), people(2000, 6)];
  const X = prepared(train, train, o);
  let m: Logistic = { w: X[0].map(() => 0), b: 0 };
  for (let i = 0; i < 200; i++) m = logisticStep(m, X, train.map((p) => p.buys), 0.5);
  const share = mean(test.map((p) => p.buys));
  return { right: mean(prepared(test, train, o).map((x, i) => +(+(dot(m.w, x) + m.b > 0) === test[i].buys))), always: Math.max(share, 1 - share), inputs: X[0].length, shown: X.slice(0, 5) };
}

/* ------------------------------------------------------------ naive Bayes */
export const MAILS: [string, boolean][] = [
  ["win a free prize now", true], ["free money click now", true], ["claim your prize today", true], ["cheap pills free offer", true], ["you win money", true],
  ["urgent offer click today", true], ["free free free offer", true], ["win cheap phone now", true],
  ["lunch at noon today", false], ["see you at the meeting", false], ["the report is ready", false], ["call me about the report", false], ["meeting moved to noon", false],
  ["your phone bill is ready", false], ["thank you for the money", false], ["are you free for lunch", false], ["dinner with the family today", false], ["notes from the meeting", false],
];
export const wordsOf = (s: string): string[] => s.toLowerCase().match(/[a-z]+/g) ?? [];
/** Counts words per class, then multiplies one chance per word. `add` is what every word gets for free. */
export function bayes(text: string, add: number, mails = MAILS): { p: number; words: { word: string; push: number; spam: number; ham: number }[]; start: number } {
  const bags = [true, false].map((c) => mails.filter((m) => m[1] === c).flatMap((m) => wordsOf(m[0])));
  const known = new Set(bags.flat()).size;
  const start = Math.log(mails.filter((m) => m[1]).length / mails.filter((m) => !m[1]).length);
  const words = wordsOf(text).filter((w) => bags.some((b) => b.includes(w))).map((word) => {
    const [spam, ham] = bags.map((b) => b.filter((x) => x === word).length);
    return { word, spam, ham, push: Math.log((spam + add) / (bags[0].length + add * known)) - Math.log((ham + add) / (bags[1].length + add * known)) };
  });
  const score = start + sum(words.map((w) => w.push));
  return { p: Number.isNaN(score) ? NaN : sigmoid(score), words, start };
}
/** Each message is judged by a filter that has not seen it. A tie of two impossibles counts as wrong. */
export const bayesScore = (add: number): number => mean(MAILS.map(([t, c], i) => { const { p } = bayes(t, add, MAILS.filter((_, j) => j !== i)); return +(p > 0.5 === c && !Number.isNaN(p)); }));

/* -------------------------------------------------------------- boosting */
export type Step = { v: number } | { at: number; lo: Step; hi: Step };
/** A small tree that predicts a number from one input. */
export function stepTree(xs: Vec, ys: Vec, depth: number, least = 2): Step {
  const v = mean(ys);
  if (!depth || xs.length < 2 * least) return { v };
  const order = range(xs.length).sort((a, b) => xs[a] - xs[b]);
  const total = sum(ys);
  let left = 0, best = -1, cut = 0;
  order.forEach((k, i) => {
    if (i >= least && i <= xs.length - least && xs[k] !== xs[order[i - 1]]) {
      const gain = left ** 2 / i + (total - left) ** 2 / (xs.length - i);
      if (gain > best) { best = gain; cut = (xs[k] + xs[order[i - 1]]) / 2; }
    }
    left += ys[k];
  });
  if (best < 0) return { v };
  const side = (low: boolean) => { const keep = range(xs.length).filter((i) => xs[i] < cut === low); return stepTree(keep.map((i) => xs[i]), keep.map((i) => ys[i]), depth - 1, least); };
  return { at: cut, lo: side(true), hi: side(false) };
}
export const askStep = (t: Step, x: number): number => { while ("at" in t) t = x < t.at ? t.lo : t.hi; return t.v; };
export const wave = (x: number): number => Math.sin(3 * x) + (x > 0.5 ? 0.8 : 0);
export function waveData(n: number, noise: number, seed: number): { xs: Vec; ys: Vec } { const r = rng(seed); const xs = range(n).map(() => r() * 4 - 2); return { xs, ys: xs.map((x) => wave(x) + normal(r, 0, noise)) }; }
/** Every tree is trained on what is still wrong, and only a part of its answer is added. */
export function boost(xs: Vec, ys: Vec, rounds: number, rate: number, depth: number): { base: number; trees: Step[]; rate: number } {
  const base = mean(ys);
  const now = ys.map(() => base);
  const trees = range(rounds).map(() => { const t = stepTree(xs, ys.map((y, i) => y - now[i]), depth); xs.forEach((x, i) => (now[i] += rate * askStep(t, x))); return t; });
  return { base, trees, rate };
}
/** Typical miss after 0, 1, 2 … trees. */
export function boostErrors(m: ReturnType<typeof boost>, xs: Vec, ys: Vec): Vec {
  const now = xs.map(() => m.base);
  const miss = () => Math.sqrt(mean(ys.map((y, i) => (y - now[i]) ** 2)));
  return [miss(), ...m.trees.map((t) => { xs.forEach((x, i) => (now[i] += m.rate * askStep(t, x))); return miss(); })];
}

/* ----------------------------------------------------------- time series */
/** Orders per day: a slow rise, a weekly rhythm, and noise that lingers for a few days. */
export function orders(days: number, noise: number, seed = 3): Vec {
  const r = rng(seed); const week = [-8, -12, -10, -4, 9, 20, 5]; let mood = 0;
  return range(days).map((d) => { mood = 0.6 * mood + normal(r, 0, noise); return 100 + 0.25 * d + week[d % 7] + mood; });
}
export type Method = "last" | "week" | "smooth" | "lines";
/** Forecast the next `ahead` days from the past alone. */
export function forecast(past: Vec, ahead: number, how: Method, alpha: number): Vec {
  const n = past.length;
  if (how === "last") return range(ahead).map(() => past[n - 1]);
  if (how === "week") return range(ahead).map((i) => past[n - 7 + (i % 7)]);
  // Take the week out first: the usual distance of each weekday from the mean of its week.
  const usual = range(7).map((k) => mean(past.flatMap((v, d) => (d >= 3 && d < n - 3 && d % 7 === k ? [v - mean(past.slice(d - 3, d + 4))] : []))));
  const calm = past.map((v, d) => v - usual[d % 7]);
  if (how === "smooth") { const level = calm.reduce((a, v) => alpha * v + (1 - alpha) * a); return range(ahead).map((i) => level + usual[(n + i) % 7]); }
  // A straight line through the calm series, plus what is left of today's distance from it.
  const t = mean(range(n)), m = mean(calm);
  const slope = sum(calm.map((v, d) => (d - t) * (v - m))) / sum(calm.map((_, d) => (d - t) ** 2));
  const off = calm.map((v, d) => v - m - slope * (d - t));
  const stay = clamp(sum(off.slice(1).map((v, i) => v * off[i])) / sum(off.slice(0, -1).map((v) => v * v)), 0, 0.99);
  return range(ahead).map((i) => m + slope * (n + i - t) + usual[(n + i) % 7] + off[n - 1] * stay ** (i + 1));
}
/** Pretend to stand at many days in the past, forecast, and compare with what came. */
export const backtest = (series: Vec, ahead: number, how: Method, alpha: number): number => { const starts = range(20).map((i) => series.length - ahead - 5 * i).filter((s) => s >= 42); return mean(starts.flatMap((s) => forecast(series.slice(0, s), ahead, how, alpha).map((v, i) => Math.abs(v - series[s + i])))); };

/* --------------------------------------------------------- recommenders */
export const FILMS = ["Space war", "Robots", "Aliens", "Heist", "Love in Goa", "Wedding", "Letters", "Monsoon"];
export interface Ratings { full: Mat; seen: boolean[][] }
export function ratings(share: number, seed = 2, n = 14): Ratings {
  const r = rng(seed);
  const film = FILMS.map((_, j) => [j < 4 ? 1.2 - 0.25 * (j === 3 ? 2 : 0) : -0.9, normal(r, 0, 0.5)]);
  const full = range(n).map((i) => { const taste = [(i % 2 ? 1 : -1) * (0.7 + r() * 0.6), normal(r, 0, 0.6)], kind = normal(r, 0, 0.3); return film.map((f) => clamp(3 + kind + dot(taste, f) + normal(r, 0, 0.2), 1, 5)); });
  const seen = full.map((row) => row.map(() => r() < share));
  seen.forEach((row, i) => { if (!row.some(Boolean)) row[i % row.length] = true; });
  return { full, seen };
}
/** Give every person and film a few numbers, so that their dot product explains the ratings that are there. */
export function factorise(d: Ratings, factors: number, keep: number, rounds = 300, seed = 4): { guess: Mat; people: Mat; films: Mat; seen: number; hidden: number; plain: number } {
  const r = rng(seed);
  const cells = d.full.flatMap((row, i) => row.flatMap((v, j) => (d.seen[i][j] ? [{ i, j, v }] : [])));
  const base = mean(cells.map((c) => c.v));
  const side = (n: number) => range(n).map(() => range(factors).map(() => normal(r, 0, 0.1)));
  const [P, F, bp, bf] = [side(d.full.length), side(d.full[0].length), d.full.map(() => 0), d.full[0].map(() => 0)];
  const say = (i: number, j: number) => base + bp[i] + bf[j] + dot(P[i], F[j]);
  for (let t = 0; t < rounds; t++) for (const { i, j, v } of cells) {
    const e = v - say(i, j), lr = 0.03;
    bp[i] += lr * (e - keep * bp[i]); bf[j] += lr * (e - keep * bf[j]);
    for (let k = 0; k < factors; k++) { const [a, b] = [P[i][k], F[j][k]]; P[i][k] += lr * (e * b - keep * a); F[j][k] += lr * (e * a - keep * b); }
  }
  const guess = d.full.map((row, i) => row.map((_, j) => clamp(say(i, j), 1, 5)));
  const byFilm = d.full[0].map((_, j) => { const c = cells.filter((x) => x.j === j); return c.length ? mean(c.map((x) => x.v)) : base; });
  const miss = (want: boolean, f: (i: number, j: number) => number) => Math.sqrt(mean(d.full.flatMap((row, i) => row.flatMap((v, j) => (d.seen[i][j] === want ? [(f(i, j) - v) ** 2] : [])))));
  return { guess, people: P, films: F, seen: miss(true, (i, j) => guess[i][j]), hidden: miss(false, (i, j) => guess[i][j]), plain: miss(false, (_, j) => byFilm[j]) };
}

/* ------------------------------------------------------ policy gradients */
export const ARMS = [0.2, 0.5, 0.8, 0.4];
/** REINFORCE on four choices with noisy rewards: make a choice more likely if it paid better than expected. */
export function practise(o: { tries: number; rate: number; baseline: boolean; shift: number }, seed: number): { best: Vec; shares: Vec } {
  const r = rng(seed);
  const z = ARMS.map(() => 0);
  let usual = 0;
  const best: Vec = [softmax(z)[2]];
  for (let t = 1; t <= o.tries; t++) {
    const p = softmax(z), a = pick(p, r), reward = ARMS[a] + o.shift + normal(r, 0, 0.2);
    const push = reward - (o.baseline ? usual : 0);
    if (o.baseline) usual += (reward - usual) / Math.min(t, 50);
    z.forEach((_, i) => (z[i] += o.rate * push * (+(i === a) - p[i])));
    best.push(softmax(z)[2]);
  }
  return { best, shares: softmax(z) };
}
