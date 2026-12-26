/** The maths behind cheaper attention, turned positions, model sizes, drawing words, cleaning data, step-by-step answers, forced formats, graph search, document search and hearing. */
import { clamp, cosine, dot, mean, normal, range, rng, shuffle, softmax, sum, type Mat, type Vec } from "./ml.ts";
import { corpus } from "./words.ts";

/* ------------------------------------------------------- cheaper attention */
export type Sight = "full" | "window" | "marks";
/** May word i look at word j? A window sees the last `w` words. With marks, everybody also sees every w-th word. */
export const sees = (kind: Sight, w: number, i: number, j: number): boolean => j <= i && (kind === "full" || i - j < w || (kind === "marks" && j % w === 0));
export const sightMap = (kind: Sight, w: number, n: number): Mat => range(n).map((i) => range(n).map((j) => +sees(kind, w, i, j)));
/** Which words has the last one heard of, directly or through others, after each layer? */
export function hears(map: Mat, layers: number): number[][] {
  const n = map.length;
  let known = new Set([n - 1]);
  return range(layers).map(() => { known = new Set([...known].flatMap((i) => range(n).filter((j) => map[i][j]))); return [...known].sort((a, b) => a - b); });
}
export const layersNeeded = (map: Mat): number => { const all = hears(map, map.length); return all.findIndex((k) => k.includes(0)) + 1; };
/** Pairs that are compared in one layer for a text of n words. */
export function pairsOf(kind: Sight, w: number, n: number): number {
  if (kind === "full" || w >= n) return (n * (n + 1)) / 2;
  const window = (w * (w + 1)) / 2 + (n - w) * w;
  if (kind === "window") return window;
  let far = 0; // marks that lie outside the window
  for (let m = 0; m * w < n; m++) far += Math.max(0, n - (m * w + w));
  return window + far;
}
/** Bytes that keys and values need: 32 layers, 128 numbers per head, 2 bytes per number. */
export const cacheSize = (n: number, kvHeads: number, w = Infinity): number => 2 * 32 * kvHeads * 128 * 2 * Math.min(n, w);

/* -------------------------------------------------------- turned positions */
/** How far pair i of a vector with `dim` numbers turns with each place, in radians. `stretch` slows all of them down. */
export const turnSpeed = (i: number, dim: number, stretch = 1): number => 10000 ** ((-2 * i) / dim) / stretch;
export const turnBy = ([x, y]: Vec, a: number): Vec => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/** Turns every pair of numbers by an angle that depends on the place. */
export const rotary = (v: Vec, place: number, stretch = 1): Vec => range(v.length / 2).flatMap((i) => turnBy([v[2 * i], v[2 * i + 1]], place * turnSpeed(i, v.length, stretch)));

/* --------------------------------------------------------- size of a model */
export interface Build { vocab: number; width: number; layers: number; heads: number; kv: number; ff: number; gated: boolean; places: number; tied: boolean; bias: boolean }
export const BUILDS: Record<string, Build> = {
  gpt2: { vocab: 50257, width: 768, layers: 12, heads: 12, kv: 12, ff: 3072, gated: false, places: 1024, tied: true, bias: true },
  llama2: { vocab: 32000, width: 4096, layers: 32, heads: 32, kv: 32, ff: 11008, gated: true, places: 0, tied: false, bias: false },
  llama3: { vocab: 128256, width: 4096, layers: 32, heads: 32, kv: 8, ff: 14336, gated: true, places: 0, tied: false, bias: false },
};
/** Counts the weights of a transformer, part by part. */
export function countWeights(b: Build): { name: string; n: number }[] {
  const d = b.width, side = (d / b.heads) * b.kv, extra = +b.bias;
  return [
    { name: "Word table", n: b.vocab * d + b.places * d },
    { name: "Attention", n: b.layers * (d * d + 2 * d * side + d * d + extra * (2 * d + 2 * side)) },
    { name: "Feed-forward", n: b.layers * ((b.gated ? 3 : 2) * d * b.ff + extra * (d + b.ff)) },
    { name: "Normalisation", n: (2 * b.layers + 1) * d * (1 + extra) },
    { name: "Output layer", n: b.tied ? 0 : b.vocab * d },
  ];
}

