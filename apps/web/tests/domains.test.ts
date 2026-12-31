import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import katex from "katex";
import { compile, labName } from "../src/domains/compile.ts";
import { DOMAINS, ownLessons, worlds } from "../src/domains/index.ts";
import type { Domain } from "../src/domains/types.ts";
import { withTests } from "../src/lib/code-task.ts";
import { basis } from "../src/lib/graph.ts";
import { advise, nextProbe, standings, type Evidence } from "../src/lib/guide.ts";
import { solves } from "../src/lib/rules.ts";

/* What must hold for every domain. A new domain is checked by these without a line of new code. */
const file = (path: string) => new URL(`../${path}`, import.meta.url);
const typeset = (tex: string) => katex.renderToString(tex, { throwOnError: true, strict: "ignore" });
const RESERVED = ["progress", "bench", "learn", "level", "map", "paths", "start", "labs", "challenges", "resources", "playground"];
const none: Evidence = { marks: {}, seen: [], placed: [], tried: [] };

test("domains have addresses of their own, and only one keeps bare names in saved progress", () => {
  assert.equal(new Set(DOMAINS.map((d) => d.id)).size, DOMAINS.length);
  for (const d of DOMAINS) { assert.match(d.id, /^[a-z][a-z0-9-]*$/); assert.ok(!RESERVED.includes(d.id), d.id); }
  assert.deepEqual(DOMAINS.filter((d) => d.bareKeys).map((d) => d.id), ["ai"]);
  const client = readFileSync(file("src/domains/client.tsx"), "utf8");
  for (const d of DOMAINS) assert.match(client, new RegExp(`^  "?${d.id}"?: part\\(`, "m"), `${d.id} is missing in client.tsx`);
  const keys = worlds().flatMap((w) => [...ownLessons(w).map((e) => e.key), ...w.challenges.map((c) => `!${c.id}`)]);
  assert.equal(new Set(keys).size, keys.length);
});

