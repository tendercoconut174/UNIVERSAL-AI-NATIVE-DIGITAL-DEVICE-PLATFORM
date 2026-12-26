import assert from "node:assert/strict";
import { test } from "node:test";
import { accuracy, augmentScore, changed, codes, costs, DESIGNS, detect, dream, dreamScores, grouped, judge, maskScores, normalise, overlap, planRuns, PLAIN, rateAt, receptive, scene, segment, skipgram, smallBatch, suppress, transferScore, letters, pretrained, OLD_TASK, type Design, type View } from "../src/domains/ai/lib/deep.ts";
import { ACT, convolve, cosine, pool, range, sigmoid, softmax, sum, type Mat } from "../src/domains/ai/lib/ml.ts";
import { corpus } from "../src/domains/ai/lib/words.ts";

/* The examples in the lessons, and the claims made about the labs. */
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const all = (got: number[], want: number[], d = 0.005) => { assert.equal(got.length, want.length); got.forEach((v, i) => near(v, want[i], d + 1e-9)); };

test("the switch lamp, the bends and the party", () => {
  for (const [a, b, on] of [[0, 0, 0], [1, 0, 1], [0, 1, 1], [1, 1, 0]]) assert.equal(Math.max(0, a + b) - 2 * Math.max(0, a + b - 1), on);
  all([-2, -0.5, 0, 1, 3].map(ACT.tanh.f), [-0.96, -0.46, 0, 0.76, 1]);
  all([-2, -0.5, 0, 1, 3].map(sigmoid), [0.12, 0.38, 0.5, 0.73, 0.95]);
});

test("backpropagation by hand, and one step", () => {
  const loss = (w: number, b: number) => (w * 2 + b - 5) ** 2;
  near((loss(3 + 1e-6, 1) - loss(3 - 1e-6, 1)) / 2e-6, 8, 1e-4);
  near((loss(3, 1 + 1e-6) - loss(3, 1 - 1e-6)) / 2e-6, 4, 1e-4);
  near(loss(3 - 0.05 * 8, 1 - 0.05 * 4), 1);
});

test("momentum cancels bounces and adds up steady slopes", () => {
  const push = (gs: number[]) => { let m = 0; return gs.map((g) => (m = 0.9 * m + g)); };
  all(push([10, -10, 10, -10]), [10, -1, 9.1, -1.81]);
  all(push([1, 1, 1, 1]), [1, 1.9, 2.71, 3.44]);
});

test("a plan of ten steps, and what a falling rate brings", () => {
  all([1, 2, 5, 7, 10].map((s) => rateAt(s - 1, 10, { plan: "cosine", top: 0.1, warm: 2 })), [0.05, 0.1, 0.085, 0.05, 0.004], 0.0005);
  const run = (plan: "constant" | "cosine", warm = 0, clip = 0, batch = 8) => planRuns({ plan, top: 0.3, warm, clip, batch });
  const [flat, fall, safe] = [run("constant"), run("cosine"), run("cosine", 30, 1)];
  near(flat.end, 0.5, 0.01); near(fall.end, 0.15, 0.01); near(safe.end, 0.12, 0.01);
  near(fall.worst, 1.4, 0.01); near(safe.worst, 0.98, 0.01);
  assert.ok(run("constant", 0, 0, 1).end > 2);
  near(run("constant", 0, 0, 32).end, 0.11, 0.01);
});

test("starting scale, batch and layer normalisation", () => {
  all([0.5 ** 5, 0.5 ** 10, 1.5 ** 5], [0.031, 0.001, 7.59]);
  near(1.5 ** 10, 57.7, 0.05);
  const B = normalise([[2, 200], [4, 400], [6, 600], [8, 800]], "batch");
  all(B.map((r) => r[0]), [-1.34, -0.45, 0.45, 1.34]); all(B.map((r) => r[1]), [-1.34, -0.45, 0.45, 1.34]);
  const L = normalise([[1, 2, 3], [10, 20, 30], [5, 5, 8]], "layer");
  all(L.flat(), [-1.22, 0, 1.22, -1.22, 0, 1.22, -0.71, -0.71, 1.41]);
  const mine = (how: "batch" | "layer" | "rms", seed: number, loud = 1, size = 4) => normalise(smallBatch(size, loud, seed), how)[0];
  assert.deepEqual(mine("layer", 1), mine("layer", 2));
  all(mine("layer", 1, 10), mine("layer", 1), 1e-9);
  assert.notDeepEqual(mine("batch", 1), mine("batch", 2));
  assert.deepEqual(mine("batch", 1, 1, 1), [0, 0, 0, 0, 0]);
});

