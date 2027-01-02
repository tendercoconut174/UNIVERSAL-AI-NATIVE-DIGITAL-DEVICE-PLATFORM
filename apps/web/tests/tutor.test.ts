import assert from "node:assert/strict";
import { test } from "node:test";
import { DOMAINS, ownLessons, worlds } from "../src/domains/index.ts";
import type { Kind } from "../src/domains/types.ts";
import { MANIFESTS } from "../src/domains/ai/labs/manifests.ts";
import { parse, write, type Progress } from "../src/lib/backup.ts";
import type { EvidenceEvent } from "../src/lib/events.ts";
import { estimateKind } from "../src/lib/learner.ts";
import {
  assistedScore, calculationHints, challengeHints, codeHints, deriveBeats, guidedMove, guidedStart,
  misconceptionResponse, parseGuided, predictionHints, quizHints, tutorBenchAction, tutorCoverage,
} from "../src/lib/tutor.ts";

const kindsOf = (domain: (typeof DOMAINS)[number], slug: string): Kind[] => [
  "questions",
  ...(domain.exercises.calculations[slug] ? ["calculation" as const] : []),
  ...(domain.exercises.predictions[slug] ? ["prediction" as const] : []),
  ...(domain.exercises.code[slug] ? ["code" as const] : []),
];

test("every lesson in every domain derives five beats without a content rewrite", () => {
  let lessons = 0, presets = 0, mistakes = 0;
  for (const w of worlds()) {
    for (const e of ownLessons(w)) {
      lessons++;
      const beats = deriveBeats({
        lesson: e.lesson, kinds: kindsOf(e.owner, e.lesson.slug),
        prediction: e.owner.exercises.predictions[e.lesson.slug],
        challenges: w.challenges.filter((c) => c.slug === e.key).length,
      });
      assert.deepEqual(beats.map((b) => b.kind), ["explain", "predict", "manipulate", "check", "reflect"], e.key);
      for (const b of beats) {
        assert.ok(b.prompt.length > 20, `${e.key} ${b.kind} prompt`);
        assert.ok(["idea", "try", "how", "finish", "more"].includes(b.step), `${e.key} ${b.kind} step`);
      }
      // The predict beat never gives away the experiment's answer.
      const see = e.lesson.experiments[0]?.see;
      if (see && !e.owner.exercises.predictions[e.lesson.slug])
        assert.ok(!beats[1].prompt.includes(see.slice(0, 40)), `${e.key} predict leaks see`);
      presets += beats.filter((b) => b.action).length > 0 ? 1 : 0;
      mistakes += tutorCoverage(e.lesson).mistakes > 0 ? 1 : 0;
    }
  }
  assert.equal(lessons, 288);
  assert.ok(presets > 200, `bench presets derivable for ${presets} lessons`);
  assert.ok(mistakes > 200, `authored mistakes available for ${mistakes} lessons`);
});

test("the beat state machine walks, completes, dismisses and resumes", () => {
  const lesson = DOMAINS[0].courses[0].lessons[0];
  const beats = deriveBeats({ lesson });
  let s = guidedStart(beats);
  assert.equal(s.at, "explain");
  s = guidedMove(s, beats, { type: "complete" });
  assert.deepEqual(s.done, ["explain"]);
  assert.equal(s.at, "predict");
  s = guidedMove(s, beats, { type: "dismiss" });
  assert.equal(s.on, false);
  assert.equal(s.at, "predict", "dismissing keeps the place");
  s = guidedMove(s, beats, { type: "resume" });
  assert.equal(s.on, true);
  s = guidedMove(s, beats, { type: "goto", beat: "reflect" });
  s = guidedMove(s, beats, { type: "next" });
  assert.equal(s.at, "reflect", "next stops at the end");
  s = guidedMove(s, beats, { type: "back" });
  assert.equal(s.at, "check");
  assert.deepEqual(parseGuided(JSON.parse(JSON.stringify(s)), beats), s, "state survives storage");
  assert.equal(parseGuided({ at: "nope", done: [], on: true }, beats), null);
  assert.equal(parseGuided("junk", beats), null);
  assert.deepEqual(parseGuided({ at: "check", done: ["explain", "explain", "bogus"], on: false }, beats),
    { at: "check", done: ["explain"], on: false });
});

