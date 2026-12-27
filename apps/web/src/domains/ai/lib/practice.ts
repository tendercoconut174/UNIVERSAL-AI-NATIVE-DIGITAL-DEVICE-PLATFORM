/** The maths behind checkable rewards, curves of a classifier, honest chances, errors of numbers, judges, split models, federated learning, batching, drafting ahead, and agents with tools, plans, notes, teams and tests. */
import { bm25, plainWords, rankOf, shelve } from "./modern.ts";
import { argmax, clamp, crossEntropy, logisticStep, mean, normal, pick, range, rng, shuffle, sigmoid, softmax, std, sum, type Logistic, type Mat, type Vec } from "./ml.ts";
import { corpus } from "./words.ts";

/* ------------------------------------------------------ checkable rewards */
export type Sum = "easy" | "middle" | "hard";
/** Ways to answer a sum, how often each is right, and how often the model picks it before training. */
export const WAYS: { name: string; start: number; right: Record<Sum, number>; stamp?: boolean }[] = [
  { name: "Guess at once", start: 0.4, right: { easy: 1, middle: 0.1, hard: 0 } },
  { name: "Short working", start: 0.3, right: { easy: 1, middle: 0.45, hard: 0 } },
  { name: "Step by step", start: 0.15, right: { easy: 1, middle: 0.75, hard: 0.01 } },
  { name: "Steps, then a check", start: 0.05, right: { easy: 1, middle: 0.93, hard: 0.02 } },
  { name: "Long and confused", start: 0.03, right: { easy: 1, middle: 0.2, hard: 0 } },
  { name: "Just write “checked”", start: 0.07, right: { easy: 0, middle: 0, hard: 0 }, stamp: true },
];
/** What counts in a group is how much better an answer did than the others. If all did the same, nothing is learned. */
export function edges(rewards: Vec): Vec { const m = mean(rewards), s = std(rewards); return rewards.map((r) => (s ? (r - m) / s : 0)); }
export function practise(o: { task: Sum; check: "answer" | "stamp"; group: number; steps: number }, seed = 3): { odds: Vec; right: Vec; paid: Vec; silent: number } {
  const r = rng(seed), scores = WAYS.map((w) => Math.log(w.start)), questions = Math.round(64 / o.group);
  const share = (f: (w: (typeof WAYS)[number]) => number) => sum(softmax(scores).map((p, i) => p * f(WAYS[i])));
  const isRight = () => share((w) => w.right[o.task]), isPaid = () => share((w) => (o.check === "stamp" && w.stamp ? 1 : w.right[o.task]));
  const right = [isRight()], paid = [isPaid()]; let silent = 0;
  for (let t = 0; t < o.steps; t++) {
    const odds = softmax(scores), push = scores.map(() => 0);
    for (let q = 0; q < questions; q++) {
      const ways = range(o.group).map(() => pick(odds, r)), rewards = ways.map((w) => +(r() < WAYS[w].right[o.task] || (o.check === "stamp" && !!WAYS[w].stamp)));
      const edge = edges(rewards);
      if (edge.every((e) => !e)) silent++;
      ways.forEach((w, i) => odds.forEach((p, j) => (push[j] += (edge[i] * (+(j === w) - p)) / 64)));
    }
    push.forEach((g, j) => (scores[j] += 0.5 * g));
    right.push(isRight()); paid.push(isPaid());
  }
  return { odds: softmax(scores), right, paid, silent: o.steps ? silent / (o.steps * questions) : 0 };
}