/* ----------------------------------------------------------- drawing words */
export const NEXT: Record<string, { text: string; words: [string, number][] }> = {
  open: { text: "Tonight I would like to eat", words: [["pizza", 3], ["rice", 2.9], ["soup", 2.7], ["noodles", 2.6], ["fish", 2.4], ["out", 2.2], ["something", 2], ["early", 1.2], ["with", 0.6], ["blue", -1], ["seven", -1.4], ["carpet", -2]] },
  sure: { text: "The capital of France is", words: [["Paris", 7], ["the", 2.4], ["a", 2], ["located", 1.8], ["Lyon", 1.4], ["one", 1.2], ["not", 1], ["called", 0.9], ["home", 0.4], ["blue", -1], ["seven", -1.4], ["carpet", -2]] },
};
export interface Limits { temp: number; k: number; top: number; min: number }
/** Temperature first. Then top-k, top-p and min-p each cross out words, and the rest is scaled up to 100%. */
export function limited(scores: Vec, o: Limits): Vec {
  const p = softmax(scores, o.temp), order = range(p.length).sort((a, b) => p[b] - p[a]);
  const keep = new Set<number>();
  let used = 0;
  order.forEach((i, rank) => { if (rank < o.k && used < o.top && p[i] >= o.min * p[order[0]]) keep.add(i); used += p[i]; });
  const total = sum([...keep].map((i) => p[i]));
  return p.map((v, i) => (keep.has(i) ? v / total : 0));
}
export function drawFrom(p: Vec, r: () => number): number { let u = r(); for (let i = 0; i < p.length; i++) if ((u -= p[i]) < 0) return i; return p.reduce((b, v, i) => (v > p[b] ? i : b), 0); }

/* ---------------------------------------------------------- cleaning a pile */
export type PageKind = "article" | "copy" | "spam" | "exam";
export interface Page { kind: PageKind; text: string[] }
const AD = "buy cheap watches now click here best price free money win now".split(" ");
const riddle = (r: () => number): string[] => { const one = (t: string) => { const all = t.split(" "); return all[Math.floor(r() * all.length)]; }; return `the ${one("red green white golden old broken small heavy")} ${one("lamp boat clock bridge drum window ladder bell coat kite")} near the ${one("harbour school market garden station temple river tower")} costs ${one("two three four five six seven eight nine ten")} coins`.split(" "); };
/** A pile of web pages: 60 articles, copies of a few of them, adverts, and pages with the exam in them. */
export function webPile(seed = 1): { pages: Page[]; exam: string[][]; unseen: string[][]; fresh: string[][] } {
  const r = rng(seed), all = corpus(480, 5), art = range(60).map((i) => [...all.slice(i * 4, i * 4 + 3).flat(), ...riddle(r)]);
  const exam = range(20).map(() => riddle(r)), unseen = range(20).map(() => riddle(r)), fresh = all.slice(340, 420);
  const pages: Page[] = art.map((text) => ({ kind: "article", text }));
  for (let i = 0; i < 90; i++) { const t = [...art[i % 5]]; if (i % 3) t[Math.floor(r() * t.length)] = "today"; pages.push({ kind: "copy", text: t }); }
  for (let i = 0; i < 40; i++) pages.push({ kind: "spam", text: range(18).map(() => AD[Math.floor(r() * AD.length)]) });
  for (let i = 0; i < 10; i++) pages.push({ kind: "exam", text: exam.slice((i % 5) * 4, (i % 5) * 4 + 4).flat() });
  return { pages: shuffle(pages, r), exam, unseen, fresh };
}
export const shingles = (t: string[], n = 3): Set<string> => new Set(range(Math.max(1, t.length - n + 1)).map((i) => t.slice(i, i + n).join(" ")));
/** What two texts share: common pieces divided by all pieces. */
export const jaccard = (a: Set<string>, b: Set<string>): number => { let both = 0; a.forEach((x) => { if (b.has(x)) both++; }); return both / (a.size + b.size - both || 1); };
export interface Clean { alike: number; spam: boolean; exam: boolean }
export function cleanPile(pile: ReturnType<typeof webPile>, o: Clean): Page[] {
  const kept: { page: Page; s: Set<string> }[] = [], tests = pile.exam.map((t) => shingles(t));
  for (const page of pile.pages) {
    if (o.spam && page.text.filter((w) => AD.includes(w)).length / page.text.length > 0.3) continue;
    const s = shingles(page.text);
    if (o.exam && tests.some((t) => [...t].filter((x) => s.has(x)).length / t.size > 0.6)) continue;
    if (o.alike <= 1 && kept.some((k) => jaccard(k.s, s) >= o.alike)) continue;
    kept.push({ page, s });
  }
  return kept.map((k) => k.page);
}
/** Reads as many words as the budget allows, then says how surprised the model is by a text, in bits per word. It counts word pairs. */
export function readPile(pages: Page[], budget: number, tests: string[][][]): number[] {
  const pair = new Map<string, number>(), one = new Map<string, number>(), all = new Map<string, number>();
  let left = budget, total = 0;
  for (let i = 0; left > 0 && pages.length; i++) {
    const t = pages[i % pages.length].text;
    for (let j = 0; j < t.length && left > 0; j++, left--, total++) {
      all.set(t[j], (all.get(t[j]) ?? 0) + 1);
      if (j) { one.set(t[j - 1], (one.get(t[j - 1]) ?? 0) + 1); const k = `${t[j - 1]} ${t[j]}`; pair.set(k, (pair.get(k) ?? 0) + 1); }
    }
  }
  const single = (w: string) => ((all.get(w) ?? 0) + 0.5) / (total + 0.5 * 150);
  const chance = (a: string, b: string) => ((pair.get(`${a} ${b}`) ?? 0) + 2 * single(b)) / ((one.get(a) ?? 0) + 2);
  return tests.map((test) => mean(test.flatMap((t) => t.slice(1).map((w, i) => -Math.log2(chance(t[i], w))))));
}

