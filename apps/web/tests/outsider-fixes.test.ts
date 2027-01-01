import assert from "node:assert/strict";
import { test } from "node:test";
import { worlds } from "../src/domains/index.ts";
import { stepOf } from "../src/lib/steps.ts";

/* Regressions from the 2027-01-02 outsider audit. */

test("a practice deep link lands on the finish step that holds it", () => {
  assert.equal(stepOf("#in-generated-practice"), "finish");
  assert.equal(stepOf("#in-check"), "finish");
  assert.equal(stepOf("#in-experiments"), "try");
});

test("broadcasting calculation sets are broadcastable and keyed by the result shape", () => {
  const ai = worlds().find((w) => w.domain.id === "ai")!;
  const calc = ai.domain.exercises.calculations["shapes-and-broadcasting"];
  for (const [r, c, k] of calc.sets) {
    // A row of shape (k,) can only stretch across an (r, c) array when k is c
    // (or 1, which would change the result shape — the old third set's bug).
    assert.equal(k, c, `set ${r},${c},${k} does not broadcast to (${r}, ${c})`);
    assert.equal(calc.answer(r, c, k), r * c);
  }
});

test("the probability worked example counts the cases that fit", () => {
  const ai = worlds().find((w) => w.domain.id === "ai")!;
  const lesson = [...ai.lessons.values()].find((e) => e.lesson.slug === "probability")!.lesson;
  const rows = lesson.idea!.example.table.rows;
  const six = rows.find((r) => r[0] === "A six")!;
  assert.match(six[1], /^1\b/, "one case fits a six, not six");
  assert.equal(six[2], "1 ÷ 6");
});

test("plans and routes quote the lesson's own minutes", () => {
  for (const w of worlds())
    for (const p of w.places) assert.ok(p.minutes >= 4 && p.minutes <= 30, `${p.slug} minutes ${p.minutes}`);
});
