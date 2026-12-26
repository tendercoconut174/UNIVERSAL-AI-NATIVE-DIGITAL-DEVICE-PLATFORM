import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCsv, parts, prepare, TABLES } from "../src/domains/ai/lib/data.ts";
import { asJob, asJson, asOnnx, asPython } from "../src/domains/ai/lib/export.ts";
import { apply, bytes, makeModel, predictAll, report, shrink, trainMore, type Kind, type Setup } from "../src/domains/ai/lib/models.ts";
import { mean } from "../src/domains/ai/lib/ml.ts";

const setup = (kind: Kind): Setup => ({ kind, layers: 2, units: 16, act: "tanh", rate: 0.01, decay: 0, dropout: 0, even: false, batch: 16, trees: 20, depth: 6, k: 5, seed: 1 });
const score = (table: string, kind: Kind, rounds: number) => {
  const t = TABLES[table];
  const d = prepare(t.make(300, 1), t.target, [], 1);
  const p = parts(d);
  const m = makeModel(d, setup(kind), p.train);
  for (let i = 0; i < rounds; i++) trainMore(m, d, p.train, p.check);
  return { d, m, right: report(predictAll(m, p.test.map((i) => d.X[i])), p.test.map((i) => d.Y[i]), d.task).score };
};

test("CSV files with quotes, semicolons, a byte order mark and gaps are read", () => {
  const body = Array.from({ length: 10 }, (_, i) => `${i};"a ""b""; c";${i % 2 ? "" : "x"}`).join("\r\n");
  const s = parseCsv(`\uFEFFn;note;gap\r\n${body}\r\n`);
  assert.deepEqual(s.columns, ["n", "note", "gap"]);
  assert.equal(s.rows.length, 10);
  assert.deepEqual(s.rows[1], ["1", 'a "b"; c', ""]);
  assert.throws(() => parseCsv("a,b\n1,2"), /at least 10 rows/);
});

test("the split has no row twice, and scaling uses the training rows only", () => {
  const sheet = TABLES.flats.make(200, 3);
  const d = prepare(sheet, "price", [], 4);
  const all = [...d.rows.train, ...d.rows.check, ...d.rows.test];
  assert.equal(new Set(all).size, 200);
  const size = d.recipe[0];
  assert.ok(size.kind === "number");
  assert.ok(Math.abs(size.mid - mean(d.rows.train.map((i) => Number(sheet.rows[i][0])))) < 1e-9);
  assert.ok(!d.names.includes("price"));
});

test("a network and a forest beat guessing, and a curved table needs more than a line", () => {
  assert.ok(score("flats", "network", 80).right > 0.85);
  assert.ok(score("flats", "guess", 0).right < 0.05);
  const [line, net, forest] = [score("spiral", "linear", 100).right, score("spiral", "network", 200).right, score("spiral", "forest", 20).right];
  assert.ok(net > line + 0.15 && forest > line + 0.15, `${line} ${net} ${forest}`);
});

test("rounding to 8 bits hardly changes a network, 2 bits does, and the files hold it", () => {
  const { d, m } = score("flats", "network", 60);
  const mlp = m.mlp!;
  const off = (bits: number) => mean(d.X.map((x) => Math.abs(apply(shrink(mlp, bits), x)[0] - apply(mlp, x)[0])));
  assert.ok(off(8) < 0.05 && off(2) > 5 * off(8));
  assert.ok(bytes(mlp, 8) < bytes(mlp, 32) / 2);
  const saved = { recipe: d.recipe, task: d.task, mlp };
  assert.equal(JSON.parse(asJson(saved)).layers.length, 3);
  assert.match(asPython(saved), /import numpy as np/);
  assert.match(asJob(saved, m.setup, 50), /import torch/);
  assert.ok(asOnnx(saved).length > 4 * mlp.W.reduce((s, w) => s + w.v.length, 0));
});