/* ------------------------------------------------------------ step by step */
export interface Sums { long: number; slip: number; depth: number; votes: number }
/** A solver that can do `depth` sums in its head before it has to write, and slips now and then. */
export function solveSums(o: Sums, tasks = 2000, seed = 7): { direct: number; written: number; voted: number; example: { ask: string; steps: { say: string; ok: boolean }[]; right: number } } {
  const r = rng(seed);
  let [direct, written, voted] = [0, 0, 0], example = { ask: "", steps: [] as { say: string; ok: boolean }[], right: 0 };
  for (let t = 0; t < tasks; t++) {
    const start = 10 + Math.floor(r() * 40), moves = range(o.long).map(() => (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 9))), right = start + sum(moves);
    const slipOf = () => (r() < o.slip ? (r() < 0.5 ? -1 : 1) * (r() < 0.5 ? 1 : 10) : 0);
    // At once: what fits into the head is done, and the rest is guessed.
    const head = start + sum(moves.slice(0, o.depth).map((m) => m + slipOf())), guess = sum(moves.slice(o.depth).map(() => (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 9))));
    direct += +(head + guess === right);
    const answers = range(o.votes).map((v) => {
      let now = start;
      const steps = moves.map((m) => { const slip = slipOf(), next = now + m + slip, say = `${now} ${m < 0 ? "−" : "+"} ${Math.abs(m)} = ${next}`; now = next; return { say, ok: !slip }; });
      if (!t && !v) example = { ask: `${start}${moves.map((m) => ` ${m < 0 ? "−" : "+"} ${Math.abs(m)}`).join("")}`, steps, right };
      return now;
    });
    written += +(answers[0] === right);
    const count = new Map<number, number>();
    answers.forEach((a) => count.set(a, (count.get(a) ?? 0) + 1));
    voted += +([...count].sort((a, b) => b[1] - a[1])[0][0] === right);
  }
  return { direct: direct / tasks, written: written / tasks, voted: voted / tasks, example };
}