for (const w of worlds()) {
  const d = w.domain;
  const name = (s: string) => `${d.id}: ${s}`;
  const lessons = ownLessons(w).map((e) => e.lesson);
  const slugs = new Set(lessons.map((l) => l.slug));
  const labs = readFileSync(file(`src/domains/${d.id}/labs/index.tsx`), "utf8");
  const benched = (s: string) => assert.match(labs, new RegExp(`^  "?${s}"?: from\\(`, "m"), name(`${s} has no bench`));
  const at = new Map(w.places.map((p) => [p.slug, p]));

  test(name("every lesson has all eight parts, a bench, a picture and a calculation"), () => {
    assert.equal(slugs.size, lessons.length);
    for (const l of lessons) {
      for (const part of ["intuition", "picture", "maths", "experiments", "hood", "practice", "quiz", "deeper"] as const) assert.ok(l[part].length, name(`${l.slug} has no ${part}`));
      benched(l.slug);
      assert.ok(existsSync(file(`public/bench/${d.id}/${l.slug}.webp`)) || existsSync(file(`public/bench/${d.id}/${l.slug}.svg`)), name(`${l.slug} has no picture: run scripts/lab-pictures.mjs`));
      assert.ok(d.exercises.calculations[l.slug], name(l.slug));
      for (const q of l.quiz) { assert.ok(q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length && q.why, `${l.slug}: ${q.q}`); assert.equal(new Set(q.options).size, q.options.length); }
    }
  });

  test(name("a lesson of a chapter says what it is before anything else, and has the whole depth"), () => {
    lessons.forEach((l, i) => {
      assert.ok(l.summary.length < 130, `${l.slug}: the line below the name is too long`);
      if (!l.chapter) return assert.ok(!l.idea && !l.detail, `${l.slug} has a full idea but no chapter`);
      const [idea, more] = [l.idea!, l.detail!];
      assert.ok(idea && more, `${l.slug} needs idea and detail`);
      const first = idea.what.split(/\. /)[0].toLowerCase(), word = l.title.replace(/^What /, "").split(/[\s:,]/)[0].toLowerCase().replace(/s$/, "");
      assert.ok(first.includes(word) && / (is|are|means) /.test(first), `${l.slug}: the first sentence must say what it is`);
      for (const t of [idea.example.table, more.compare]) if (t) for (const r of t.rows) assert.equal(r.length, t.head.length, l.slug);
      assert.ok(idea.example.table.rows.length >= 2 && idea.words.length >= 3 && more.use.length >= 2 && more.avoid.length >= 2 && more.mistakes.length >= 2, l.slug);
      assert.ok(l.maths.some((m) => m.where?.length), `${l.slug}: nobody explains the symbols`);
      const all = lessons.flatMap((x, k) => (x.chapter === l.chapter ? [k] : []));
      assert.ok(all.length > 1 && all.at(-1)! - all[0] === all.length - 1 && all.includes(i), `${l.chapter} is not in one piece`);
    });
  });

  test(name("every large lab has a bench, a picture and real lessons behind it"), () => {
    for (const x of d.labs) {
      benched(labName(x));
      if (!x.skill) { assert.ok(existsSync(file(`public/bench/${d.id}/${labName(x)}.webp`)), name(x.slug)); assert.ok(x.experiments.length >= 3); }
      assert.ok(x.real && x.simpler && x.start);
      for (const s of [...x.lessons, ...(x.tasks ?? []).flatMap((t) => t.see ?? [])]) assert.ok(w.lessons.has(s.split(":").at(-1)!), `${x.slug} names ${s}, which is not a lesson here`);
    }
  });

  test(name("the map is complete, gives reasons, and puts what is needed first"), () => {
    assert.deepEqual(Object.keys(d.connections).sort(), [...slugs, ...d.labs.map(labName)].sort());
    w.places.forEach((p, i) => {
      assert.ok(p.why.length > 20, p.slug);
      for (const n of p.needs) { const k = w.places.findIndex((x) => x.slug === n); assert.ok(k >= 0 && k < i, `${p.slug} builds on ${n}, which comes later in the courses`); assert.ok(p.because[n].length > 10); }
      for (const n of Object.keys(p.near)) assert.ok((at.has(n) || w.outside[n]) && !(n in p.because), `${p.slug} near ${n}`);
    });
  });

  test(name("paths hold everything their goals build on, in an order that prepares each step"), () => {
    for (const p of w.paths) p.slugs.forEach((s, i) => at.get(s)!.needs.forEach((n) => { const k = p.slugs.indexOf(n); assert.ok(k >= 0 && k < i, `${p.id}: ${s} needs ${n}`); }));
  });

  test(name("following the advice reaches the end of every path, one ready step at a time"), () => {
    for (const p of w.paths) {
      let e = none;
      for (let i = 0; ; i++) {
        assert.ok(i <= p.slugs.length, p.id);
        const a = advise(w.places, e, p.goals).advice;
        if (a.do === "arrived") break;
        assert.equal(a.do, "learn");
        if (a.do !== "learn") return;
        assert.deepEqual(standings(w.places, e).get(a.slug)!.missing, []);
        assert.ok(p.slugs.includes(a.slug));
        const place = at.get(a.slug)!;
        e = { ...e, seen: [...e.seen, a.slug], marks: { ...e.marks, [a.slug]: Object.fromEntries(place.shows.map((k) => [k, { score: 1, misses: 0, on: "" }])) } };
      }
      assert.ok(p.goals.every((g) => e.seen.includes(g)));
      const [yes, no]: [string[], string[]] = [[], []];
      for (let s; (s = nextProbe(w.places, p.slugs, yes, no)); ) yes.push(s);
      assert.deepEqual(new Set(yes.flatMap((s) => [s, ...basis(w.places, s)])), new Set(p.slugs));
    }
  });

  test(name("exercises can be worked out, and a mistake points to something that the lesson builds on"), () => {
    for (const all of [d.exercises.calculations, d.exercises.predictions, d.exercises.code]) for (const s of Object.keys(all)) assert.ok(slugs.has(s), name(s));
    for (const p of w.places) for (const to of Object.values(p.leans)) assert.ok(basis(w.places, p.slug).includes(to), `${p.slug} leans on ${to}`);
    for (const [s, c] of Object.entries(d.exercises.calculations)) { assert.ok(c.sets.length >= 3, s); for (const n of c.sets) { assert.ok(Number.isFinite(c.answer(...n)), s); assert.doesNotMatch(c.ask(...n) + c.how(...n), /undefined|NaN|\d\.\d{7}/, s); } }
  });

  test(name("the solution of every code task passes its tests, and an empty answer does not"), () => {
    for (const [s, t] of Object.entries(d.exercises.code)) {
      const run = (code: string) => { const out: string[] = []; new Function("show", `"use strict"; {\n${withTests(code, t)}\n}`)((_: string, v: string) => out.push(v)); return out; };
      assert.deepEqual(run(t.solution), t.tests.map(() => "ok"), s);
      assert.ok(run(t.start).some((r) => r !== "ok"), s);
    }
  });

  test(name("every challenge belongs to a lesson and its solution keeps the rules"), () => {
    for (const c of d.challenges) {
      assert.ok(slugs.has(c.slug), c.id);
      const params = { ...c.start, ...c.solution };
      for (const q of c.rules ?? []) assert.ok(solves({ ...c, goals: [], rules: [q] }, { params, results: [] }), `${c.id}: the solution breaks the rule on ${q.set}`);
    }
  });

  test(name("everything the front page, the projects and the glossary point to exists"), () => {
    for (const t of d.tastes) assert.ok(t.lab ? w.labs.has(t.lab) : slugs.has(t.lesson!), t.line);
    for (const g of d.resources.glossary) assert.ok(w.lessons.has(g.slug), g.term);
    for (const p of d.projects) { assert.ok(p.steps.length >= 3 && (!p.lab || w.labs.has(p.lab)), p.slug); for (const s of p.lessons) assert.ok(w.lessons.has(s.split(":").at(-1)!), `${p.slug}: ${s}`); }
    for (const f of d.library ?? []) assert.ok(existsSync(file(f)), f);
  });

  test(name("all formulas can be typeset, in text too"), () => {
    for (const n of d.resources.notation) typeset(n.tex);
    for (const l of lessons) {
      for (const m of l.maths) { assert.ok(m.tex, `${l.slug}: empty formula`); typeset(m.tex); }
      const text = [...l.intuition, ...l.hood, ...l.practice, ...l.deeper, ...l.maths.map((m) => m.say), ...l.picture.map((p) => p.say), ...(l.idea ? [l.idea.what, l.idea.problem, l.idea.example.say, l.idea.example.then, ...l.idea.example.table.rows.flat(), ...l.idea.words.map((x) => x.means)] : []), ...(l.detail ? [...l.detail.use, ...l.detail.avoid, ...l.detail.mistakes.flatMap((x) => [x.see, x.fix]), ...(l.detail.compare?.rows.flat() ?? [])] : []), ...l.maths.flatMap((m) => (m.where ?? []).flatMap(([t, x]) => [`$${t}$`, x])), ...l.experiments.flatMap((e) => [e.try, e.see]), ...l.quiz.flatMap((q) => [q.q, q.why, ...q.options])];
      for (const t of text) {
        assert.equal((t.match(/\$/g) ?? []).length % 2, 0, `${l.slug}: unpaired $ in “${t}”`);
        for (const [, tex] of t.matchAll(/\$([^$]+)\$/g)) typeset(tex);
      }
    }
  });
}

