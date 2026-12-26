import assert from "node:assert/strict";
import { test } from "node:test";
import { agreement, blend, cutTree, dbscan, emStep, firstBells, fitOf, kmeans, mergeTree, shapes, shares, silhouette } from "../src/domains/ai/lib/clustering.ts";
import { mean, sum } from "../src/lib/num.ts";

/* The examples in the lessons, worked out by the code that the labs run. */
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const line = (...v: number[]) => v.map((x) => [x, 0]);
const visits = line(1, 2, 3, 10, 11, 12);

test("six customers: the groups, distances and silhouettes of the lessons", () => {
  const two = kmeans(visits, 2);
  assert.equal(agreement(two.group, [0, 0, 0, 1, 1, 1]), 1);
  assert.deepEqual([1, 2, 3, 4].map((k) => kmeans(visits, k, 30).total), [125.5, 4, 2.5, 1]);
  near(silhouette(visits, two.group)[2], 0.8125);
  near(mean(silhouette(visits, two.group)), 0.85, 0.005);
  near(mean(silhouette(visits, [0, 0, 0, 1, 1, 2])), 0.5, 0.005);
});

test("five shops along a road are joined at the gaps of the lesson", () => {
  const X = line(1, 2, 6, 7.5, 15);
  const single = mergeTree(X, "single");
  assert.deepEqual(single.map((m) => m.at), [1, 1.5, 4, 7.5]);
  assert.deepEqual(cutTree(5, single, 2), [0, 0, 1, 1, 2]);
  assert.deepEqual(cutTree(5, single, 5), [0, 0, 0, 0, 1]);
  assert.equal(mergeTree(X, "complete")[2].at, 6.5);
  assert.equal(mergeTree(X, "average")[2].at, 5.25);
});

test("seven thefts: two groups, two core points and one that is noise", () => {
  const d = dbscan(line(1, 2, 3, 10, 11, 12, 20), 1.5, 3);
  assert.deepEqual(d.group, [0, 0, 0, 1, 1, 1, -1]);
  assert.deepEqual(d.core, [false, true, false, false, true, false, false]);
});

test("density finds the moons that k-means cuts in two", () => {
  const { X, kind } = shapes("moons");
  assert.ok(agreement(dbscan(X, 0.15, 5).group, kind) > 0.95);
  assert.ok(agreement(kmeans(X, 2).group, kind) < 0.75);
});

test("a trip of 4 km belongs to the bicycle by 82%, and every round of EM improves the fit", () => {
  const bell = (x: number) => ({ share: 0.5, mid: [x, 0], form: [4, 0, 4] });
  for (const [km, want] of [[2, 0.99], [4, 0.82], [5, 0.5], [6, 0.18]]) near(shares([bell(2), bell(8)], [km, 0])[0], want, 0.005);
  const { X } = blend("stretched");
  let bells = firstBells(X, 2, 1);
  let fit = -Infinity;
  for (let t = 0; t < 60; t++) {
    const now = fitOf(X, bells);
    // The small width that is always kept may cost a hair.
    assert.ok(now >= fit - 1e-3);
    fit = now;
    bells = emStep(X, bells);
    near(sum(bells.map((b) => b.share)), 1);
  }
});