/* ----------------------------------------------------------- forced formats */
export interface Option { t: string; score: number; fits: boolean }
/** The next pieces a chatty model would like to write in each state, for the order “two large red shirts”. */
const STATES: { say: string; options: Option[] }[] = [
  { say: "the start", options: [{ t: "Sure! Here it is: ", score: 2, fits: false }, { t: "{", score: 1.6, fits: true }, { t: "```json ", score: 1.4, fits: false }] },
  { say: "the first name", options: [{ t: '"count": ', score: 3, fits: true }, { t: "count: ", score: 1, fits: false }, { t: '"number": ', score: 0.8, fits: false }] },
  { say: "the count", options: [{ t: "2", score: 3, fits: true }, { t: '"two"', score: 1.8, fits: false }, { t: "1", score: 0, fits: true }, { t: "12", score: -0.5, fits: true }] },
  { say: "the second name", options: [{ t: ', "size": ', score: 3, fits: true }, { t: ' "size": ', score: 0.2, fits: false }] },
  { say: "the size", options: [{ t: '"L"', score: 1.8, fits: true }, { t: '"large"', score: 2.2, fits: false }, { t: '"M"', score: -0.3, fits: true }, { t: '"S"', score: -1, fits: true }] },
  { say: "the third name", options: [{ t: ', "colour": ', score: 3, fits: true }, { t: ', "color": ', score: 1.6, fits: false }] },
  { say: "the colour", options: [{ t: '"red"', score: 3, fits: true }, { t: '"dark red"', score: 0.4, fits: false }, { t: '"blue"', score: -0.4, fits: true }] },
  { say: "the end", options: [{ t: "}", score: 3, fits: true }, { t: ",}", score: 0.5, fits: false }, { t: "} Anything else?", score: 1.4, fits: false }] },
];
export const FORM_STEPS = STATES.length;
/** The chances at one step. An example in the prompt helps, and enforcing the schema crosses out what does not fit. */
export function formOdds(at: number, o: { temp: number; shown: boolean; force: boolean }): { say: string; options: (Option & { p: number })[] } {
  const s = STATES[at], raw = softmax(s.options.map((x) => x.score + (o.shown && x.fits ? 1.5 : 0)), o.temp), keep = raw.map((p, i) => (o.force && !s.options[i].fits ? 0 : p));
  return { say: s.say, options: s.options.map((x, i) => ({ ...x, p: keep[i] / sum(keep) })) };
}
const RIGHT = '{"count": 2, "size": "L", "colour": "red"}';
export function fits(text: string): boolean {
  try { const v = JSON.parse(text); return Object.keys(v).join() === "count,size,colour" && Number.isInteger(v.count) && ["S", "M", "L"].includes(v.size) && ["red", "blue", "green"].includes(v.colour); } catch { return false; }
}
export function fillForms(o: { temp: number; shown: boolean; force: boolean }, n = 500, seed = 3): { valid: number; right: number; first: string[] } {
  const r = rng(seed), all = range(n).map(() => range(FORM_STEPS).map((at) => { const { options } = formOdds(at, o); return options[drawFrom(options.map((x) => x.p), r)].t; }).join(""));
  return { valid: mean(all.map((t) => +fits(t))), right: mean(all.map((t) => +(t === RIGHT))), first: all.slice(0, 4) };
}

/* ------------------------------------------------------------- graph search */
export interface Web { pts: Vec[]; top: number[]; links: number[][][] }
const gap = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export interface Walk { path: number[]; best: number[]; looked: Set<number> }
/** Walks on one level from friend to friend, and keeps the `wide` best places seen so far. */
export function walk(web: Web, level: number, from: number, q: Vec, wide: number): Walk {
  const looked = new Set([from]), path: number[] = [], done = new Set<number>(), d = (i: number) => gap(web.pts[i], q);
  let best = [from];
  for (;;) {
    const next = best.find((i) => !done.has(i));
    if (next === undefined) return { path, best, looked };
    done.add(next); path.push(next);
    for (const j of web.links[level][next] ?? []) if (!looked.has(j)) { looked.add(j); best.push(j); }
    best = best.sort((a, b) => d(a) - d(b)).slice(0, wide);
  }
}
/** Keeps up to m friends, and skips one that is closer to a friend already chosen: so the links point in different directions. */
function choose(web: Web, i: number, options: number[], m: number): number[] {
  const out: number[] = [];
  for (const j of options.filter((j) => j !== i).sort((a, b) => gap(web.pts[a], web.pts[i]) - gap(web.pts[b], web.pts[i]))) if (out.length < m && out.every((k) => gap(web.pts[k], web.pts[j]) > gap(web.pts[i], web.pts[j]))) out.push(j);
  return out;
}
export const LEVELS = 3;
export function buildWeb(m: number, n = 1500, seed = 6): Web {
  const r = rng(seed), hubs = range(12).map(() => [r() * 1.7 - 0.85, r() * 1.7 - 0.85]);
  const pts = range(n).map(() => { const h = hubs[Math.floor(r() * hubs.length)]; return [clamp(h[0] + normal(r, 0, 0.16), -1, 1), clamp(h[1] + normal(r, 0, 0.16), -1, 1)]; });
  const web: Web = { pts, top: pts.map((_, i) => (i ? Math.min(LEVELS - 1, Math.floor(-Math.log(1 - r()) / Math.log(6))) : LEVELS - 1)), links: range(LEVELS).map(() => pts.map(() => [])) };
  for (let i = 1; i < n; i++) {
    let at = 0;
    for (let l = LEVELS - 1; l >= 0; l--) {
      const w = walk(web, l, at, pts[i], l > web.top[i] ? 1 : 24);
      at = w.best[0];
      if (l > web.top[i]) continue;
      web.links[l][i] = choose(web, i, w.best, m);
      for (const j of web.links[l][i]) { const all = [...web.links[l][j], i]; web.links[l][j] = all.length > 2 * m ? choose(web, j, all, 2 * m) : all; }
    }
  }
  return web;
}
const webs = new Map<number, Web>();
/** The web for m links per point, built once. */
export const webOf = (m: number): Web => { const w = webs.get(m) ?? buildWeb(m); webs.set(m, w); return w; };
/** From the top level down. Without levels, the walk starts on the ground. */
export function findNear(web: Web, q: Vec, wide: number, levels = true): { best: number[]; looked: number; paths: number[][] } {
  const paths: number[][] = []; let at = 0, looked = 0, best: number[] = [];
  for (let l = levels ? LEVELS - 1 : 0; l >= 0; l--) { const w = walk(web, l, at, q, l ? 1 : wide); at = w.best[0]; best = w.best; looked += w.looked.size; paths[l] = w.path; }
  return { best, looked, paths };
}
export const trulyNear = (pts: Vec[], q: Vec, k: number): number[] => range(pts.length).sort((a, b) => gap(pts[a], q) - gap(pts[b], q)).slice(0, k);
export function webScore(web: Web, wide: number, levels: boolean, k = 5, tries = 80): { found: number; looked: number } {
  const r = rng(99), all = range(tries).map(() => { const q = [r() * 1.8 - 0.9, r() * 1.8 - 0.9], f = findNear(web, q, wide, levels), near = new Set(f.best.slice(0, k)); return [mean(trulyNear(web.pts, q, k).map((i) => +near.has(i))), f.looked]; });
  return { found: mean(all.map((a) => a[0])), looked: mean(all.map((a) => a[1])) };
}