/* ---------------------------------------------------- curves of a classifier */
/** Share of a bell curve that lies above z. */
export function above(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp((-z * z) / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? p : 1 - p;
}
/** Scores of the healthy lie around 0 with width 1. Those of the ill lie around `gap` with width `wide`. */
export interface Scorer { gap: number; wide: number }
export const RIVAL: Scorer = { gap: 2.2, wide: 2 };
const CUTS = range(1201).map((i) => 9 - i * 0.015);
/** One point for every cut-off: share of false alarms, and share of the ill that are found. */
export const rocOf = (s: Scorer): [number, number][] => CUTS.map((c) => [above(c), above((c - s.gap) / s.wide)]);
/** The same cut-offs: share found, and share of the alarms that are right. */
export const prOf = (s: Scorer, rare: number): [number, number][] => rocOf(s).map(([fa, hit]) => [hit, (rare * hit) / (rare * hit + (1 - rare) * fa || 1)]);
export const areaUnder = (pts: [number, number][]): number => sum(pts.slice(1).map(([x, y], i) => ((x - pts[i][0]) * (y + pts[i][1])) / 2));
/** Share of the ill that is found if this share of the healthy may be alarmed. */
export function foundAt(s: Scorer, allow: number): number { const pts = rocOf(s), i = pts.findIndex(([fa]) => fa >= allow); if (i < 1) return pts[0][1]; const [a, b] = [pts[i - 1], pts[i]]; return a[1] + ((b[1] - a[1]) * (allow - a[0])) / (b[0] - a[0]); }
/** Area by its meaning: how often does a random ill person score higher than a random healthy one? */
export const pairsWon = (ill: Vec, healthy: Vec): number => mean(ill.flatMap((a) => healthy.map((b) => (a > b ? 1 : a === b ? 0.5 : 0))));

/* --------------------------------------------------------- honest chances */
export interface Said { z: number; y: number }
/** Cases with a true chance, and whether they happened. */
export function forecasts(n: number, seed: number): Said[] { const r = rng(seed); return range(n).map(() => { const z = normal(r, 0.3, 1.3); return { z, y: +(r() < sigmoid(z)) }; }); }
/** A model that exaggerates multiplies its scores. A temperature divides them again. */
export const says = (z: number, over: number, temp: number): number => sigmoid((z * over) / temp);
export function reliability(cases: Said[], over: number, temp: number): { said: number; came: number; n: number }[] {
  return range(10).map((b) => { const box = cases.map((c) => [says(c.z, over, temp), c.y]).filter(([p]) => Math.min(9, Math.floor(p * 10)) === b); return { said: mean(box.map((x) => x[0])), came: mean(box.map((x) => x[1])), n: box.length }; });
}
/** Expected calibration error: the average gap between what was said and what came true, weighted by the cases. */
export const calibrationError = (bins: { said: number; came: number; n: number }[]): number => sum(bins.map((b) => b.n * Math.abs(b.said - b.came))) / sum(bins.map((b) => b.n));
/** The temperature with the smallest cross-entropy on these cases. */
export function bestTemperature(cases: Said[], over: number): number {
  const loss = (t: number) => mean(cases.map((c) => { const p = clamp(says(c.z, over, t), 1e-9, 1 - 1e-9); return -Math.log(c.y ? p : 1 - p); }));
  const all = range(96).map((i) => 0.25 + i * 0.05);
  return all[argmax(all.map((t) => -loss(t)))];
}

/* ------------------------------------------------------- errors of numbers */
/** Deliveries: kilometres, and the minutes that they took. */
export const TRIPS: [number, number][] = [[1, 12], [2, 19], [2, 16], [3, 24], [4, 25], [5, 32], [5, 27], [6, 35], [7, 37], [8, 44], [9, 45]];
export interface Errors { mae: number; rmse: number; mape: number; r2: number }
export function errorsOf(truth: Vec, guess: Vec): Errors {
  const e = truth.map((t, i) => guess[i] - t), m = mean(truth);
  return { mae: mean(e.map(Math.abs)), rmse: Math.sqrt(mean(e.map((x) => x * x))), mape: mean(e.map((x, i) => Math.abs(x / truth[i]))), r2: 1 - sum(e.map((x) => x * x)) / sum(truth.map((t) => (t - m) ** 2)) };
}
export const middleOf = (v: Vec): number => { const s = [...v].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };

/* ------------------------------------------------------------- the judges */
/** Assistant A is better, B writes more. A judge sees quality with some noise, and may like length or the first place. */
export type Order = "fixed" | "random" | "both";
export interface Judge { n: number; taste: number; first: number; order: Order }
export const EDGE = 0.4;
export function duel(j: Judge, seed: number): number {
  const r = rng(seed);
  return mean(range(j.n).map(() => {
    const lead = EDGE + normal(r) * 1.2 - j.taste, aFirst = r() < 0.5 && j.order !== "fixed", sees = (firstIsA: boolean) => +(lead + normal(r) * 0.4 + (firstIsA ? j.first : -j.first) > 0);
    return j.order === "both" ? (sees(true) + sees(false)) / 2 : sees(aFirst);
  }));
}
/** Half the width of the 95% interval of a share. */
export const halfWidth = (p: number, n: number): number => 1.96 * Math.sqrt((p * (1 - p)) / n);
export const duels = (j: Judge, times = 400): Vec => range(times).map((i) => duel(j, 1000 + i));

/* ----------------------------------------------------------- a split model */
export const LINKS = { server: ["Inside one server", 400], centre: ["Between servers", 50], office: ["An office network", 1.25] } as const;
export type Link = keyof typeof LINKS;
/** Which part of the batch each GPU works on, in each slot: first forwards, then backwards. -1 is idle. */
export function pipeline(gpus: number, parts: number): Mat {
  const half = gpus + parts - 1;
  return range(gpus).map((g) => range(2 * half).map((t) => { const p = t < half ? t - g : t - half - (gpus - 1 - g); return p >= 0 && p < parts ? p : -1; }));
}
const MODEL = { weights: 6.7e9, layers: 32, width: 4096, tokens: 8192, chip: 4e14 };
export const HAND = MODEL.tokens * MODEL.width * 2; // bytes that leave a layer
export function splitModel(o: { how: "pipe" | "tensor"; gpus: number; parts: number; link: Link }): { alone: number; step: number; busy: number; memory: number; sent: number } {
  const alone = (6 * MODEL.weights * MODEL.tokens) / MODEL.chip, speed = LINKS[o.link][1] * 1e9, { gpus, parts } = o;
  const slots = 2 * (gpus + parts - 1), sent = gpus === 1 ? 0 : o.how === "pipe" ? 2 * HAND : (4 * MODEL.layers * HAND * (gpus - 1)) / gpus;
  const step = o.how === "pipe" ? slots * (alone / (2 * gpus * parts) + (gpus > 1 ? HAND / parts / speed : 0)) : alone / gpus + sent / speed;
  return { alone, step, busy: alone / gpus / step, memory: (16 * MODEL.weights) / gpus / 1e9, sent };
}

/* ------------------------------------------------------ learning in many places */
export interface Clinic { X: Mat; y: Vec }
const truth = (a: number, b: number) => sigmoid(3 * (a + b));
export function clinics(alike: boolean, seed = 6): Clinic[] {
  const r = rng(seed);
  return range(10).map((c) => {
    const at = alike ? [0, 0] : [1.6 * Math.cos((c / 10) * 2 * Math.PI), 1.6 * Math.sin((c / 10) * 2 * Math.PI)], wide = alike ? 1.3 : 0.7;
    const X = range(20).map(() => [normal(r, at[0], wide), normal(r, at[1], wide)]);
    return { X, y: X.map(([a, b]) => +(r() < truth(a, b))) };
  });
}
const PUBLIC = (() => { const r = rng(77); return range(1500).map(() => { const x = [normal(r, 0, 1.3), normal(r, 0, 1.3)]; return { x, y: +(r() < truth(x[0], x[1])) }; }); })();
/** Surprise at new patients, in bits. */
export const publicLoss = (m: Logistic): number => mean(PUBLIC.map(({ x, y }) => crossEntropy(sigmoid(m.w[0] * x[0] + m.w[1] * x[1] + m.b), y))) / Math.LN2;
export const publicScore = (m: Logistic): number => mean(PUBLIC.map(({ x, y }) => +(+(m.w[0] * x[0] + m.w[1] * x[1] + m.b > 0) === y)));
const train = (m: Logistic, c: Clinic, steps: number) => range(steps).reduce((k) => logisticStep(k, c.X, c.y, 0.5), m);
/** Each round, the shared model visits some clinics, learns there for a while, and the changes are averaged. */
export function federate(o: { local: number; alike: boolean; join: number; noise: number }, rounds = 30): { losses: Vec; model: Logistic; alone: { right: Vec; loss: Vec } } {
  const all = clinics(o.alike), r = rng(5);
  let m: Logistic = { w: [0, 0], b: 0 };
  const losses = [publicLoss(m)];
  for (let t = 0; t < rounds; t++) {
    const changes = shuffle(range(10), r).slice(0, o.join).map((c) => {
      const k = train(m, all[c], o.local), d = [k.w[0] - m.w[0], k.w[1] - m.w[1], k.b - m.b], long = Math.hypot(...d), cap = o.noise ? Math.min(1, 1 / (long || 1)) : 1;
      return d.map((v) => v * cap + normal(r) * o.noise);
    });
    const step = [0, 1, 2].map((i) => mean(changes.map((c) => c[i])));
    m = { w: [m.w[0] + step[0], m.w[1] + step[1]], b: m.b + step[2] };
    losses.push(publicLoss(m));
  }
  const own = all.map((c) => train({ w: [0, 0], b: 0 }, c, 300));
  return { losses, model: m, alone: { right: own.map(publicScore), loss: own.map(publicLoss) } };
}

/* ------------------------------------------------------- riding together */
export interface Rider { at: number; long: number }
/** Requests with the step at which they come in and the words they need. Both kinds need 12 words on average. */
export function riders(mixed: boolean, every: number, n = 60): Rider[] {
  const r = rng(12), longs = shuffle(range(n).map((i) => (mixed ? [2, 4, 6, 36][i % 4] : 12)), r); let at = 0;
  return longs.map((long, i) => { if (i) at += -Math.log(1 - r()) * every; return { at: Math.floor(at), long }; });
}
export interface Ride { board: (number | -1)[][]; start: Vec; end: Vec; busy: number }
/** One column per step, one row per place. Fixed: a batch leaves together and ends with its longest answer. */
export function serveBatch(list: Rider[], places: number, open: boolean): Ride {
  const seat: number[] = range(places).map(() => -1), left = list.map((x) => x.long), start = list.map(() => -1), end = list.map(() => -1), board: number[][] = seat.map(() => []);
  let next = 0;
  for (let t = 0; end.some((e) => e < 0); t++) {
    if (open || seat.every((s) => s < 0)) seat.forEach((s, i) => { if (s < 0 && next < list.length && list[next].at <= t) { seat[i] = next; start[next++] = t; } });
    seat.forEach((s, i) => { board[i].push(s); if (s >= 0 && !--left[s]) { end[s] = t + 1; seat[i] = -1; } });
  }
  const steps = board[0].length;
  return { board, start, end, busy: sum(board.flat().map((x) => +(x >= 0))) / (places * steps) };
}

/* --------------------------------------------------------- drafting ahead */
const spoken = corpus(600, 2).map((s) => [...s, "."]);
export const VOCAB = [...new Set(spoken.flat())];
const seen = (() => { const m = VOCAB.map(() => VOCAB.map(() => 0.01)); for (const s of spoken) s.forEach((w, i) => m[VOCAB.indexOf(w)][VOCAB.indexOf(s[i + 1] ?? spoken[0][0])]++); return m; })();
const norm1 = (v: Vec) => { const s = sum(v); return v.map((x) => x / s); };
/** The large model: what follows each word. */
export const LARGE: Mat = seen.map(norm1);
const usual = norm1(VOCAB.map((_, j) => sum(seen.map((row) => row[j]))));
/** The small model: like the large one, but it forgets the last word in a share of the cases. */
export const smallModel = (off: number): Mat => LARGE.map((row) => row.map((p, j) => (1 - off) * p + off * usual[j]));
export type Accept = "exact" | "all";
/** What comes out for one drafted word: kept with chance min(1, p/q), otherwise drawn from what the draft gave too little. */
export function comesOut(p: Vec, q: Vec, rule: Accept): Vec {
  if (rule === "all") return q;
  const kept = q.map((x, i) => Math.min(x, p[i])), rest = 1 - sum(kept), lack = p.map((x, i) => Math.max(0, x - q[i])), all = sum(lack);
  return kept.map((k, i) => k + (all ? (rest * lack[i]) / all : 0));
}
export function draftAhead(o: { k: number; off: number; cost: number; rule: Accept }, words = 2000): { text: { w: string; by: "small" | "large" }[]; kept: number; perPass: number; faster: number; differs: number } {
  const small = smallModel(o.off), r = rng(8), text: { w: string; by: "small" | "large" }[] = [];
  let last = VOCAB.indexOf("the"), passes = 0, tried = 0, kept = 0;
  while (text.length < words) {
    passes++;
    let all = true;
    for (let i = 0; i < o.k; i++) {
      const p = LARGE[last], q = small[last], w = pick(q, r); tried++;
      if (o.rule === "all" || r() < p[w] / q[w]) { kept++; text.push({ w: VOCAB[w], by: "small" }); last = w; continue; }
      last = pick(p.map((x, j) => Math.max(0, x - q[j])), r); text.push({ w: VOCAB[last], by: "large" }); all = false; break;
    }
    if (all) { last = pick(LARGE[last], r); text.push({ w: VOCAB[last], by: "large" }); }
  }
  const differs = mean(LARGE.map((p, i) => sum(comesOut(p, small[i], o.rule).map((x, j) => Math.abs(x - p[j]))) / 2));
  return { text, kept: tried ? kept / tried : 1, perPass: text.length / passes, faster: text.length / (passes * (1 + o.k * o.cost)), differs };
}
/** Words per pass if each drafted word is kept with chance a. */
export const perPass = (a: number, k: number): number => (a === 1 ? k + 1 : (1 - a ** (k + 1)) / (1 - a));

/* ---------------------------------------------------------- calling tools */
export type Field = "date" | "amount" | "text";
export interface Tool { name: string; short: string; when: string; takes: Record<string, Field>; extra?: boolean }
export const TOOLS: Tool[] = [
  { name: "event_create", short: "Adds an event to the calendar.", when: "Use it to put a new meeting, appointment or reminder into the calendar. Book, plan, schedule.", takes: { title: "text", date: "date" } },
  { name: "event_list", short: "Shows the calendar of a day.", when: "Use it to look at what is already planned on a day. Am I free, busy, any plans?", takes: { date: "date" } },
  { name: "forecast_get", short: "Gives the weather for a city.", when: "Use it for the weather in a city on a day: rain, sun, umbrella, cold.", takes: { city: "text", date: "date" } },
  { name: "payment_send", short: "Sends money to a person.", when: "Use it to pay a person: send or transfer money in rupees.", takes: { to: "text", amount: "amount" } },
  { name: "file_search", short: "Finds a file.", when: "Use it to find a document, contract, bill or photo that the user has stored.", takes: { query: "text" } },
  { name: "event_delete", short: "Removes an event from the calendar.", when: "Use it to cancel a meeting or appointment that exists.", takes: { title: "text" }, extra: true },
  { name: "message_send", short: "Sends a message.", when: "Use it to write to a person: tell, text or mail somebody.", takes: { to: "text", text: "text" }, extra: true },
  { name: "message_search", short: "Finds a message.", when: "Use it to find what somebody wrote in a mail or chat.", takes: { query: "text" }, extra: true },
  { name: "invoice_create", short: "Creates an invoice.", when: "Use it to bill a customer for work.", takes: { to: "text", amount: "amount" }, extra: true },
  { name: "file_share", short: "Shares a file with a person.", when: "Use it to give somebody else access to a document.", takes: { name: "text", to: "text" }, extra: true },
];
export interface Wish { say: string; tool: string; args: Record<string, string> }
export const REQUESTS: Wish[] = [
  { say: "Put the dentist into my calendar for tomorrow", tool: "event_create", args: { title: "Dentist", date: "tomorrow" } },
  { say: "Am I free on Friday?", tool: "event_list", args: { date: "Friday" } },
  { say: "Will I need an umbrella in Pune tomorrow?", tool: "forecast_get", args: { city: "Pune", date: "tomorrow" } },
  { say: "Send Asha 500 rupees for the lunch", tool: "payment_send", args: { to: "Asha", amount: "500 rupees" } },
  { say: "Find the contract for my flat", tool: "file_search", args: { query: "contract flat" } },
  { say: "Schedule a meeting with Ravi on Monday", tool: "event_create", args: { title: "Meeting with Ravi", date: "Monday" } },
  { say: "Pay the plumber two thousand", tool: "payment_send", args: { to: "plumber", amount: "two thousand" } },
  { say: "How is the weather in Delhi today?", tool: "forecast_get", args: { city: "Delhi", date: "today" } },
  { say: "Where is the photo of my passport?", tool: "file_search", args: { query: "passport photo" } },
  { say: "Show my calendar for 2026-03-05", tool: "event_list", args: { date: "2026-03-05" } },
];
export const TODAY = "2026-03-02"; // a Monday
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"], NUMBERS: Record<string, number> = { two: 2, three: 3, five: 5, hundred: 100, thousand: 1000 };
/** Checks the input against its kind. An answer in words helps the model to do better. */
export const wrongWith = (kind: Field, v: string): string => (kind === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v) ? `“${v}” is not a date. Write it as YYYY-MM-DD. Today is Monday, ${TODAY}.` : kind === "amount" && !/^\d+$/.test(v) ? `“${v}” is not a number. Write digits only.` : "");
/** What the model writes after it has read the message. */
export function mend(kind: Field, v: string): string {
  if (kind === "date") { const d = new Date(`${TODAY}T00:00:00Z`), i = DAYS.indexOf(v.toLowerCase()); d.setUTCDate(d.getUTCDate() + (v === "tomorrow" ? 1 : i < 0 ? 0 : (i - 1 + 7) % 7 || 7)); return d.toISOString().slice(0, 10); }
  if (kind === "amount") { const digits = v.match(/\d+/)?.[0]; return digits ?? String(v.split(" ").reduce((a, w) => (NUMBERS[w] >= 100 ? a * NUMBERS[w] : a + (NUMBERS[w] ?? 0)), 0)); }
  return v;
}
export type Label = "name" | "short" | "when";
const labelOf = (t: Tool, how: Label) => [t.name.replace("_", " "), ...(how === "name" ? [] : [t.short]), ...(how === "when" ? [t.when] : [])].join(" ");
/** The stand-in for a model compares the words of the wish with the words of each description. */
export function chooseTool(say: string, how: Label, many: boolean): { tools: Tool[]; score: Vec; best: number } {
  const tools = TOOLS.filter((t) => many || !t.extra), score = bm25(shelve(tools.map((t) => labelOf(t, how)), plainWords), plainWords(say)), best = rankOf(score)[0];
  return { tools, score, best: score[best] > 0 ? best : -1 };
}
export interface Call { tool: string; args: Record<string, string>; reply: string; ok: boolean }
export function carryOut(w: Wish, o: { how: Label; many: boolean; explain: boolean }): { calls: Call[]; right: boolean } {
  const { tools, best } = chooseTool(w.say, o.how, o.many);
  if (best < 0) return { calls: [], right: false };
  const tool = tools[best], calls: Call[] = [];
  let args = Object.fromEntries(Object.keys(tool.takes).map((k) => [k, w.args[k] ?? w.say]));
  for (let turn = 0; turn < 2; turn++) {
    const wrong = Object.entries(tool.takes).map(([k, kind]) => wrongWith(kind, args[k])).filter(Boolean);
    calls.push({ tool: tool.name, args, ok: !wrong.length, reply: wrong.length ? (o.explain ? wrong.join(" ") : "Error 400") : "Done." });
    if (!wrong.length || !o.explain) break;
    args = Object.fromEntries(Object.entries(tool.takes).map(([k, kind]) => [k, wrongWith(kind, args[k]) ? mend(kind, args[k]) : args[k]]));
  }
  return { calls, right: tool.name === w.tool && calls[calls.length - 1].ok };
}

