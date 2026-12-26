import assert from "node:assert/strict";
import { test } from "node:test";
import { cosine, dot, softmax, sum } from "../src/domains/ai/lib/ml.ts";
import { bm25, BUILDS, cacheSize, cleanPile, collapse, countWeights, coverage, cutScore, fillForms, findNear, finderScore, fits, gradeAssistant, HANDBOOK, jaccard, layersNeeded, limited, linesOf, LINES, mergeRanks, nameFrames, NEXT, pairsOf, plainWords, QUESTIONS, readPile, rightLine, rotary, shelve, shingles, sightMap, solveSums, speak, spectrogram, trulyNear, webOf, webPile, webScore } from "../src/domains/ai/lib/modern.ts";

/* The examples in the lessons, and the claims made about the labs. */
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const all = (got: number[], want: number[], d = 0.005) => { assert.equal(got.length, want.length); got.forEach((v, i) => near(v, want[i], d + 1e-9)); };

test("a word looks at its sentence", () => {
  const s = [[2, 1], [0, 0], [1, 1]].map((k) => dot([1, 1], k));
  assert.deepEqual(s, [3, 0, 2]);
  all(softmax(s.map((v) => v / Math.SQRT2)), [0.62, 0.07, 0.31]);
});

test("pairs, layers and memory of cheaper attention", () => {
  assert.deepEqual([10, 100, 1000].map((n) => pairsOf("full", 1, n)), [55, 5050, 500500]);
  assert.deepEqual([10, 100, 1000].map((n) => pairsOf("window", 4, n)), [34, 394, 3994]);
  for (const kind of ["full", "window", "marks"] as const) for (const w of [2, 4, 7]) assert.equal(pairsOf(kind, w, 24), sum(sightMap(kind, w, 24).flat()));
  for (const w of [2, 4, 8]) assert.equal(layersNeeded(sightMap("window", w, 24)), Math.ceil(23 / (w - 1)));
  assert.equal(layersNeeded(sightMap("marks", 4, 24)), 1);
  near(cacheSize(100000, 32) / 1e9, 52.4, 0.05); near(cacheSize(100000, 8) / 1e9, 13.1, 0.05); near(cacheSize(100000, 32, 4000) / 1e9, 2.1, 0.05);
});

test("turning keeps only the distance", () => {
  const q = [1, 0, 0.3, 0.5, 1, 0, 0.2, 1], k = [0.8, 0.6, 1, 0, 0.1, 0.9, 1, 0.4];
  near(dot(rotary(q, 5), rotary(k, 8)), dot(rotary(q, 905), rotary(k, 908)));
  near(dot(rotary(q, 7), rotary(k, 7)), dot(q, k));
  all([30, 60].map((a) => Math.cos((a * Math.PI) / 180)), [0.87, 0.5]);
  near(Math.cos(Math.atan2(0.6, 0.8) + 0.3), 0.587, 0.0005);
});

test("the published models have exactly the weights that are counted here", () => {
  const total = (b: string) => sum(countWeights(BUILDS[b]).map((p) => p.n));
  assert.equal(total("gpt2"), 124439808);
  assert.equal(total("llama2"), 6738415616);
  assert.equal(total("llama3"), 8030261248);
});

test("top-k, top-p and min-p", () => {
  const s = [0.5, 0.3, 0.15, 0.05].map(Math.log), free = { temp: 1, k: 4, top: 1, min: 0 };
  all(limited(s, { ...free, k: 2 }), [0.625, 0.375, 0, 0]);
  all(limited(s, { ...free, top: 0.9 }), [0.53, 0.32, 0.16, 0]);
  all(limited(s, { ...free, min: 0.2 }), [0.53, 0.32, 0.16, 0]);
  all([0.5, 1, 2].map((temp) => limited(s, { ...free, temp })[0]), [0.68, 0.5, 0.38]);
  const sure = NEXT.sure.words.map((w) => w[1]), hot = { temp: 2, k: 12, top: 1, min: 0 };
  near(limited(sure, { ...hot, top: 0.9 })[0], 0.7, 0.01); near(limited(sure, { ...hot, min: 0.1 })[0], 0.91, 0.01);
});

test("copies, adverts and the exam", () => {
  const [a, b] = ["the shop opens at ten today", "the shop opens at ten tomorrow"].map((t) => shingles(t.split(" ")));
  near(jaccard(a, b), 0.6);
  const pile = webPile(), read = (o: Parameters<typeof cleanPile>[1], n = 1500) => readPile(cleanPile(pile, o), n, [pile.fresh, pile.exam, pile.unseen]);
  const raw = { alike: 2, spam: false, exam: false }, clean = { alike: 0.7, spam: true, exam: false };
  near(read(raw)[0], 2.84, 0.01); near(read(clean)[0], 2.5, 0.01); near(read(raw, 3000)[0], 2.53, 0.01);
  assert.ok(read(clean)[1] < read(clean)[2]);
  const honest = read({ ...clean, exam: true });
  assert.ok(honest[1] >= honest[2]);
  const strict = { ...clean, alike: 0.1 };
  assert.ok(cleanPile(pile, strict).length < 20 && read(strict)[0] > read(raw)[0] + 0.5);
  assert.equal(cleanPile(pile, { ...clean, exam: true }).filter((p) => p.kind === "exam").length, 0);
});