/* --------------------------------------------------------- document search */
/** The handbook of a shoe shop, one section per entry. */
export const HANDBOOK: { title: string; text: string }[] = [
  { title: "Returns", text: "You may bring unworn shoes back within 30 days. You need the receipt. The money arrives after five working days. Worn shoes can be exchanged once, but not refunded." },
  { title: "Delivery", text: "Parcels arrive after three days. Orders above 2,000 rupees are shipped free of charge. To islands it takes a week. You can change the address until the parcel has left us." },
  { title: "Opening hours", text: "The shop in Pune is open from ten to eight. It is closed on Mondays. In December it stays open until ten." },
  { title: "Repairs", text: "We put new soles on shoes for five years after purchase. It costs 400 rupees. It takes about ten days. We do not mend shoes from other makers." },
  { title: "Trail runner TR-70", text: "This model has a stiff sole for stony paths. It weighs 310 grams. It runs small, so take one size larger. It is not waterproof." },
  { title: "Rain boot RB-20", text: "This model keeps water out for hours. It weighs 540 grams. It fits true to size. Do not dry it on a heater." },
  { title: "Trail runner TR-90", text: "This model has a soft sole for forest paths. It weighs 350 grams. It fits true to size. It is waterproof." },
  { title: "City sneaker CS-10", text: "This model has a flat sole for the street. It weighs 270 grams. It runs large, so take one size smaller. It is not waterproof." },
  { title: "Leather care", text: "Wipe leather with a dry cloth. Rub in wax once a month. Never put it in a washing machine. Wet shoes dry best at room temperature." },
  { title: "Vouchers", text: "A voucher is valid for three years. It cannot be paid out in cash. If you lose it, we can block it with its number." },
];
export interface Quiz { q: string; page: number; line: number }
/** Questions with the sentence that answers them. */
export const QUESTIONS: Quiz[] = [
  { q: "How long do I have to send shoes back?", page: 0, line: 0 }, { q: "When do I get my money after a return?", page: 0, line: 2 },
  { q: "Is delivery to islands slower?", page: 1, line: 2 }, { q: "Are you open on Monday?", page: 2, line: 1 },
  { q: "What does it cost to fix a sole?", page: 3, line: 1 }, { q: "How heavy is the TR-70?", page: 4, line: 1 },
  { q: "Does the TR-70 fit true to size?", page: 4, line: 2 }, { q: "How heavy is the RB-20?", page: 5, line: 1 },
  { q: "Can I machine wash leather shoes?", page: 8, line: 2 }, { q: "What happens if I lose my voucher?", page: 9, line: 2 },
  { q: "Is the TR-90 waterproof?", page: 6, line: 3 }, { q: "What is the weight of the CS-10?", page: 7, line: 1 },
  { q: "Do you fix shoes of another brand?", page: 3, line: 3 }, { q: "Can I get cash for a voucher?", page: 9, line: 1 },
];
export const linesOf = (text: string): string[] => text.split(/(?<=\.) /);
const EMPTY = new Set("a an the is are it to of in for you your our we us i my me do does did from by if and but on at not how what which when after with within be can may has have or so this that one until about".split(" "));
const KIN: Record<string, string> = Object.fromEntries(Object.entries({ return: "returns back refund refunded refunds bring", delivery: "deliver delivered parcel parcels shipped shipping ship arrive arrives", open: "opening closed monday mondays hours", repair: "repairs fix mend soles sole", weight: "weighs heavy grams", cost: "costs price rupees charge", wash: "washing", fit: "fits runs", shoe: "shoes boot boots", lose: "lost", island: "islands", voucher: "vouchers", machine: "machines", brand: "makers other another" }).flatMap(([k, v]) => v.split(" ").flatMap((w) => [[w, k], [w.replace(/s$/, ""), k]])));
export const plainWords = (t: string): string[] => (t.toLowerCase().match(/[a-z]+(?:-\d+)?|\d+/g) ?? []).filter((w) => !EMPTY.has(w)).map((w) => (w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w));
/** Words with the same meaning become one. Product numbers mean nothing to it, as to many embedding models. */
export const meanings = (t: string): string[] => plainWords(t).filter((w) => !/\d/.test(w)).map((w) => KIN[w] ?? w);
export interface Shelf { texts: string[]; bags: string[][]; idf: Map<string, number>; long: number }
export function shelve(texts: string[], cut: (t: string) => string[]): Shelf {
  const bags = texts.map(cut), idf = new Map<string, number>();
  for (const w of new Set(bags.flat())) { const n = bags.filter((b) => b.includes(w)).length; idf.set(w, Math.log(1 + (bags.length - n + 0.5) / (n + 0.5))); }
  return { texts, bags, idf, long: mean(bags.map((b) => b.length)) };
}
/** BM25: rare words count more, repeated words less and less, and long texts get a small handicap. */
export const bm25 = (s: Shelf, ask: string[], k = 1.2, b = 0.75): Vec => s.bags.map((bag) => sum([...new Set(ask)].map((w) => { const f = bag.filter((x) => x === w).length; return ((s.idf.get(w) ?? 0) * f * (k + 1)) / (f + k * (1 - b + (b * bag.length) / s.long)); })));
/** Likeness of question and text by meaning: the cosine of weighted word counts, with related words joined. */
export function alikeBy(s: Shelf, ask: string[]): Vec {
  const vocab = [...s.idf.keys()], v = (bag: string[]) => vocab.map((w) => bag.filter((x) => x === w).length * s.idf.get(w)!), q = v(ask);
  return dot(q, q) ? s.bags.map((b) => cosine(q, v(b))) : s.bags.map(() => 0);
}
export const rankOf = (score: Vec): number[] => range(score.length).sort((a, b) => score[b] - score[a] || a - b);
/** Merges lists by place, not by score: each list gives 1 / (60 + place). */
export function mergeRanks(lists: number[][], c = 60): Vec { const s = lists[0].map(() => 0); lists.forEach((l) => l.forEach((d, i) => (s[d] += 1 / (c + i + 1)))); return s; }

