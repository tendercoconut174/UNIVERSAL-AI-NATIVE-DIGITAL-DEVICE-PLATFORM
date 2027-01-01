import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ownLessons, worlds } from "../src/domains/index.ts";
import { describeScene, diagramToScene, sceneDataRows, sceneHighlights, validateScene, type SceneSpec } from "../src/lib/scene.ts";
import { deriveBeats } from "../src/lib/tutor.ts";

const lessons = worlds().flatMap((w) => ownLessons(w).map((e) => e.lesson));
const diagrams = lessons.flatMap((l) => l.picture.map((p) => ({ slug: l.slug, d: p.d })));

test("every lesson picture becomes a valid, serialisable scene", () => {
  const kinds = new Map<string, number>();
  for (const { slug, d } of diagrams) {
    const scene = diagramToScene(d);
    kinds.set(scene.kind, (kinds.get(scene.kind) ?? 0) + 1);
    assert.deepEqual(validateScene(scene), [], `${slug} ${d.kind}`);
    assert.deepEqual(JSON.parse(JSON.stringify(scene)), scene, `${slug} scene must survive JSON`);
    assert.ok(describeScene(scene).length > 20, `${slug} description too thin`);
  }
  // Measured inventory: 373 diagrams; curve+net are the SVG families the
  // scene renderer draws, the rest keep accessible HTML rendering.
  assert.equal(diagrams.length, 373);
  assert.deepEqual(Object.fromEntries(kinds), { flow: 215, tokens: 40, cells: 23, bars: 61, chart: 30, net: 4 });
});

test("generated text alternatives carry the data, not just a label", () => {
  const chart = diagramToScene({
    kind: "curve", x: [0, 2], y: [0, 4], xName: "input", yName: "output",
    lines: [{ f: (x) => x * x, name: "square" }], dots: [{ x: 1, y: 1, name: "one" }],
  });
  const text = describeScene(chart);
  assert.match(text, /Chart of square/);
  assert.match(text, /output against input/);
  assert.match(text, /rises to \(2, 4\)/);
  assert.match(text, /one at \(1, 1\)/);
  assert.deepEqual(sceneDataRows(chart)?.rows, [["one", "1", "1"]]);
  assert.deepEqual(sceneHighlights(chart), [{ id: "point-0", label: "one" }]);

  const bars = diagramToScene({ kind: "bars", items: [{ t: "small", v: 1 }, { t: "big", v: 9 }] });
  assert.match(describeScene(bars), /small: 1, big: 9\. Largest is big/);
  assert.deepEqual(sceneDataRows(bars)?.rows, [["small", "1"], ["big", "9"]]);

  const net = diagramToScene({ kind: "net", layers: [{ n: 3, name: "in" }, { n: 1, name: "out" }] });
  assert.match(describeScene(net), /in, 3 units; out, 1 units/);
  assert.deepEqual(sceneHighlights(net).map((h) => h.id), ["layer-0", "layer-1"]);
});

test("validation catches broken scenes", () => {
  const bad: SceneSpec[] = [
    { kind: "chart", title: "x", x: { range: [1, 1] }, y: { range: [0, 1] }, series: [], points: [] },
    { kind: "bars", title: "x", bars: [{ name: "a", value: NaN }] },
    { kind: "cells", title: "x", grids: [{ values: [[1], [1, 2]] }], joins: [] },
    { kind: "flow", title: "x", nodes: [{ id: "a", label: "A" }], edges: [{ from: "a", to: "gone" }] },
    { kind: "net", title: "x", layers: [{ name: "only", units: 2 }] },
  ];
  for (const s of bad) assert.ok(validateScene(s).length > 0, s.kind);
});

test("the tutor explain beat carries the picture as data", () => {
  let withScene = 0;
  for (const l of lessons) {
    const [explain] = deriveBeats({ lesson: l });
    if (l.picture.length) {
      assert.ok(explain.scene?.description.length, l.slug);
      withScene++;
    }
  }
  assert.equal(withScene, lessons.length);
});

test("renderer and bench kit carry the accessibility contract", () => {
  const scene = readFileSync(new URL("../src/components/scene.tsx", import.meta.url), "utf8");
  assert.match(scene, /role="img" aria-labelledby/);
  assert.match(scene, /aria-describedby/);
  assert.match(scene, /sr-only/);
  assert.match(scene, /tabIndex=\{0\}/);
  const plot = readFileSync(new URL("../src/labs/kit/plot.tsx", import.meta.url), "utf8");
  assert.match(plot, /aria-valuemin/);
  assert.match(plot, /Press Enter to change/);
});
