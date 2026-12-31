import assert from "node:assert/strict";
import { test } from "node:test";
import { orderOf, seedOf } from "../src/lib/num.ts";

test("a shuffled order holds every option exactly once, so the right answer is never lost", () => {
  for (const count of [1, 2, 3, 4, 5]) {
    for (let i = 0; i < 200; i++) {
      const order = orderOf(count, `ai:lesson-${i}:0:0`);
      assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: count }, (_, k) => k));
    }
  }
  const options = ["wrong", "right", "also wrong"];
  for (let i = 0; i < 200; i++) {
    const shown = orderOf(options.length, `ai:lesson-${i}:1:0`).map((k) => options[k]);
    assert.deepEqual([...shown].sort(), [...options].sort());
    assert.equal(shown.filter((o) => o === "right").length, 1);
  }
});

test("the same name always gives the same order, so nothing moves on a re-render", () => {
  for (const name of ["ai:vectors:0:0", "networking:tcp:2:1", "linux:services:0:0"]) {
    assert.deepEqual(orderOf(3, name), orderOf(3, name));
    assert.equal(seedOf(name), seedOf(name));
  }
  assert.notEqual(seedOf("ai:vectors:0:0"), seedOf("ai:vectors:0:1"));
});

test("different lessons, questions and rounds get different orders", () => {
  const orders = new Set(Array.from({ length: 200 }, (_, i) => orderOf(3, `ai:lesson-${i}:0:0`).join(",")));
  assert.equal(orders.size, 6); // every order of three options turns up
  const rounds = new Set(Array.from({ length: 50 }, (_, round) => orderOf(4, `ai:vectors:0:${round}`).join(",")));
  assert.ok(rounds.size > 10, `asking again should reshuffle, saw ${rounds.size} orders in 50 rounds`);
});

test("where the right answer sits carries no signal, wherever it was written", () => {
  // The authored answer used to sit in the middle about two times in three.
  // After shuffling it should land in each position about equally often.
  for (const count of [3, 4]) {
    for (let answer = 0; answer < count; answer++) {
      const seen = Array.from({ length: count }, () => 0);
      const total = 6000;
      for (let i = 0; i < total; i++) seen[orderOf(count, `ai:lesson-${i}:0:0`).indexOf(answer)]++;
      for (const [position, n] of seen.entries()) {
        const share = n / total;
        assert.ok(share > 1 / count - 0.05 && share < 1 / count + 0.05,
          `${count} options, answer written at ${answer}: position ${position} held it ${(share * 100).toFixed(1)}% of the time`);
      }
    }
  }
});