export interface Cut { how: "words" | "lines" | "pages"; size: number; lap: number; title: boolean }
export interface Piece { text: string; pages: number[]; from: number; to: number }
/** Cuts the handbook into pieces. `from` and `to` count words from the start. */
export function cutBook(o: Cut): Piece[] {
  const words = HANDBOOK.flatMap((s, page) => linesOf(s.text).flatMap((l, line) => l.split(" ").map((w) => ({ w, page, line })))), pieces: Piece[] = [];
  const add = (from: number, to: number) => { const part = words.slice(from, to), pages = [...new Set(part.map((x) => x.page))]; pieces.push({ from, to, pages, text: (o.title ? `[${pages.map((p) => HANDBOOK[p].title).join(", ")}] ` : "") + part.map((x) => x.w).join(" ") }); };
  if (o.how === "words") { const step = Math.max(1, o.size - o.lap); for (let i = 0; i < words.length; i += step) { add(i, Math.min(words.length, i + o.size)); if (i + o.size >= words.length) break; } return pieces; }
  let from = 0;
  words.forEach((w, i) => { const next = words[i + 1], ends = !next || next.page !== w.page || (o.how === "lines" && next.line !== w.line); if (ends) { add(from, i + 1); from = i + 1; } });
  return pieces;
}
/** Is the sentence that answers the question whole in one of the k best pieces, and can the reader tell what it is about? */
export function cutScore(o: Cut, k: number): { hits: boolean[]; best: number[][]; sent: number; pieces: Piece[] } {
  const pieces = cutBook(o), shelf = shelve(pieces.map((p) => p.text), (t) => [...meanings(t), ...plainWords(t).filter((w) => /[a-z]+-\d/.test(w))]);
  const best = QUESTIONS.map(({ q }) => rankOf(alikeBy(shelf, [...meanings(q), ...plainWords(q).filter((w) => /[a-z]+-\d/.test(w))])).slice(0, k));
  const hits = QUESTIONS.map((q, i) => best[i].some((b) => pieces[b].text.includes(linesOf(HANDBOOK[q.page].text)[q.line])));
  return { hits, best, pieces, sent: mean(best.map((b) => sum(b.map((i) => pieces[i].text.split(" ").length)))) };
}

