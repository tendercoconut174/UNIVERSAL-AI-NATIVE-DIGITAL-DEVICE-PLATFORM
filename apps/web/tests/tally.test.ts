import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ownLessons, world, worlds } from "../src/domains/index.ts";
import { merge, parse, write, type Progress } from "../src/lib/backup.ts";
import { evidence, type Saved } from "../src/lib/evidence.ts";
import { standings } from "../src/lib/guide.ts";
import { counted, inWords, percent, stageOf, tally, together } from "../src/lib/tally.ts";

const nothing: Saved = { done: [], seen: [], checks: {}, placed: [], tried: {}, marks: {}, solved: {}, runs: {} };
const count = (domain: string, p: Partial<Saved>, course?: string) => {
  const w = world(domain)!;
  return tally(ownLessons(w).filter((e) => !course || e.course === course).map((e) => e.key), standings(w.places, evidence(domain, w.places, { ...nothing, ...p })));
};

test("a percentage says 100 only when all is done, and 0 only when nothing is", () => {
  assert.deepEqual([[0, 93], [1, 300], [2, 3], [299, 300], [3, 3], [0, 0]].map(([a, b]) => percent(a, b)), [0, 1, 66, 99, 100, 0]);
});

test("lessons are done, in progress or not started, and the three add up", () => {
  const t = count("linux", { done: ["linux:services"], seen: ["linux:services", ownLessons(world("linux")!)[0].key] });
  assert.equal(t.total, 5);
  assert.equal(t.done + t.begun + t.open, t.total);
  assert.deepEqual([t.done, t.begun], [1, 1]);
  assert.equal(inWords(t), "1 of 5 lessons done, 20%");
  assert.deepEqual([counted(1), counted(12), counted(1, "step")], ["1 lesson", "12 lessons", "1 step"]);
  assert.deepEqual(["mastered", "learned", "learning", "ready", "early"].map((s) => stageOf(s as "ready")), ["done", "done", "begun", "open", "open"]);
});

test("courses add up to their domain, and domains to the whole site", () => {
  const p = { done: ["vectors", "transformers", "networking:tcp"], seen: ["matrices", "networking:tcp"] };
  for (const w of worlds()) assert.deepEqual(together(w.domain.courses.map((c) => count(w.domain.id, p, c.id))), count(w.domain.id, p), w.domain.id);
  const all = together(worlds().map((w) => count(w.domain.id, p)));
  assert.equal(all.done, 3);
  assert.equal(all.total, worlds().reduce((s, w) => s + ownLessons(w).length, 0));
});

test("one domain does not move the progress of another, unless they share the lesson", () => {
  const p = { done: ownLessons(world("ai")!).map((e) => e.key) };
  assert.equal(count("ai", p).percent, 100);
  assert.equal(count("networking", p).done, 0);
  assert.equal(count("linux", { done: ["linux:services"], seen: ["networking>linux:services"] }).done, 1);
});

test("a new lesson lowers the percentage and takes nothing away", () => {
  const w = world("linux")!;
  const slugs = ownLessons(w).map((e) => e.key);
  const st = standings(w.places, evidence("linux", w.places, { ...nothing, done: slugs }));
  assert.equal(tally(slugs, st).percent, 100);
  assert.deepEqual(tally([...slugs, "linux:brand-new"], st), { total: 6, done: 5, begun: 0, open: 1, percent: 83 });
});

test("no published lesson or lab has lost its name, so saved progress still finds it", () => {
  const now = new Set(worlds().flatMap((w) => w.places.map((p) => p.slug)));
  const published: string[] = JSON.parse(readFileSync(new URL("published.json", import.meta.url), "utf8"));
  assert.deepEqual(published.filter((s) => !now.has(s)), []);
});

test("the name of every place can stand in a link to the map as it is", () => {
  for (const w of worlds()) for (const p of w.places) assert.equal(new URL(`#${p.slug}`, "https://example.org/map").hash.slice(1), p.slug);
});

test("the step that was open last travels with the progress file, and older files still load", () => {
  const base: Progress = { done: [], seen: [], checks: {}, solved: {}, runs: {} };
  assert.deepEqual(parse(write({ ...base, at: { vectors: "how" } }, "")).at, { vectors: "how" });
  assert.equal(parse(write(base, "")).at, undefined);
  assert.throws(() => parse(write({ ...base, at: { vectors: 3 } as never }, "")));
  assert.deepEqual(merge({ ...base, at: { vectors: "try" } }, { ...base, at: { vectors: "how", matrices: "how" } }).at, { vectors: "try", matrices: "how" });
});
