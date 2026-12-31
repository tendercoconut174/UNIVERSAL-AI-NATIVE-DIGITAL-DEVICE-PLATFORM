import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DOMAINS } from "../src/domains/index.ts";

/* A bench is registered by name in labs/index.tsx and loaded from another file.
   If the name is renamed in one place and not the other, the learner would meet
   the fallback instead of the model, so every registration is checked here. */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

for (const d of DOMAINS) {
  test(`${d.id}: every registered bench is really exported by the file it is loaded from`, () => {
    const index = read(`src/domains/${d.id}/labs/index.tsx`);
    const loaders = new Map([...index.matchAll(/const (\w+) = \(\) => import\("\.\/([\w-]+)"\)/g)].map((m) => [m[1], m[2]]));
    const benches = [...index.matchAll(/from\((\w+), "(\w+)"\)/g)];
    assert.ok(benches.length > 0, `${d.id}: no benches found in labs/index.tsx`);
    const files = new Map<string, string>();
    for (const [, loader, name] of benches) {
      const file = loaders.get(loader);
      assert.ok(file, `${d.id}: ${name} is loaded by ${loader}, which loads no file`);
      if (!files.has(file)) files.set(file, read(`src/domains/${d.id}/labs/${file}.tsx`));
      const text = files.get(file)!;
      assert.match(text, new RegExp(`export (?:function|const|class) ${name}\\b|export \\{[^}]*\\b${name}\\b`),
        `${d.id}: ${name} is registered from ${file}.tsx but that file does not export it`);
    }
  });
}