/** The handbook as single sentences with their headings, for search. */
export const LINES: { page: number; line: number; text: string }[] = HANDBOOK.flatMap((s, page) => linesOf(s.text).map((t, line) => ({ page, line, text: `${s.title}: ${t}` })));
const byWord = shelve(LINES.map((l) => l.text), plainWords), byMeaning = shelve(LINES.map((l) => l.text), meanings);
export const rightLine = (q: Quiz): number => LINES.findIndex((l) => l.page === q.page && l.line === q.line);
/** What a question asks for, and the words that can answer it. */
const ASKS: [RegExp, RegExp][] = [[/how long|when/i, /days?|week|month|years?/i], [/how heavy/i, /grams/i], [/cost|price/i, /rupees|free/i], [/open on/i, /closed|open from/i], [/true to size/i, /size/i], [/machine wash/i, /washing machine/i], [/lose/i, /lose/i], [/waterproof/i, /waterproof/i], [/weight/i, /grams/i], [/cash/i, /cash/i], [/brand/i, /makers/i]];
/** The careful reader: it sees question and sentence together, so it can check the product and whether this kind of answer is there. */
export function readBoth(q: string, text: string): number {
  const a = new Set([...meanings(q), ...plainWords(q)]), b = new Set([...meanings(text), ...plainWords(text)]), code = q.match(/[A-Z]+-\d+/)?.[0];
  const shared = [...a].filter((w) => b.has(w)).length / a.size, kind = ASKS.find(([ask]) => ask.test(q));
  return shared + (kind ? (kind[1].test(text) ? 0.6 : -0.3) : 0) + (code ? (text.includes(code) ? 0.6 : -0.6) : 0);
}
export type Finder = "words" | "meaning" | "both";
export function findLines(q: string, how: Finder, rerank: number): number[] {
  const w = rankOf(bm25(byWord, plainWords(q))), m = rankOf(alikeBy(byMeaning, meanings(q)));
  const first = how === "words" ? w : how === "meaning" ? m : rankOf(mergeRanks([w, m]));
  if (!rerank) return first;
  const top = first.slice(0, rerank), s = top.map((i) => readBoth(q, LINES[i].text));
  return [...rankOf(s).map((i) => top[i]), ...first.slice(rerank)];
}
export const finderScore = (how: Finder, rerank: number, k = 3): { first: number; top: number; places: number[] } => { const places = QUESTIONS.map((q) => findLines(q.q, how, rerank).indexOf(rightLine(q)) + 1); return { places, first: places.filter((p) => p === 1).length, top: places.filter((p) => p <= k).length }; };

