import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";
import { DOMAINS } from "../src/domains/index.ts";
import { labName } from "../src/domains/compile.ts";
import { checkCoverage, checkParams, checkReadout, sanitiseParams, type BenchManifest, type ManifestIssue } from "../src/labs/kit/manifest.ts";
import { generate, registryOf } from "../scripts/bench-manifests.mjs";

/* Every bench has a manifest: the params it holds, the readouts it shows,
 * and what can be done with it. The seams around a bench — experiments,
 * predictions, challenges, code programs, kept runs — used to agree with
 * the bench by convention and break silently when a name changed. These
 * tests hold every seam to the manifest, and the manifest to the source. */

const derived: Record<string, Record<string, BenchManifest>> = await generate();
const checkedIn: Record<string, Record<string, BenchManifest>> = {};
for (const d of DOMAINS)
  checkedIn[d.id] = (await import(`../src/domains/${d.id}/labs/manifests.ts`)).MANIFESTS;

test("the checked-in manifests are exactly what the bench source derives", () => {
  for (const d of DOMAINS)
    assert.deepEqual(checkedIn[d.id], derived[d.id],
      `${d.id}: manifests have drifted from the benches; run node scripts/bench-manifests.mjs`);
});

for (const d of DOMAINS) {
  const manifests = checkedIn[d.id];
  const name = (s: string) => `${d.id}: ${s}`;

  test(name("every registered bench has one manifest, and no manifest is unregistered"), () => {
    const { registry } = registryOf(d.id);
    assert.deepEqual(checkCoverage(d.id, registry, manifests), []);
    assert.equal(Object.keys(manifests).length, Object.keys(registry).length);
    for (const course of d.courses)
      for (const lesson of course.lessons)
        assert.ok(manifests[lesson.slug], name(`${lesson.slug} has no manifest`));
    for (const lab of d.labs)
      assert.ok(manifests[labName(lab)], name(`${labName(lab)} has no manifest`));
  });

  test(name("every manifest is internally sound"), () => {
    for (const m of Object.values(manifests)) {
      assert.equal(m.version, 1, m.slug);
      assert.ok(m.params.length > 0, name(`${m.slug} declares no params`));
      assert.equal(new Set(m.params.map((p) => p.key)).size, m.params.length, name(`${m.slug} declares a param twice`));
      assert.equal(new Set(m.readouts.map((r) => r.label)).size, m.readouts.length, name(`${m.slug} shows a readout label twice`));
      for (const p of m.params) {
        assert.equal(typeof p.default, p.kind, name(`${m.slug}.${p.key} default is not a ${p.kind}`));
        if (p.kind === "number") {
          assert.ok(Number.isFinite(p.default as number), name(`${m.slug}.${p.key} default is not finite`));
          if (p.min !== undefined) assert.ok((p.default as number) >= p.min, name(`${m.slug}.${p.key} default below its range`));
          if (p.max !== undefined) assert.ok((p.default as number) <= p.max, name(`${m.slug}.${p.key} default above its range`));
          if (p.min !== undefined && p.max !== undefined) assert.ok(p.min <= p.max, name(`${m.slug}.${p.key} range is empty`));
        }
        if (p.options) assert.ok(p.options.includes(p.default as string), name(`${m.slug}.${p.key} default is not one of its options`));
      }
      assert.ok(m.actions.includes("set") && m.actions.includes("reset"), m.slug);
      assert.equal(m.actions.includes("keep-run"), m.readouts.length > 0, name(`${m.slug} keep-run disagrees with its readouts`));
      assert.equal(m.actions.includes("show-code"), m.code, name(`${m.slug} show-code disagrees with its code flag`));
    }
  });

  test(name("experiments only set params the bench has, to values it can hold"), () => {
    const issues: ManifestIssue[] = [];
    for (const course of d.courses)
      for (const lesson of course.lessons)
        lesson.experiments.forEach((e, i) => issues.push(...checkParams(manifests[lesson.slug], e.set ?? {}, `experiment ${i + 1}`)));
    for (const lab of d.labs)
      lab.experiments.forEach((e, i) => issues.push(...checkParams(manifests[labName(lab)], e.set ?? {}, `lab experiment ${i + 1}`)));
    assert.deepEqual(issues, []);
  });

  test(name("predictions set real params and watch a real readout"), () => {
    const issues: ManifestIssue[] = [];
    for (const [slug, prediction] of Object.entries(d.exercises.predictions)) {
      const m = manifests[slug];
      assert.ok(m, name(`${slug} has a prediction but no bench`));
      issues.push(...checkParams(m, prediction.start, "prediction start"));
      issues.push(...checkParams(m, prediction.change, "prediction change"));
      issues.push(...checkReadout(m, prediction.what, "prediction"));
    }
    assert.deepEqual(issues, []);
  });

  test(name("challenges set real params, rule on real params, and watch real readouts"), () => {
    const issues: ManifestIssue[] = [];
    for (const challenge of d.challenges) {
      const m = manifests[challenge.slug];
      assert.ok(m, name(`${challenge.slug} has a challenge but no bench`));
      issues.push(...checkParams(m, challenge.start, `challenge ${challenge.id} start`));
      issues.push(...checkParams(m, challenge.solution, `challenge ${challenge.id} solution`));
      for (const goal of challenge.goals) issues.push(...checkReadout(m, goal.what, `challenge ${challenge.id}`));
      for (const rule of challenge.rules ?? [])
        if (!m.params.some((p) => p.key === rule.set))
          issues.push({ slug: challenge.slug, where: `challenge ${challenge.id}`, problem: `rules on "${rule.set}", which the bench does not have` });
    }
    assert.deepEqual(issues, []);
  });

  test(name("the with-code list and the manifests agree about showing code"), () => {
    const withCode = new Set(d.withCode ?? []);
    for (const m of Object.values(manifests))
      assert.equal(m.code, withCode.has(m.slug), name(`${m.slug} code flag disagrees with with-code`));
  });
}

