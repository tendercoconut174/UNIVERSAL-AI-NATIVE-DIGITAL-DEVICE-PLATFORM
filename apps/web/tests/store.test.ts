import assert from "node:assert/strict";
import { test } from "node:test";
import { storageBroken, stored, type Keeping } from "../src/lib/store.ts";

/* Progress lives in local storage. When the browser refuses to keep it, the
   learner must be told, and what they did this visit must not quietly revert
   to the older saved state. */

const memory = (): Keeping & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); } };
};

test("a value that is written is read back, and storage is not broken", () => {
  const keeping = memory();
  const done = stored<string[]>("test:done", [], keeping);
  done.set(["vectors"]);
  assert.deepEqual(done.get(), ["vectors"]);
  assert.equal(storageBroken(), false);
});

test("a refused write is reported, the new value is kept in memory, and recovery clears the warning", () => {
  const keeping = memory();
  keeping.data.set("test:seen", JSON.stringify(["old"]));
  const seen = stored<string[]>("test:seen", [], keeping);
  assert.deepEqual(seen.get(), ["old"]);
  const refuse = keeping.setItem;
  keeping.setItem = () => { throw new Error("QuotaExceededError"); };
  seen.set(["old", "new"]);
  assert.equal(storageBroken(), true, "the failure must be visible, not swallowed");
  assert.deepEqual(seen.get(), ["old", "new"], "the unsaved value must not revert to the older saved one");
  keeping.setItem = refuse;
  seen.set(["old", "new", "more"]);
  assert.equal(storageBroken(), false, "once writes work again the warning clears");
  assert.deepEqual(JSON.parse(keeping.data.get("test:seen")!), ["old", "new", "more"]);
});

test("damaged or blocked storage is reported instead of silently starting again", () => {
  const damaged = memory();
  damaged.data.set("test:checks", "{not json");
  const checks = stored<Record<string, number>>("test:checks", {}, damaged);
  assert.deepEqual(checks.get(), {});
  assert.equal(storageBroken(), true);
  checks.set({ vectors: 2 }); // writing over the damage recovers
  assert.equal(storageBroken(), false);
  assert.deepEqual(checks.get(), { vectors: 2 });

  const blocked: Keeping = {
    getItem: () => { throw new Error("SecurityError"); },
    setItem: () => { throw new Error("SecurityError"); },
  };
  const goal = stored<string>("test:goal", "", blocked);
  goal.set("agents");
  assert.equal(storageBroken(), true);
  assert.equal(goal.get(), "agents", "what was chosen this visit is still there");
  const fine = stored<string>("test:other", "", memory());
  fine.set("agents");
  assert.equal(storageBroken(), true, "another key working does not hide this one");
});