/* ------------------------------------------------------- one plug for all */
export interface Rpc { jsonrpc: "2.0"; id: number; method: string; params: Record<string, unknown> }
interface Offer { name: string; description: string; needs: string[]; run: (a: Record<string, string>) => string }
export const SHOPS: Record<string, { title: string; offers: Offer[]; good: Record<string, string> }> = {
  library: { title: "Library", good: { title: "Emma" }, offers: [{ name: "find_book", description: "Says on which shelf a book stands.", needs: ["title"], run: (a) => ({ Emma: "Shelf 4", Dracula: "Shelf 9, lent until Friday" })[a.title] ?? "We do not have this book." }] },
  trains: { title: "Trains", good: { from: "Pune", to: "Mumbai" }, offers: [{ name: "next_train", description: "Gives the next train between two cities.", needs: ["from", "to"], run: (a) => (a.from === a.to ? "You are already there." : `14:10 from ${a.from}, platform ${1 + ((a.from.length * a.to.length) % 6)}`) }, { name: "station_open", description: "Says when a station is open.", needs: ["city"], run: () => "Day and night" }] },
};
/** A small server that speaks the protocol: it lists its tools and runs them. */
export function mcpServer(shop: string): (m: Rpc) => object {
  const { title, offers } = SHOPS[shop], done = (id: number, result: object) => ({ jsonrpc: "2.0", id, result: { ...result, resultType: "complete", _meta: { "io.modelcontextprotocol/serverInfo": { name: title } } } });
  return ({ id, method, params }) => {
    if (method === "tools/list") return done(id, { tools: offers.map((o) => ({ name: o.name, description: o.description, inputSchema: { type: "object", properties: Object.fromEntries(o.needs.map((n) => [n, { type: "string" }])), required: o.needs } })) });
    if (method !== "tools/call") return { jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } };
    const offer = offers.find((o) => o.name === params.name), args = (params.arguments ?? {}) as Record<string, string>, say = (text: string, isError = false) => done(id, { content: [{ type: "text", text }], isError });
    if (!offer) return say(`Unknown tool: ${params.name}`, true);
    const missing = offer.needs.filter((n) => typeof args[n] !== "string");
    return missing.length ? say(`Missing: ${missing.join(", ")}`, true) : say(offer.run(args));
  };
}
export const asks = (id: number, method: string, params: Record<string, unknown> = {}): Rpc => ({ jsonrpc: "2.0", id, method, params: { ...params, _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} } } });
/** The same client for every server: ask for the tools, then use the first one. */
export function visit(shop: string, ask: "list" | "call" | "missing"): { from: "app" | "server"; m: object }[] {
  const server = mcpServer(shop), log: { from: "app" | "server"; m: object }[] = [], send = (m: Rpc) => { const back = server(m); log.push({ from: "app", m }, { from: "server", m: back }); return back; };
  const { tools } = (send(asks(1, "tools/list")) as { result: { tools: { name: string }[] } }).result;
  if (ask === "list") return log;
  send(asks(2, "tools/call", { name: tools[0].name, arguments: ask === "call" ? SHOPS[shop].good : {} }));
  return log.slice(2);
}