test("ai: every with-code bench has a program, every program is with-code, and programs only read declared params", async () => {
  const { CODE } = await import("../src/domains/ai/labs/code/index.ts");
  const { WITH_CODE } = await import("../src/domains/ai/with-code.ts");
  assert.deepEqual(Object.keys(CODE).sort(), [...WITH_CODE].sort());

  // Parse the program files: each slug's program may read p.<key> only for
  // params its bench declares, plus `steps`, which the bench shell adds.
  const dir = new URL("../src/domains/ai/labs/code/", import.meta.url);
  const issues: string[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "index.ts" && f !== "run.worker.ts")) {
    const sf = ts.createSourceFile(file, readFileSync(new URL(file, dir), "utf8"), ts.ScriptTarget.Latest, true);
    const visit = (node: ts.Node) => {
      if (ts.isPropertyAssignment(node) && ts.isArrowFunction(node.initializer) && node.initializer.parameters[0]?.name.getText() === "p") {
        const slug = node.name.getText().replace(/^"|"$/g, "");
        const manifest = checkedIn.ai[slug];
        if (!manifest) { issues.push(`${slug}: program but no manifest`); return; }
        const declared = new Set([...manifest.params.map((p) => p.key), "steps"]);
        const reads = (n: ts.Node) => {
          if (ts.isPropertyAccessExpression(n) && n.expression.getText() === "p" && !declared.has(n.name.text))
            issues.push(`${slug}: program reads p.${n.name.text}, which the bench does not hold`);
          n.forEachChild(reads);
        };
        reads(node.initializer.body);
      }
      node.forEachChild(visit);
    };
    visit(sf);
  }
  assert.deepEqual(issues, []);
});

/* The checks themselves, on deliberately broken fixtures: each seam break
 * the manifest exists to catch must actually be caught. */

const fixture: BenchManifest = {
  version: 1, domain: "ai", slug: "fixture", component: "Fixture", module: "fixture",
  params: [
    { key: "lr", kind: "number", default: 0.1, label: "Learning rate", min: 0.01, max: 2, step: 0.01 },
    { key: "kind", kind: "string", default: "ridge", options: ["ridge", "lasso"] },
    { key: "playing", kind: "boolean", default: false },
    { key: "text", kind: "string", default: "" },
  ],
  readouts: [{ id: "Loss", label: "Loss" }, { id: "Chance of * or more", label: "Chance of * or more" }],
  actions: ["set", "reset", "keep-run"],
  code: false,
};

test("checkParams catches unknown keys, wrong kinds, out-of-range and unoffered choices", () => {
  assert.deepEqual(checkParams(fixture, { lr: 0.5, kind: "lasso", playing: true, text: "anything" }, "experiment"), []);
  const problems = (params: Record<string, unknown>) => checkParams(fixture, params, "experiment").map((i) => i.problem);
  assert.match(problems({ rate: 0.5 })[0], /does not have/);
  assert.match(problems({ lr: "fast" })[0], /holds a number/);
  assert.match(problems({ lr: Number.NaN })[0], /NaN/);
  assert.match(problems({ lr: 99 })[0], /above its maximum/);
  assert.match(problems({ lr: 0 })[0], /below its minimum/);
  assert.match(problems({ kind: "elastic" })[0], /not one of/);
  assert.match(problems({ playing: "yes" })[0], /holds a boolean/);
});

test("checkReadout catches a renamed readout and matches pattern labels", () => {
  assert.deepEqual(checkReadout(fixture, "Loss", "prediction"), []);
  assert.deepEqual(checkReadout(fixture, "Chance of 3 or more", "prediction"), []);
  assert.match(checkReadout(fixture, "Cost", "prediction")[0].problem, /does not measure/);
  assert.match(checkReadout(fixture, "Chance of or more", "prediction")[0].problem, /does not measure/);
});

test("checkCoverage catches missing, extra and mismatched manifests", () => {
  const registry = { fixture: { component: "Fixture", module: "fixture" } };
  assert.deepEqual(checkCoverage("ai", registry, { fixture }), []);
  assert.match(checkCoverage("ai", registry, {})[0].problem, /no manifest/);
  assert.match(checkCoverage("ai", {} as Record<string, { component: string; module: string }>, { fixture })[0].problem, /not registered/);
  assert.match(checkCoverage("ai", { fixture: { component: "Other", module: "fixture" } }, { fixture })[0].problem, /registry loads/);
});

test("sanitiseParams restores a kept run gracefully: drops the unknown, clamps, keeps the rest", () => {
  assert.deepEqual(
    sanitiseParams(fixture, { lr: 0.5, kind: "lasso", playing: true, text: "kept" }),
    { lr: 0.5, kind: "lasso", playing: true, text: "kept" },
  );
  assert.deepEqual(sanitiseParams(fixture, { lr: 99 }), { lr: 2 });
  assert.deepEqual(sanitiseParams(fixture, { lr: -1 }), { lr: 0.01 });
  assert.deepEqual(sanitiseParams(fixture, { gone: 1, kind: "elastic", playing: "yes", lr: Number.POSITIVE_INFINITY }), {});
  assert.deepEqual(sanitiseParams(fixture, {}), {});
});