test("steps, slips and votes", () => {
  near(0.95 ** 6, 0.735, 0.001); near(0.95 ** 12, 0.54, 0.001);
  const six = solveSums({ long: 6, slip: 0.05, depth: 2, votes: 7 }), short = solveSums({ long: 2, slip: 0.05, depth: 2, votes: 1 });
  assert.ok(six.direct < 0.05 && six.written > 0.7 && six.voted > 0.97);
  near(short.direct, short.written, 0.01);
  assert.ok(solveSums({ long: 6, slip: 0.3, depth: 2, votes: 7 }).voted < 0.4);
});

test("a forced form is always valid, and not always right", () => {
  const o = { temp: 1, shown: false, force: false };
  near(fillForms(o).valid, 0.04, 0.01); near(fillForms({ ...o, shown: true }).valid, 0.42, 0.01);
  const forced = fillForms({ ...o, force: true });
  assert.equal(forced.valid, 1); near(forced.right, 0.78, 0.01);
  assert.ok(fits('{"count": 2, "size": "M", "colour": "red"}') && !fits('{"count": 2, "size": "large", "colour": "red"}'));
  near(0.9 ** 8, 0.43, 0.001);
});

test("a web of links finds neighbours, unless it falls apart", () => {
  const web = webOf(3), f = findNear(web, [0.45, -0.5], 30);
  assert.deepEqual([...f.best.slice(0, 5)].sort(), [...trulyNear(web.pts, [0.45, -0.5], 5)].sort());
  const [a, b, c] = [webScore(web, 5, true), webScore(web, 30, true), webScore(web, 5, false)];
  near(a.found, 0.973, 0.001); near(a.looked, 36, 0.5); near(b.found, 0.995, 0.001); near(c.looked, 71, 0.5);
  assert.ok(webScore(webOf(1), 5, true).found < 0.1);
});

test("cutting the handbook", () => {
  const o = { how: "words" as const, size: 10, lap: 0, title: false }, hits = (x: object, k = 1) => cutScore({ ...o, ...x }, k).hits.filter(Boolean).length;
  assert.deepEqual([hits({}), hits({ size: 60, lap: 15 }), hits({ how: "lines" }), hits({ how: "lines", title: true }), hits({ how: "pages", title: true })], [7, 11, 7, 13, 14]);
  const words = "Worn shoes can be exchanged once, but not refunded. You need the receipt.".split(" ");
  assert.equal(words.length, 13); assert.equal(Math.ceil((13 - 3) / (6 - 3)), 4);
  for (const q of QUESTIONS) assert.ok(linesOf(HANDBOOK[q.page].text)[q.line], q.q);
});

test("two searches, merged and read again", () => {
  all([[1, 2], [5, 1], [2, 9]].map(([a, b]) => 1 / (60 + a) + 1 / (60 + b)), [0.0325, 0.0318, 0.0306], 0.00005);
  all(mergeRanks([[0, 1], [1, 0]]), [1 / 61 + 1 / 62, 1 / 61 + 1 / 62]);
  assert.deepEqual([finderScore("meaning", 0).first, finderScore("words", 0).first, finderScore("both", 0).first, finderScore("both", 0).top, finderScore("both", 5).first], [10, 10, 12, 14, 14]);
  const shelf = shelve(LINES.map((l) => l.text), plainWords), s = bm25(shelf, plainWords("waterproof TR-90"));
  assert.equal(s.indexOf(Math.max(...s)), rightLine(QUESTIONS[10]));
});

test("grading search and answers", () => {
  near((1 + 1 / 3 + 1 / 2 + 0) / 4, 0.46, 0.005);
  const g = (k: number, floor: number, loose: boolean) => gradeAssistant({ k, floor, loose });
  all([g(1, 0, true).right, g(1, 0, false).right, g(1, 0.5, false).right, g(3, 0.5, false).right, g(3, 0.8, false).right], [0.41, 0.71, 0.88, 1, 0.94]);
  near(g(1, 0, true).recall, 0.86, 0.005); assert.equal(g(1, 0, false).faithful, 1);
  assert.equal(coverage("shoes weigh grams", ["Shoes weigh 310 grams."]), 1);
});

test("a question and three passages", () => all([[0.6, 0.8], [1, 0], [-0.6, 0.8]].map((d) => cosine([0.8, 0.6], d)), [0.96, 0.8, 0]));

test("vowels become columns, and columns become letters", () => {
  assert.deepEqual(["hh-ee-ll-ll-oo", "h--eee--llll-o", "-h-e-l-l-o----", "b-oo-o-k"].map(collapse), ["hello", "helo", "hello", "book"]);
  const hear = (w: string, noise = 0, wide = 30) => collapse(nameFrames(spectrogram(speak(w, noise), wide)));
  assert.deepEqual([hear("aeiou"), hear("aa"), hear("a-a"), hear("aeiou", 0, 250)], ["aeiou", "a", "aa", "aeiuou"]);
  assert.ok(hear("aeiou", 1.5, 8).length > 8);
});

test("a teacher's doubts, a small ruler and a caption", () => {
  all(softmax([4, 2, -1]), [0.88, 0.12, 0.01]); all(softmax([4, 2, -1], 2), [0.69, 0.25, 0.06]);
  all([1.4, -0.53, 0.31, 0.04].map((w) => Math.round(w / 0.2) * 0.2), [1.4, -0.6, 0.4, 0]);
  all(softmax([0.3, 0.22, 0.12], 0.1), [0.62, 0.28, 0.1]);
});