/* A domain that exists only here: the engine takes it without knowing it. */
const blank = DOMAINS[0].courses[0].lessons[0];
const made = (id: string, lessons: Record<string, Record<string, string>>): Domain => ({
  ...DOMAINS[0], id, title: id, bareKeys: undefined, labs: [], projects: [], challenges: [], tastes: [], paths: [{ id: "all", title: "All", who: "", goals: [Object.keys(lessons).at(-1)!] }],
  exercises: { calculations: {}, predictions: {}, code: {} }, courses: [{ id: "one", title: "One", promise: "", goals: [], lessons: Object.keys(lessons).map((slug) => ({ ...blank, slug, title: slug })) }],
  connections: Object.fromEntries(Object.entries(lessons).map(([s, needs]) => [s, { why: "", needs }])),
});

test("a domain nobody has heard of gets a map, shares lessons of others and changes nothing for them", () => {
  const before = compile(DOMAINS);
  const after = compile([...DOMAINS, made("optics", { light: {}, lenses: { light: "It bends.", "ai:gradients": "The way of least time." } })]);
  const w = after.get("optics")!;
  assert.deepEqual(w.places.map((p) => p.slug), ["optics:light", "vectors", "length-and-distance", "dot-product", "derivatives", "gradients", "optics:lenses"]);
  assert.deepEqual(w.paths[0].slugs, w.places.map((p) => p.slug));
  assert.equal(w.lessons.get("gradients")!.lesson, DOMAINS[0].courses.flatMap((c) => c.lessons).find((l) => l.slug === "gradients"));
  assert.equal(w.places[5].href, "/optics/learn/gradients");
  for (const d of DOMAINS) assert.deepEqual(after.get(d.id)!.places.map((p) => [p.slug, p.needs]), before.get(d.id)!.places.map((p) => [p.slug, p.needs]));
  assert.equal(after.get("ai")!.outside["optics:lenses"].href, "/optics/learn/lenses");
});

test("mistakes in a definition are named when the site is built", () => {
  assert.throws(() => compile([made("a", { x: { "b:y": "There is no b." } })]), /no such domain/);
  assert.throws(() => compile([made("a", { x: { y: "There is no y." } })]), /does not exist/);
  assert.throws(() => compile([made("a", { x: { y: "One." }, y: { x: "Two." } })]), /builds on itself/);
  assert.throws(() => compile([made("a", { x: { "b:x": "Same name." } }), made("b", { x: {} })]), /two lessons are called x/);
});