/* -------------------------------------------------------------- planning */
export const ERRANDS = ["money", "cake", "flowers", "form", "parcel"] as const;
/** What has to be done before: cake and flowers cost money, the parcel needs a form. */
const FIRST: Record<number, number> = { 1: 0, 2: 0, 4: 3 };
export interface Place { good: number; x: number; y: number; open: boolean }
export function town(closed: number, seed: number): Place[] { const r = rng(seed * 7919 + 13); return ERRANDS.flatMap((_, good) => range(2).map(() => ({ good, x: Math.floor(r() * 9), y: Math.floor(r() * 9), open: r() >= closed }))); }
const way = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
/** The shortest round through all that is missing, in a possible order. `not` are places known to be closed. */
export function planTrip(places: Place[], at: { x: number; y: number }, have: boolean[], not: number[]): number[] | null {
  let best: number[] | null = null, short = Infinity;
  const go = (from: { x: number; y: number }, got: boolean[], path: number[], long: number) => {
    if (long >= short) return;
    if (got.every(Boolean)) { best = path; short = long; return; }
    places.forEach((p, i) => { if (got[p.good] || not.includes(i) || (FIRST[p.good] !== undefined && !got[FIRST[p.good]])) return; go(p, got.map((g, k) => g || k === p.good), [...path, i], long + way(from, p)); });
  };
  go(at, have, [], 0);
  return best;
}
export type Planner = "step" | "plan" | "again";
export interface Stop { place: number; what: "got" | "closed" | "early" }
export function runErrands(places: Place[], how: Planner): { stops: Stop[]; walked: number; done: boolean; plans: number } {
  const have = ERRANDS.map(() => false), stops: Stop[] = [], shut: number[] = [];
  let at = { x: 4, y: 4 }, walked = 0, plans = how === "step" ? 0 : 1, route = how === "step" ? null : planTrip(places, at, have, []), wait: number[] = [];
  const visitPlace = (i: number): Stop["what"] => {
    const p = places[i]; walked += way(at, p); at = p;
    const what = !p.open ? "closed" : FIRST[p.good] !== undefined && !have[FIRST[p.good]] ? "early" : "got";
    if (what === "got") have[p.good] = true; else if (what === "closed") shut.push(i);
    stops.push({ place: i, what });
    return what;
  };
  if (how === "step") for (let n = 0; n < 40 && have.some((h) => !h); n++) {
    const can = range(places.length).filter((i) => !have[places[i].good] && !shut.includes(i) && !wait.includes(places[i].good));
    if (!can.length) break;
    const next = can.sort((a, b) => way(at, places[a]) - way(at, places[b]) || a - b)[0], what = visitPlace(next);
    if (what === "early") wait.push(places[next].good); else if (what === "got") wait = wait.filter((g) => !have[FIRST[g]]);
  } else for (let n = 0; route?.length && n < 40; n++) {
    const next = route[0]; route = route.slice(1);
    if (visitPlace(next) === "closed" && how === "again") { route = planTrip(places, at, have, shut); plans++; }
  }
  return { stops, walked, done: have.every(Boolean), plans };
}
export function manyErrands(how: Planner, closed: number, n = 300): { done: number; walked: number; wasted: number } {
  const all = range(n).map((i) => runErrands(town(closed, i), how)), good = all.filter((a) => a.done);
  return { done: good.length / n, walked: mean(good.map((a) => a.walked)), wasted: mean(all.map((a) => a.stops.filter((s) => s.what !== "got").length)) };
}

