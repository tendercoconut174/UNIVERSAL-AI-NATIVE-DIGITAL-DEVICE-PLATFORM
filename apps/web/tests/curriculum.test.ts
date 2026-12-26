import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import katex from "katex";
import { LESSONS, LEVELS, PATHS, lesson } from "../src/curriculum/index.ts";
import { WORKSHOPS } from "../src/curriculum/workshops.ts";
import { CODE, plain } from "../src/labs/code/index.ts";
import { hasCode } from "../src/labs/code/list.ts";
import { GLOSSARY, NOTATION } from "../src/curriculum/glossary.ts";

const slugs = new Set(LESSONS.map((l) => l.slug));
const registry = readFileSync(new URL("../src/labs/registry.tsx", import.meta.url), "utf8");
const typeset = (tex: string) => katex.renderToString(tex, { throwOnError: true, strict: "ignore" });

test("every lesson has a unique address, all eight parts and a lab", () => {
  assert.equal(slugs.size, LESSONS.length);
  for (const l of LESSONS) {
    for (const part of ["intuition", "picture", "maths", "experiments", "hood", "practice", "quiz", "deeper"] as const) assert.ok(l[part].length, `${l.slug} has no ${part}`);
    assert.match(registry, new RegExp(`^  "?${l.slug}"?: from\\(`, "m"), `${l.slug} has no lab`);
    assert.ok(existsSync(new URL(`../public/labs/${l.slug}.webp`, import.meta.url)), `${l.slug} has no picture: run scripts/lab-pictures.mjs`);
  }
});

test("prerequisites come earlier in the course, and all links point to lessons", () => {
  LESSONS.forEach((l, i) => l.needs?.forEach((n) => {
    const at = LESSONS.findIndex((x) => x.slug === n);
    assert.ok(at >= 0 && at < i, `${l.slug} builds on ${n}, which is missing or comes later`);
  }));
  for (const p of PATHS) for (const s of p.slugs) assert.ok(slugs.has(s), `path ${p.id}: ${s}`);
  for (const g of GLOSSARY) assert.ok(slugs.has(g.slug), `glossary: ${g.term}`);
  assert.equal(LEVELS.length, 5);
});

test("paths never put a lesson before one it builds on", () => {
  for (const p of PATHS) p.slugs.forEach((s, i) => LESSONS.find((l) => l.slug === s)!.needs?.forEach((n) => assert.ok(!p.slugs.includes(n) || p.slugs.indexOf(n) < i, `path ${p.id}: ${s} before ${n}`)));
});

test("questions have one valid answer and an explanation", () => {
  for (const l of LESSONS) for (const q of l.quiz) {
    assert.ok(q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length && q.why, `${l.slug}: ${q.q}`);
    assert.equal(new Set(q.options).size, q.options.length);
  }
});

test("all formulas can be typeset, in text too", () => {
  for (const n of NOTATION) typeset(n.tex);
  for (const l of LESSONS) {
    for (const m of l.maths) { assert.ok(m.tex, `${l.slug}: empty formula`); typeset(m.tex); }
    const text = [...l.intuition, ...l.hood, ...l.practice, ...l.deeper, ...l.maths.map((m) => m.say), ...l.picture.map((p) => p.say), ...l.experiments.flatMap((e) => [e.try, e.see]), ...l.quiz.flatMap((q) => [q.q, q.why, ...q.options])];
    for (const t of text) {
      assert.equal((t.match(/\$/g) ?? []).length % 2, 0, `${l.slug}: unpaired $ in “${t}”`);
      for (const [, tex] of t.matchAll(/\$([^$]+)\$/g)) typeset(tex);
    }
  }
});

test("benches that offer their code have it, and the other way round", () => {
  for (const s of Object.keys(CODE)) assert.ok((slugs.has(s) || WORKSHOPS.some((w) => s === `lab-${w.slug}`)) && hasCode(s), `${s}: add it to src/labs/code/list.ts`);
  for (const s of slugs) assert.equal(hasCode(s), s in CODE, s);
  const parts = CODE.vectors({ ax: 3, ay: 1, bx: 1, by: 3 });
  assert.match(plain(parts), /const a = \[3, 1\];/);
  assert.deepEqual(parts.filter((x) => x.live).map((x) => x.t), ["3", "1", "1", "3"]);
});

test("every large lab has a picture, a bench and real lessons behind it", () => {
  const benches = readFileSync(new URL("../src/labs/registry.tsx", import.meta.url), "utf8");
  for (const w of WORKSHOPS) {
    assert.ok(hasCode(`lab-${w.slug}`), `${w.slug} has no code`);
    assert.ok(benches.includes(`"lab-${w.slug}"`), `${w.slug} has no bench`);
    assert.ok(existsSync(new URL(`../public/labs/lab-${w.slug}.webp`, import.meta.url)), `${w.slug} has no picture: run scripts/lab-pictures.mjs`);
    assert.ok(w.experiments.length >= 3 && w.real && w.simpler);
    for (const s of w.lessons) assert.ok(lesson(s), `${w.slug} names ${s}, which is not a lesson`);
  }
});