test("dropout keeps the average, and shortcuts keep the signal", () => {
  near((8 + 12 + (4 + 12) + (8 + 16)) / 3, 20);
  let [plain, short] = [10, 10];
  for (let i = 0; i < 3; i++) { plain *= 0.1; short += 0.1 * short; }
  near(plain, 0.01); near(short, 13.31);
});

test("augmentation: moving helps, mirroring harms", () => {
  const right = (o: object, each = 4) => augmentScore(each, { ...PLAIN, ...o });
  const [as, moved, mirror] = [right({}), right({ shift: 2 }), right({ mirror: true })];
  assert.equal(as.seen, 1);
  near(as.fresh, 0.67, 0.01); near(moved.fresh, 0.91, 0.01); near(mirror.fresh, 0.5, 0.01);
  near(right({}, 30).fresh, 0.69, 0.01);
  near(as.sure, 0.85, 0.01); near(right({ smooth: 0.2 }).sure, 0.53, 0.01);
});

test("convolution and pooling by hand", () => {
  assert.deepEqual([0, 1, 2].map((i) => -[2, 2, 9, 9][i] + [2, 2, 9, 9][i + 1]), [0, 7, 0]);
  const m: Mat = [[1, 3, 0, 0], [0, 2, 0, 8], [4, 4, 0, 0], [4, 4, 0, 0]];
  assert.deepEqual(pool(m, 2, "max"), [[3, 8], [4, 0]]);
  assert.deepEqual(pool(m, 2, "mean"), [[1.5, 2], [4, 0]]);
  assert.deepEqual(receptive(4, 2).map((r) => r.field), [4, 10, 22, 46]);
  assert.equal(receptive(4, 1).at(-1)!.field, 9);
  // Measured on a real chain of filters: which inputs reach the one number in the middle?
  const chain = (img: Mat) => pool(convolve(pool(convolve(img, [[1, 1, 1], [1, 1, 1], [1, 1, 1]]), 2, "mean"), [[1, 1, 1], [1, 1, 1], [1, 1, 1]]), 2, "mean");
  const seen = range(10).filter((j) => chain(range(10).map((a) => range(10).map((b) => +(a === 4 && b === j))))[0][0] > 0);
  assert.equal(seen.length, 10);
  near(changed([[1, 0]], [[0, 1]]), 1); near(changed([[1, 2]], [[1, 2]]), 0);
});

test("counting weights gives the published numbers", () => {
  const total = (d: Design, k: "weights" | "work" | "layers", size?: number, apart = false) => sum(costs(d, size, apart).map((r) => r[k]));
  const known: Record<string, [number, number]> = { lenet: [61706, 5], alexnet: [61100840, 8], vgg: [138357544, 16], resnet18: [11689512, 18], resnet50: [25557032, 50], mobilenet: [4231976, 28] };
  for (const [k, [w, n]] of Object.entries(known)) { assert.equal(total(DESIGNS[k], "weights"), w, k); assert.equal(total(DESIGNS[k], "layers"), n, k); }
  near(total(DESIGNS.vgg, "work") / 1e9, 15.5, 0.05); near(total(DESIGNS.resnet50, "work") / 1e9, 4.1, 0.05);
  near(costs(DESIGNS.vgg).at(-1)!.weights / 1e6, 124, 0.5);
  assert.equal(total(DESIGNS.resnet50, "weights", 448), 25557032);
  near(total(DESIGNS.resnet50, "work", 448) / total(DESIGNS.resnet50, "work"), 4, 0.01);
  near(total(DESIGNS.resnet18, "weights", 224, true) / 1e6, 2, 0.05);
  assert.ok(total(DESIGNS.resnet18, "work", 224, true) < total(DESIGNS.resnet18, "work") / 5);
  assert.equal(3 * 3 * 256 * 512, 1179648); assert.equal(3 * 3 * 256 + 256 * 512, 133376);
});

test("a trained start wins with few pictures and loses its lead with many", () => {
  const table: [number, number[]][] = [[2, [0.44, 0.51, 0.49]], [5, [0.54, 0.63, 0.63]], [10, [0.68, 0.72, 0.75]], [60, [0.94, 0.82, 0.93]]];
  for (const [n, want] of table) all((["scratch", "frozen", "tune"] as const).map((r) => transferScore(n, r).right), want, 0.0055);
  assert.deepEqual([transferScore(1, "frozen").trained, transferScore(1, "tune").trained], [132, 4772]);
  assert.ok(accuracy(pretrained(), letters(OLD_TASK, 20, 1, 77)) > 0.8);
});