/* ---------------------------------------------------------------- memory */
export interface Turn { say: string; about?: string; value?: string }
const FACTS: [number, string, string, string][] = [
  [1, "name", "My name is Meera and I plan a trip.", "Meera"], [2, "food", "I do not eat nuts, please remember that for every meal.", "nuts"], [4, "city", "We travel to Rome.", "Rome"], [6, "budget", "The budget for the trip is 900 euros.", "900"],
  [9, "guests", "Four people travel together.", "Four"], [12, "date", "We leave on 3 May.", "3 May"], [15, "hotel", "The hotel should have a lift.", "lift"], [19, "train", "I prefer the train to the plane.", "train"],
  [23, "budget", "Correction: the budget for the trip is now 1,200 euros.", "1,200"], [27, "museum", "My mother loves museums with old coins.", "coins"], [31, "date", "Change of plan: we leave on 10 May.", "10 May"], [35, "phone", "Send the tickets to my phone, not by mail.", "phone"],
];
const CHAT = ["That sounds good.", "Can you show me more?", "What do others say about it?", "Thank you.", "Let me think about it.", "And what else?"];
export const TALK: Turn[] = range(40).map((i) => { const f = FACTS.find((x) => x[0] === i); return f ? { say: f[2], about: f[1], value: f[3] } : { say: CHAT[i % CHAT.length] }; });
export const RECALL: [string, string][] = [["name", "What is my name?"], ["food", "What do I not eat?"], ["city", "To which city do we travel, by the way?"], ["budget", "How large is the budget for the trip?"], ["guests", "How many people travel?"], ["date", "When do we leave?"], ["hotel", "What should the hotel have?"], ["train", "Train or plane?"], ["museum", "What does my mother love in museums?"], ["phone", "Where do you send the tickets?"]];
export type Keep = "none" | "summary" | "notes";
export interface Memory { keep: Keep; window: number; replace: boolean }
/** What the assistant can see when a question comes: the last turns, and what was kept of the older ones. */
export function inSight(ask: string, o: Memory): { recent: Turn[]; kept: Turn[] } {
  const recent = TALK.slice(TALK.length - o.window), old = TALK.slice(0, TALK.length - o.window).filter((t) => t.about);
  if (o.keep === "none") return { recent, kept: [] };
  if (o.keep === "summary") return { recent, kept: old.slice(-4) };
  const facts = TALK.filter((t) => t.about), notes = o.replace ? facts.filter((t, i) => !facts.slice(i + 1).some((u) => u.about === t.about)) : facts;
  const score = bm25(shelve(notes.map((t) => t.say), plainWords), plainWords(ask));
  return { recent, kept: rankOf(score).slice(0, 2).filter((i) => score[i] > 0).map((i) => notes[i]) };
}
/** The assistant takes the first fact about the subject that it reads: recent turns first, then what was kept. */
export function recall(about: string, ask: string, o: Memory): { answer: string; right: boolean; words: number } {
  const { recent, kept } = inSight(ask, o), hit = [...recent].reverse().find((t) => t.about === about) ?? (o.keep === "summary" ? [...kept].reverse() : kept).find((t) => t.about === about);
  const truth = [...TALK].reverse().find((t) => t.about === about)!.value;
  return { answer: hit?.value ?? "I do not know.", right: hit?.value === truth, words: sum([...recent, ...kept].map((t) => t.say.split(" ").length)) };
}

