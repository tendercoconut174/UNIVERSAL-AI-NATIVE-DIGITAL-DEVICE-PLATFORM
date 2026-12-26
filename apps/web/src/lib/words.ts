import { cosine, range, rng, sum, topEigen, type Vec } from "./ml.ts";

/** Sentence patterns for a tiny made-up corpus. {a|b} picks one; words in the same slot end up with similar neighbours. */
const PATTERNS = [
  "the {king|man|prince|boy} {washed|lost} his {beard|sword|brother}",
  "the {queen|woman|princess|girl} {washed|lost} her {dress|necklace|sister}",
  "the {king|queen|prince|princess} sat on the {throne|crown} in the {palace|castle}",
  "the {king|queen} ruled the kingdom from the {palace|castle}",
  "the {man|woman|boy|girl} walked to {work|school} through the street",
  "the {boy|girl|prince|princess} was young and went to play",
  "the {cat|dog|horse} {slept|ran} in the {garden|field}",
  "the {cat|dog} chased the {mouse|ball} in the garden",
  "the {farmer|man} fed the {horse|cow|dog} in the field",
  "she ate {bread|rice|mango|apple} with {tea|milk}",
  "he cooked {rice|bread} for lunch with {milk|butter}",
  "the {mango|apple} was sweet and ripe",
  "the train from {paris|rome} arrived in {delhi|tokyo}",
  "{paris|rome|delhi|tokyo} is a large city with a busy station",
  "the {train|bus} stopped at the station in the city",
];
const SKIP = new Set("the a in on to and is was with his her from for at he she through".split(" "));

export function corpus(n: number, seed = 1): string[][] {
  const r = rng(seed);
  return range(n).map((i) => PATTERNS[i % PATTERNS.length].replace(/\{([^}]+)\}/g, (_, s: string) => { const o = s.split("|"); return o[Math.floor(r() * o.length)]; }).split(" "));
}

export interface Embedding { words: string[]; vec: Vec[] }
/**
 * Word vectors from counting neighbours: how much more often do two words share a sentence than chance would give?
 * Compressing that table to a few directions gives the vectors.
 */
export function embed(sentences: string[][], dims: number): Embedding {
  const context = [...new Set(sentences.flat())];
  const words = context.filter((w) => !SKIP.has(w));
  const id = new Map(context.map((w, i) => [w, i]));
  const n = context.map(() => context.map(() => 0));
  for (const s of sentences) s.forEach((a, i) => s.forEach((b, j) => { if (i !== j && a !== "the" && b !== "the") n[id.get(a)!][id.get(b)!]++; }));
  const row = n.map((r) => sum(r));
  const all = sum(row) || 1;
  const ppmi = n.map((r, i) => r.map((c, j) => (c ? Math.max(0, Math.log((c * all) / (row[i] * row[j]))) : 0)));
  const axes = topEigen(ppmi.map((r) => ppmi.map((s) => r.reduce((t, x, k) => t + x * s[k], 0))), dims);
  return { words, vec: words.map((w) => axes.map((a) => a.vector[id.get(w)!] * Math.sqrt(Math.sqrt(Math.max(0, a.value))))) };
}
export function closest(e: Embedding, v: Vec, not: string[] = []): { word: string; sim: number }[] {
  return e.words.map((word, i) => ({ word, sim: cosine(e.vec[i], v) })).filter((x) => !not.includes(x.word)).sort((a, b) => b.sim - a.sim);
}