test("hint ladders climb nudge, stronger, worked — and only the last gives it away", () => {
  const quiz = quizHints({ why: "Because the slope is steepest there. That is the whole story.", mistakes: [{ see: "Turning it up always helps.", fix: "Past a point it overshoots." }], terms: ["slope"] });
  assert.equal(quiz.length, 3);
  assert.ok(!quiz[0].includes("steepest"), "nudge does not reveal");
  assert.ok(quiz[2].includes("steepest"), "worked step is the authored why");
  const calc = calculationHints("Divide 12 by 3 to get 4.");
  assert.ok(!calc[0].includes("Divide 12") && calc[2].includes("Divide 12"));
  const pred = predictionHints({ ask: "What happens?", what: "Loss", because: "It falls because each step is smaller." });
  assert.ok(pred[0].includes("Loss") && pred[2].includes("falls"));
  const code = codeHints({ task: "Double it", name: "double", solution: "const double = (x) => x * 2;" });
  assert.ok(!code[0].includes("x * 2") && code[2].includes("x * 2"));
  const challenge = challengeHints({ hint: "Try the far end.", because: "The far end saturates." });
  assert.deepEqual(challenge[1], "Try the far end.");
  assert.equal(assistedScore(1, 0), 1);
  assert.equal(assistedScore(1, 1), 1, "a nudge costs nothing");
  assert.equal(assistedScore(1, 2), 0.6);
  assert.equal(assistedScore(1, 3), 0.25);
  assert.equal(assistedScore(0.4, 2), 0.4, "assistance never raises a score");
});

test("misconception responses answer the slip that was picked", () => {
  const lesson = { title: "Gradient descent", mistakes: [{ see: "Turning it up always helps.", fix: "Past a point it overshoots." }] };
  assert.ok(misconceptionResponse("mistake:gradient-descent:0", lesson).includes("overshoots"));
  assert.ok(misconceptionResponse("shape:absolute", lesson).includes("always"));
  assert.ok(misconceptionResponse("shape:direction", lesson).includes("direction"));
  assert.ok(misconceptionResponse("item:gradient-descent:q0:c1", lesson).includes("bench"));
  assert.ok(misconceptionResponse(undefined, lesson, { title: "Gradients", href: "/ai/learn/gradients" }).includes("Gradients"));
});

test("tutor bench actions go through the manifest whitelist", () => {
  const manifest = Object.values(MANIFESTS).find((m) => m.params.some((p) => p.kind === "number" && p.max !== undefined))!;
  const param = manifest.params.find((p) => p.kind === "number" && p.max !== undefined)!;
  const ok = tutorBenchAction(manifest, { type: "bench-preset", label: "Try", params: { [param.key]: param.default } });
  assert.deepEqual(ok.problems, []);
  assert.deepEqual(ok.params, { [param.key]: param.default });
  const bad = tutorBenchAction(manifest, {
    type: "bench-preset", label: "Try",
    params: { [param.key]: (param.max ?? 0) + 1000, nope: 1 },
  });
  assert.ok(bad.problems.length >= 2, bad.problems.join("; "));
  assert.ok(!("nope" in bad.params), "unknown keys never applied");
  assert.ok((bad.params[param.key] as number) <= (param.max ?? Infinity), "out-of-range clamped, not applied raw");
  assert.deepEqual(tutorBenchAction(undefined, { type: "bench-preset", label: "Try", params: { x: 1 } }).params, {});
});

test("assisted evidence is recorded, discounted, and survives backup", () => {
  const ev = (partial: Partial<EvidenceEvent>): EvidenceEvent =>
    ({ id: Math.random().toString(36), at: "2026-01-01T00:00:00.000Z", slug: "vectors", kind: "questions", outcome: 1, misses: 0, item: 0, ...partial });
  const plain = estimateKind([ev({}), ev({ item: 1 })], "vectors", "questions");
  const helped = estimateKind([ev({ assisted: true, hint: 2 }), ev({ item: 1, assisted: true, hint: 3 })], "vectors", "questions");
  assert.ok(helped.effective < plain.effective, "assisted success counts for less");
  assert.ok(helped.uncertainty > plain.uncertainty, "and leaves more uncertainty");

  const progress: Progress = {
    done: [], seen: [], checks: {}, solved: {}, runs: {}, marks: {}, placed: [], tried: {}, goals: {}, steps: {},
    events: [ev({ id: "a1", assisted: true, hint: 2 })],
  };
  const loaded = parse(write(progress, "2026-01-02"));
  assert.equal(loaded.events?.[0].assisted, true);
  assert.equal(loaded.events?.[0].hint, 2);
  const damaged = write({ ...progress, events: [ev({ id: "a2", hint: 9 })] }, "2026-01-02");
  assert.throws(() => parse(damaged), /damaged/);
});