/* ------------------------------------------------------------------ teams */
/** Twelve documents of 5,000 tokens each. An agent reads its whole context again at every step. */
export const DOCS = 12;
const HEAD = 2, DOC = 5; // thousands of tokens: the task itself, and one document
export function readAlone(docs: number): { tokens: number; steps: number } { return { tokens: sum(range(docs).map((i) => HEAD + DOC * (i + 1))), steps: docs }; }
export function readTogether(team: number): { tokens: number; time: number } {
  if (team === 1) { const a = readAlone(DOCS); return { tokens: a.tokens, time: a.steps }; }
  const each = readAlone(DOCS / team);
  return { tokens: team * each.tokens + HEAD + (HEAD + team), time: each.steps + 2 };
}
/** A document is overlooked more often the fuller the context is. In linked work, all must also decide three things alike. */
export function teamwork(o: { team: number; linked: boolean; brief: boolean }, n = 4000): { good: number; missed: number; clash: number } {
  const r = rng(21), each = DOCS / o.team; let good = 0, missed = 0, clash = 0;
  for (let t = 0; t < n; t++) {
    const lost = range(o.team).some(() => range(each).some((i) => r() < 0.001 * (HEAD + DOC * (i + 1))));
    const choices = range(o.team).map(() => range(3).map(() => (o.brief ? +(r() < 0.03) : +(r() < 0.3))).join("")), differ = o.linked && new Set(choices).size > 1;
    missed += +lost; clash += +differ; good += +(!lost && !differ);
  }
  return { good: good / n, missed: missed / n, clash: clash / n };
}