/* ---------------------------------------------------------- grading answers */
/** Questions that the handbook cannot answer. A good assistant says so. */
export const STRANGE = ["Do you sell umbrellas?", "Who founded the company?", "Is there parking near the shop?"];
export interface Exam { k: number; floor: number; loose: boolean }
export interface Mark { q: string; known: boolean; place: number; answer: string; claims: { t: string; covered: boolean }[]; right: boolean }
/** Share of the words of a claim that also stand in the passages. */
export const coverage = (claim: string, passages: string[]): number => { const w = plainWords(claim), all = new Set(passages.flatMap(plainWords)); return w.length ? w.filter((x) => all.has(x)).length / w.length : 1; };
const INVENTED = ["Our team will gladly help you by phone at any hour.", "Members of our club get a discount of ten percent.", "Most customers receive an answer the same evening."];
export function gradeAssistant(o: Exam): { marks: Mark[]; recall: number; mrr: number; precision: number; faithful: number; right: number } {
  const all = [...QUESTIONS.map((q) => ({ q: q.q, line: rightLine(q) })), ...STRANGE.map((q) => ({ q, line: -1 }))];
  const marks = all.map(({ q, line }, n): Mark => {
    const order = findLines(q, "both", 0), got = order.slice(0, o.k), passages = got.map((i) => LINES[i].text), s = got.map((i) => readBoth(q, LINES[i].text)), top = rankOf(s)[0];
    const refuse = s[top] < o.floor, said = LINES[got[top]].text.split(": ").slice(1).join(": ");
    const claims = refuse ? [] : [said, ...(o.loose && n % 2 === 0 ? [INVENTED[n % 3]] : [])].map((t) => ({ t, covered: coverage(t, passages) > 0.7 }));
    return { q, known: line >= 0, place: line < 0 ? 0 : order.indexOf(line) + 1, answer: refuse ? "I cannot find that in the handbook." : claims.map((c) => c.t).join(" "), claims, right: line < 0 ? refuse : !refuse && got[top] === line && claims.every((c) => c.covered) };
  });
  const known = marks.filter((m) => m.known), claims = marks.flatMap((m) => m.claims);
  return { marks, recall: mean(known.map((m) => +(m.place <= o.k))), mrr: mean(known.map((m) => 1 / m.place)), precision: mean(known.map((m) => +(m.place <= o.k) / o.k)), faithful: claims.length ? mean(claims.map((c) => +c.covered)) : 1, right: mean(marks.map((m) => +m.right)) };
}

/* ---------------------------------------------------------------- hearing */
export const RATE = 8000;
/** The two strongest pitches of each vowel, in hertz. */
export const VOWELS: Record<string, [number, number]> = { a: [730, 1090], e: [530, 1840], i: [270, 2290], o: [570, 840], u: [300, 870] };
/** Speaks a row of vowels, 0.12 seconds each. A dash is a short silence. */
export function speak(word: string, noise: number, seed = 4): Vec {
  const r = rng(seed), out: Vec = [];
  for (const c of word) { const v = VOWELS[c], n = c === "-" ? 480 : 960; for (let i = 0; i < n; i++) { const t = i / RATE, fade = Math.min(1, i / 80, (n - i) / 80); out.push((v ? fade * (Math.sin(2 * Math.PI * v[0] * t) + 0.8 * Math.sin(2 * Math.PI * v[1] * t)) : 0) + normal(r, 0, noise)); } }
  return out;
}
export const BANDS = range(32).map((i) => 150 + i * 75);
/** How strong each pitch is in short stretches of the sound: one column per 20 milliseconds, `wide` milliseconds long. */
export function spectrogram(sound: Vec, wide: number): Mat {
  const n = Math.round((wide / 1000) * RATE), hop = 160;
  return range(Math.max(1, Math.floor(sound.length / hop))).map((k) => {
    const mid = k * hop + hop / 2, from = Math.round(mid - n / 2);
    const loud = (f: number) => { let [re, im] = [0, 0]; for (let i = 0; i < n; i++) { const s = (sound[from + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))), a = (2 * Math.PI * f * i) / RATE; re += s * Math.cos(a); im -= s * Math.sin(a); } return (4 * Math.hypot(re, im)) / n; };
    return BANDS.map((f) => Math.max(loud(f - 25), loud(f), loud(f + 25)));
  });
}
const shapeOf = ([a, b]: [number, number]): Vec => BANDS.map((f) => Math.exp(-(((f - a) / 90) ** 2)) + 0.8 * Math.exp(-(((f - b) / 90) ** 2)));
/** Names every column: the vowel whose pitches fit best, or a dash if it is quiet. */
export function nameFrames(spec: Mat, quiet = 0.45): string { return spec.map((col) => (Math.max(...col) < quiet ? "-" : Object.entries(VOWELS).map(([v, f]) => [v, cosine(col, shapeOf(f))] as const).sort((a, b) => b[1] - a[1])[0][0])).join(""); }
/** Joins repeated letters, then drops the dashes. */
export const collapse = (frames: string): string => [...frames].filter((c, i) => c !== frames[i - 1]).join("").replaceAll("-", "");