test("boxes: overlap, doubles, neighbours", () => {
  const box = (x: number, w = 10) => ({ x, y: 0, w, h: w });
  all([0, 2, 5, 10].map((d) => overlap(box(0), box(d))), [1, 0.67, 0.33, 0]);
  near(overlap(box(0), box(0, 15)), 0.44, 0.005);
  const { img, truth } = scene(0), found = (least: number, limit: number) => { const k = suppress(detect(img, least), limit); return [k.length, judge(k, truth).hits]; };
  assert.equal(detect(img, 0.4).length, 28);
  assert.deepEqual(found(0.4, 0.5), [6, 5]); assert.deepEqual(found(0.5, 0.5), [5, 5]); assert.equal(found(0.5, 0.05)[1], 4);
  const rough = scene(0.5);
  assert.equal(judge(suppress(detect(rough.img, 0.5), 0.5), rough.truth).hits, 4);
});

test("masks: accuracy misleads, and two views beat one", () => {
  const line = (n: number, from = 0) => [range(100).map((i) => +(i >= from && i < from + n))], mask = line(10);
  const s = [line(0), line(10, 2), line(30)].map((g) => maskScores(g, mask));
  all(s.map((x) => x.right), [0.9, 0.96, 0.8]); all(s.map((x) => x.dice), [0, 0.8, 0.5]);
  const dice = (how: View, size = 6, grain = 0.25) => { const r = segment(size, grain, how); return maskScores(r.guess, r.mask); };
  all((["pixel", "wide", "both"] as const).map((h) => dice(h).dice), [0.84, 0.91, 0.95]);
  near(dice("nothing", 3).right, 0.972, 0.001);
  near(dice("both", 3, 0.4).dice, 0.67, 0.005); near(dice("both", 3, 0.4).right, 0.985, 0.001);
});

test("memory cells and attention by hand", () => {
  let h = 0; all([1, 0, 0, 1].map((x) => (h = 0.5 * h + x)), [1, 0.5, 0.25, 1.125], 0);
  const a = softmax([2, 0, 1]); all(a, [0.67, 0.09, 0.24]);
  near(a[0] * 10 + a[1] * 20 + a[2] * 30, 15.8, 0.05);
  all([cosine([0.9, 0.1], [0.8, 0.2]), cosine([0.9, 0.1], [0.1, 0.9]), cosine([0.8, 0.2], [0.1, 0.9])], [0.99, 0.22, 0.35]);
});

test("word2vec sorts words once it has read enough", () => {
  const net = (n: number, rounds: number) => skipgram(corpus(n), { reach: 2, noise: 5, dims: 8, rounds });
  const m = net(600, 10);
  assert.equal(grouped(m), 1); assert.equal(m.pairs, 6640);
  near(grouped(net(600, 1)), 0.81, 0.01);
  assert.ok(grouped(net(30, 10)) < 0.2); assert.equal(net(30, 10).pairs, 332);
});

test("generative models by hand", () => {
  const rebuild = (x: number[]) => { const z = sum(x) / 4 / 2.5; return Math.max(...x.map((v, i) => Math.abs(v - z * (i + 1)))); };
  all([[2, 4, 6, 8], [3, 6, 9, 12], [2, 4, 6, 20]].map(rebuild), [0, 0, 7.2]);
  all([0.1, 0.5, 0.9].map((p) => -Math.log(p)), [2.3, 0.69, 0.11]);
  all([[1, 0], [0.8, 0.6], [0.6, 0.8], [0, 1]].map(([a, b]) => a * 5 - b), [5, 3.4, 2.2, -1]);
  assert.equal((512 * 512 * 3) / (64 * 64 * 4), 48);
});

test("latent diffusion: guidance follows the wish and costs variety", () => {
  const run = (dims: number, guide: number, rounds = 20) => { const c = codes(dims); return { kept: c.kept, ...dreamScores(c, dream(c, { wish: 1, guide, rounds }, 40).stages.at(-1)!, 1) }; };
  const [free, asked, strong] = [run(8, 0), run(8, 1), run(8, 8)];
  near(free.fits, 0.3, 0.01); assert.equal(asked.fits, 1); assert.equal(strong.fits, 1);
  near(asked.variety, 3, 0.05); near(strong.variety, 2.4, 0.05);
  near(run(2, 1).kept, 0.31, 0.005); assert.ok(run(8, 1, 1).variety < 0.1);
});
