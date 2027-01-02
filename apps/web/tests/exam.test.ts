import assert from "node:assert/strict";
import test from "node:test";
import { DOMAINS } from "../src/domains/index.ts";
import { keyOf } from "../src/domains/compile.ts";
import {
  buildExam, retakeAt, scoreExam, scoreItem, formLength,
  PASS_MARK, CHAPTER_FLOOR, RETAKE_COOLDOWN_MS, type ExamLesson,
} from "../src/lib/exam.ts";
import { estimateKind } from "../src/lib/learner.ts";
import type { EvidenceEvent } from "../src/lib/events.ts";

const bank = (domainId: string, courseId: string): ExamLesson[] => {
  const domain = DOMAINS.find((d) => d.id === domainId)!;
  const course = domain.courses.find((c) => c.id === courseId)!;
  return course.lessons.map((lesson) => {
    const calc = domain.exercises.calculations[lesson.slug];
    return {
      slug: keyOf(domain, lesson.slug), title: lesson.title,
      chapter: lesson.chapter ?? course.title, href: `/${domain.id}/learn/${lesson.slug}`,
      quiz: lesson.quiz,
      calculations: calc ? calc.sets.map((set) => ({ ask: calc.ask(...set), answer: calc.answer(...set), how: calc.how(...set) })) : [],
      explain: { ask: `Explain ${lesson.title}`, points: [{ label: "idea", any: ["model", "data"] }, { label: "use", any: ["predict", "learn"] }] },
    };
  });
};

test("every AI course builds a stratified, interleaved, mixed form", () => {
  const ai = DOMAINS.find((d) => d.id === "ai")!;
  for (const course of ai.courses) {
    const lessons = bank("ai", course.id);
    const items = buildExam(lessons, "seed-1");
    assert.equal(items.length, Math.min(formLength(lessons.length), lessons.length * 2), course.id);
    const chapters = new Set(lessons.map((l) => l.chapter));
    for (const chapter of chapters)
      assert.ok(items.some((i) => i.chapter === chapter), `${course.id}: ${chapter} unrepresented`);
    const kinds = new Set(items.map((i) => i.kind));
    assert.ok(kinds.has("mcq") && kinds.has("calculation"), `${course.id}: kinds ${[...kinds]}`);
    assert.equal(new Set(items.map((i) => i.id)).size, items.length, `${course.id}: duplicate items`);
    for (let i = 1; i < items.length; i++)
      if (items[i].chapter === items[i - 1].chapter)
        assert.ok(items.slice(i).every((x) => x.chapter === items[i].chapter), `${course.id}: neighbours share a chapter with alternatives left`);
  }
});

test("same seed same form, fresh seed fresh sampling, no hint fields", () => {
  const lessons = bank("ai", "machine-learning");
  const a = buildExam(lessons, "attempt-1");
  assert.deepEqual(buildExam(lessons, "attempt-1"), a);
  const b = buildExam(lessons, "attempt-2");
  assert.notDeepEqual(b.map((i) => i.id), a.map((i) => i.id));
  for (const item of a) {
    assert.ok(!("hint" in item) && !("hints" in item) && !("tutor" in item));
    if (item.kind === "mcq") assert.equal(item.options![item.answer!],
      lessons.find((l) => l.slug === item.slug)!.quiz[item.item].options[lessons.find((l) => l.slug === item.slug)!.quiz[item.item].answer]);
  }
});

test("scoring: pass mark, chapter floor, calculation tolerance, explain rubric", () => {
  const lessons = bank("ai", "foundations");
  const items = buildExam(lessons, "score");
  const right = items.map((i) => i.kind === "explain" ? "the model learns from data to predict" : i.answer);
  const perfect = scoreExam(items, right);
  assert.equal(perfect.score, 1);
  assert.equal(perfect.passed, true);
  assert.equal(scoreExam(items, items.map(() => undefined)).passed, false);
  // Chapter floor: ace everything except one chapter entirely.
  const chapter = items[0].chapter;
  const lopsided = items.map((i, j) => (i.chapter === chapter ? undefined : right[j]));
  const r = scoreExam(items, lopsided);
  if (r.chapters.find((c) => c.chapter === chapter)!.of >= 2 && r.score >= PASS_MARK)
    assert.equal(r.passed, false, "chapter floor must block compensation");
  assert.ok(CHAPTER_FLOOR < PASS_MARK);
  const calc = items.find((i) => i.kind === "calculation")!;
  assert.equal(scoreItem(calc, String(calc.answer)), 1);
  assert.equal(scoreItem(calc, String((calc.answer ?? 0) + Math.max(1, Math.abs(calc.answer ?? 0)) )), 0);
  const explain = items.find((i) => i.kind === "explain");
  if (explain) {
    assert.equal(scoreItem(explain, ""), 0);
    assert.ok(scoreItem(explain, "model data") > 0 && scoreItem(explain, "model data") < 1);
  }
  // Repair routes name missed lessons.
  assert.ok(scoreExam(items, items.map(() => undefined)).chapters.every((c) => c.repair.length > 0));
});

test("retake cooldown: recorded only, fresh form after", () => {
  const now = Date.parse("2027-01-02T00:00:00Z");
  const fail = { id: "1", domain: "ai", course: "foundations", at: new Date(now).toISOString(), score: 0.4, passed: false, recorded: true, chapters: [] };
  assert.equal(retakeAt([fail], "ai", "foundations", now + 1000), now + RETAKE_COOLDOWN_MS);
  assert.equal(retakeAt([fail], "ai", "foundations", now + RETAKE_COOLDOWN_MS + 1), null);
  assert.equal(retakeAt([{ ...fail, recorded: false }], "ai", "foundations", now + 1000), null);
  assert.equal(retakeAt([fail], "ai", "deep-learning", now + 1000), null);
  const pass = { ...fail, passed: true, score: 0.9 };
  assert.ok(retakeAt([pass], "ai", "foundations", now + RETAKE_COOLDOWN_MS + 1)! > now);
});

test("exam evidence weighs double in the learner model", () => {
  const base: EvidenceEvent = { id: "a", at: "2027-01-02T00:00:00Z", slug: "x", kind: "questions", outcome: 1, misses: 0, item: 0 };
  const plain = estimateKind([base], "x", "questions");
  const exam = estimateKind([{ ...base, exam: "attempt-1" }], "x", "questions");
  assert.ok(exam.effective > plain.effective);
  assert.ok(exam.strength > plain.strength);
});
