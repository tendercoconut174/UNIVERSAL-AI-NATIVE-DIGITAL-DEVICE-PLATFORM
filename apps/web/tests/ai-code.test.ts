import assert from "node:assert/strict";
import { test } from "node:test";
import { ai } from "../src/domains/ai/index.ts";
import { CODE } from "../src/domains/ai/labs/code/index.ts";
import { plain } from "../src/labs/kit/program.ts";

test("benches that offer their code have it, and the other way round", () => {
  assert.deepEqual(Object.keys(CODE).sort(), [...ai.withCode!].sort());
  const parts = CODE["dot-product"]({ ax: 3, ay: 1, bx: 1, by: 3 });
  assert.match(plain(parts), /const a = \[3, 1\];/);
  assert.deepEqual(parts.filter((x) => x.live).map((x) => x.t), ["3", "1", "1", "3"]);
});
