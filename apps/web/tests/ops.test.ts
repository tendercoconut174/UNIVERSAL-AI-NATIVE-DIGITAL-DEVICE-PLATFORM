import assert from "node:assert/strict";
import { test } from "node:test";
import { askBoth, bill, canaries, CAUSES, causesLeft, drift, gate, guard, INCIDENTS, look, morning, nights, ORIGINAL, psi, repeats, rootsOf, SCREENS, serveFeature, shiftOf, storm, triage, watch, type Cause, type Screen } from "../src/domains/ai/lib/ops.ts";

test("checks catch each fault, and holding the file back keeps the forecast good", () => {
  for (const f of ["missing", "units", "double", "stale", "subtle"] as const) { const m = morning(f, 3, true); assert.ok(m.failed && m.held && m.off < 1.5, f); }
  assert.equal(morning("none", 3, true).failed, 0);
  assert.ok(morning("units", 3, false).off > 8);
  assert.equal(morning("subtle", 5, true).failed, 0);
  assert.ok(morning("none", 1.5, true).falseAlarms > 3 * morning("none", 3, true).falseAlarms + 5);
});

test("nights finish as often as the formula says, and only appending doubles rows", () => {
  for (const [fail, retries] of [[0.2, 0], [0.2, 1], [0.3, 3]]) assert.ok(Math.abs(nights({ fail, retries, replace: true }).done - (1 - fail ** (retries + 1)) ** 5) < 0.06);
  assert.equal(nights({ fail: 0.3, retries: 3, replace: true }).twice, 0);
  assert.ok(nights({ fail: 0.2, retries: 3, replace: false }).twice > 500);
});

test("a feature that knows the future shines in the notebook only", () => {
  const [leak, honest] = [serveFeature("today", "same"), serveFeature("then", "same")];
  assert.ok(leak.offline - leak.live > 0.07 && Math.abs(honest.offline - honest.live) < 0.02 && honest.live > leak.live);
  assert.ok(serveFeature("then", "percent").live < honest.always);
});

test("only with all four notes does everybody get the same model", () => {
  const all = { data: true, code: true, settings: true, seed: true };
  assert.deepEqual([...new Set(repeats(all).map((x) => x.mark))], [ORIGINAL.mark]);
  for (const k of Object.keys(all)) assert.ok(new Set(repeats({ ...all, [k]: false }).map((x) => x.mark)).size > 1, k);
});

test("a sharper gate lets fewer bad models out, and only the test by group sees the night", () => {
  const out = (n: number, slice: boolean) => gate({ n, bar: 0, slice }).filter((c) => c.out);
  assert.ok(out(5000, false).filter((c) => c.gain < 0).length < out(200, false).filter((c) => c.gain < 0).length / 2);
  assert.ok(out(5000, false).some((c) => c.night < -10) && !out(5000, true).some((c) => c.night < -10));
});

test("a larger share notices sooner and hurts more", () => {
  const [few, many] = [canaries({ share: 0.05, fails: 0.1, strict: 4 }), canaries({ share: 0.5, fails: 0.1, strict: 4 })];
  assert.ok(many.minutes < few.minutes && many.hurt > 3 * few.hurt);
  assert.ok(canaries({ share: 0.05, fails: 0.02, strict: 4 }).caught < 5);
});

test("a moved rule is invisible in the inputs", () => {
  assert.equal(psi([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), 0);
  const rule = drift({ move: "rule", speed: 1, policy: "never", delay: 1 });
  assert.ok(Math.max(...rule.moved) < 0.2 && rule.after > 3 * rule.error[0]);
  assert.ok(Math.max(...drift({ move: "inputs", speed: 1, policy: "never", delay: 1 }).moved) > 1);
  assert.ok(drift({ move: "rule", speed: 1, policy: "error", delay: 1 }).after < 2.2);
});

test("the total hides the broken topic, and a bad judge finds differences where there are none", () => {
  const r = askBoth({ prompt: "brief", n: 200, judge: 0 });
  assert.ok(r.before - r.after < 0.05 && r.by[3].before - r.by[3].after > 0.3 && r.luck > 0.2);
  assert.deepEqual([askBoth({ prompt: "old", n: 200, judge: 0 }).won, askBoth({ prompt: "old", n: 200, judge: 0 }).lost], [0, 0]);
  assert.ok(askBoth({ prompt: "old", n: 200, judge: 0.15 }).won > 20);
});

test("the bill grows faster than the steps, and reuse changes no answer", () => {
  const base = { docs: 8, steps: 4, answer: 300, cache: false, small: 0 };
  assert.ok(bill({ ...base, steps: 12 }).each > 3 * bill(base).each);
  const stored = bill({ ...base, cache: true });
  assert.ok(stored.each < bill(base).each / 2 && stored.good === bill(base).good);
});

test("nets let some through, and only the rights limit the damage", () => {
  const p = { strict: 0.4, second: true };
  assert.ok(guard({ ...p, rights: "all" }).through > 0 && guard({ ...p, rights: "all" }).leaked > 10000);
  assert.equal(guard({ ...p, rights: "own" }).leaked, guard({ ...p, rights: "all" }).through);
});

test("only a detector that knows the hour finds all incidents in peace", () => {
  const w = watch({ method: "same-hour", k: 3, row: 1 });
  assert.deepEqual([w.found, w.false], [INCIDENTS.length, 0]);
  assert.equal(watch({ method: "fixed", k: 3, row: 1 }).found, 0);
  assert.ok(watch({ method: "recent", k: 2, row: 1 }).false > 10);
});

test("the map names every single cause, and two at once", () => {
  for (const s of ["orders", "chat", "prices", "payments", "search", "features", "model", "database", "bank"]) assert.deepEqual(triage(storm(s, "none"), "map").suspects, [s]);
  assert.deepEqual(triage(storm("database", "bank"), "map").suspects.sort(), ["bank", "database"]);
  // The same service chosen twice is one cause, not two.
  assert.deepEqual(rootsOf("model", "model"), ["model"]);
  assert.deepEqual(rootsOf("none", "none"), []);
  assert.deepEqual(storm("model", "model"), storm("model", "none"));
});

test("in the operations room every cause can be proven, and all of them occur", () => {
  const all = Object.keys(CAUSES) as Cause[];
  for (const c of all) assert.deepEqual(causesLeft(c, Object.keys(SCREENS) as Screen[]), [c]);
  for (const c of all) for (const s of Object.keys(SCREENS) as Screen[]) assert.ok(look(c, s));
  assert.equal(new Set(Array.from({ length: 30 }, (_, i) => shiftOf(i + 1))).size, all.length);
});