/* --------------------------------------------------------- testing agents */
export type Grader = "result" | "says" | "path";
/** Every task has its own chance of success. The new version turns a fifth of all failures into successes. */
export const taskOdds = (n: number, better: boolean, seed: number): Vec => { const r = rng(seed); return range(n).map(() => { const p = clamp(normal(r, 0.7, 0.22), 0.05, 0.98); return better ? p + 0.2 * (1 - p) : p; }); };
export function examine(o: { n: number; k: number; grader: Grader; better: boolean }, seed: number): { share: number; always: number; truth: number; marks: boolean[][] } {
  const odds = taskOdds(o.n, o.better, seed), r = rng(seed * 31 + +o.better);
  const marks = odds.map((p) => range(o.k).map(() => { const works = r() < p, usual = r() < 0.6, claims = r() < (works ? 0.99 : 0.9); return o.grader === "result" ? works : o.grader === "says" ? claims : works && usual; }));
  return { marks, share: mean(marks.map((m) => mean(m.map(Number)))), always: mean(marks.map((m) => +m.every(Boolean))), truth: mean(odds) };
}
/** How often does a test of this size rank the better version higher? Ties count half. */
export const tellsApart = (o: { n: number; k: number; grader: Grader }, times = 300): number => mean(range(times).map((i) => { const a = examine({ ...o, better: false }, 500 + i).share, b = examine({ ...o, better: true }, 500 + i).share; return b > a ? 1 : b === a ? 0.5 : 0; }));
