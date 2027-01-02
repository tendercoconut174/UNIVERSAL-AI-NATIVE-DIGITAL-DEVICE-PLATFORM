import assert from "node:assert/strict";
import { test } from "node:test";
import { ATTACKS, governance, incident, moderation, privacyAnswer, redTeam, watermark, type Attack } from "../src/domains/ai/lib/safety.ts";

test("the privacy budget adds up, and the noise scale is 1/epsilon", () => {
  for (const [epsilon, queries] of [[0.1, 20], [1, 5], [4, 1], [0.5, 7]]) {
    const r = privacyAnswer({ epsilon, queries, small: false });
    assert.equal(r.budget, epsilon * queries);
    assert.equal(r.scale, 1 / epsilon);
    assert.equal(r.answers.length, queries);
  }
  // The same seeded draw, scaled: halving epsilon doubles the error of the first answer.
  const strong = privacyAnswer({ epsilon: 0.5, queries: 5, small: false });
  const weak = privacyAnswer({ epsilon: 1, queries: 5, small: false });
  assert.ok(Math.abs(strong.error - 2 * weak.error) < 1e-9);
  assert.ok(Math.abs(privacyAnswer({ epsilon: 4, queries: 5, small: false }).error) < Math.abs(weak.error));
});

test("one person is a far larger share of a small group", () => {
  const large = privacyAnswer({ epsilon: 1, queries: 5, small: false });
  const small = privacyAnswer({ epsilon: 1, queries: 5, small: true });
  assert.deepEqual([large.group, small.group], [2000, 20]);
  assert.equal(small.onePerson, 0.05);
  assert.equal(large.onePerson, 0.0005);
  assert.ok(small.onePerson > 50 * large.onePerson);
});

test("defences multiply rather than add, for every attack class", () => {
  for (const attack of Object.keys(ATTACKS) as Attack[]) {
    const base = { attack, filter: false, rights: false, output: false, approval: false };
    assert.equal(redTeam(base).stopped, 0, attack);
    assert.equal(redTeam(base).honestBlocked, 0, attack);
    const all = redTeam({ ...base, filter: true, rights: true, output: true, approval: true });
    const product = all.remaining.reduce((left, layer) => left * (1 - layer.stops), 100);
    assert.ok(Math.abs(all.through - product) < 1e-9, attack);
    assert.ok(all.stopped > 50 && all.through > 0, attack);
    // Every layer helps on its own, all together beat any one alone, and honest
    // requests pay a little for each.
    for (const key of ["filter", "output", "approval"] as const) {
      const r = redTeam({ ...base, [key]: true });
      assert.ok(r.stopped > 0 && all.stopped > r.stopped, attack);
      assert.ok(r.honestBlocked > 0 && r.honestBlocked < 0.1, attack);
    }
    assert.ok(all.honestBlocked > redTeam({ ...base, filter: true }).honestBlocked, attack);
    assert.ok(all.honestBlocked < 0.15, attack);
  }
  // Two half-effective layers leave a quarter of trick attacks, not none.
  const two = redTeam({ attack: "trick", filter: true, rights: false, output: true, approval: false });
  assert.equal(two.through, 20);
});

test("least-privilege rights mainly cut the harm, not the count", () => {
  const base = { attack: "leak" as Attack, filter: false, rights: false, output: false, approval: false };
  assert.equal(redTeam(base).worst, "all records");
  const rights = redTeam({ ...base, rights: true });
  assert.equal(rights.worst, "one record");
  assert.ok(rights.stopped <= 10);
  assert.equal(rights.honestBlocked, 0);
});

test("the watermark score grows with length, and paraphrasing weakens it", () => {
  const at = (words: number, extra = {}) => watermark({ words, marked: true, paraphrase: false, signed: false, ...extra });
  assert.ok(at(400).z > at(100).z && at(100).z > at(20).z);
  assert.deepEqual([at(20).verdict, at(100).verdict, at(400).verdict], ["none", "weak", "clear"]);
  assert.equal(at(100).green, 65);
  assert.ok(at(400, { paraphrase: true }).z < at(400).z / 4);
  assert.equal(at(400, { paraphrase: true }).verdict, "none");
  // Unmarked text sits at chance, and signing proves origin, not the watermark.
  const plain = watermark({ words: 400, marked: false, paraphrase: false, signed: false });
  assert.deepEqual([plain.green, plain.z, plain.verdict, plain.origin], [200, 0, "none", "none"]);
  assert.equal(watermark({ words: 100, marked: false, paraphrase: false, signed: true }).origin, "signed record");
  assert.equal(at(100).tiles.filter(Boolean).length, 65);
});

test("the moderation threshold trades precision against recall", () => {
  const at = (threshold: number) => moderation({ threshold, appeals: false, groups: false });
  assert.ok(at(0.1).caught > at(0.5).caught && at(0.5).caught > at(0.9).caught);
  assert.ok(at(0.1).silenced > at(0.5).silenced && at(0.5).silenced > at(0.9).silenced);
  assert.ok(at(0.9).precision > at(0.5).precision && at(0.5).precision > at(0.1).precision);
  assert.ok(at(0.1).recall > at(0.9).recall);
  const mid = at(0.5);
  assert.ok(mid.caught >= 85 && mid.silenced > 50 && mid.precision < 0.6);
  assert.equal(mid.bins.reduce((sum, b) => sum + b.harmful, 0), 100);
  assert.equal(mid.bins.reduce((sum, b) => sum + b.honest, 0), 900);
});

test("one threshold silences far more of the group whose wording scores higher", () => {
  const r = moderation({ threshold: 0.5, appeals: false, groups: true });
  const [a, b] = r.groups;
  assert.ok(b.rate > 3 * a.rate, `${a.rate} vs ${b.rate}`);
  // Showing the groups changes only the view, never the comments or the totals.
  const hidden = moderation({ threshold: 0.5, appeals: false, groups: false });
  assert.deepEqual([r.caught, r.silenced, r.precision], [hidden.caught, hidden.silenced, hidden.precision]);
});

test("appeals restore half the wrongly silenced and queue the rest for people", () => {
  const before = moderation({ threshold: 0.5, appeals: false, groups: false });
  const after = moderation({ threshold: 0.5, appeals: true, groups: false });
  assert.equal(before.queue, 0);
  assert.equal(after.queue, before.silenced);
  assert.ok(Math.abs(after.silenced - before.silenced / 2) <= 1);
  assert.equal(after.restored, before.silenced - after.silenced);
  assert.equal(after.caught, before.caught);
  assert.ok(after.precision > before.precision);
});

test("risk tier and duties grow with what is at stake, and never shrink", () => {
  const base = { jobs: false, children: false, biometric: false, documented: false };
  assert.deepEqual([governance(base).tier, governance(base).dutyCount], ["Low", 3]);
  assert.equal(governance({ ...base, jobs: true }).tier, "Medium");
  assert.equal(governance({ ...base, children: true }).tier, "Medium");
  assert.equal(governance({ ...base, biometric: true }).tier, "Medium");
  assert.equal(governance({ ...base, jobs: true, children: true }).tier, "High");
  assert.equal(governance({ ...base, jobs: true, biometric: true }).tier, "High");
  // Adding any risk factor never lowers the score, the duties, or the open duties.
  for (const documented of [false, true]) {
    for (const key of ["jobs", "children", "biometric"] as const) {
      const without = governance({ ...base, documented });
      const withOne = governance({ ...base, documented, [key]: true });
      const withAll = governance({ jobs: true, children: true, biometric: true, documented });
      assert.ok(withOne.score > without.score && withOne.dutyCount >= without.dutyCount && withOne.open >= without.open, key);
      assert.ok(withAll.dutyCount >= withOne.dutyCount && withAll.open >= withOne.open, key);
    }
  }
});

test("documenting closes the evidence duties, never the people duties", () => {
  const high = { jobs: true, children: true, biometric: true, documented: false };
  const documented = governance({ ...high, documented: true });
  assert.equal(governance(high).open, governance(high).dutyCount);
  assert.ok(documented.open < documented.dutyCount && documented.open > 0);
  const accountable = documented.duties.find((d) => d.name.includes("accountable"));
  assert.equal(accountable?.done, false);
  assert.ok(documented.duties.some((d) => d.done));
});

test("responding earlier, and more firmly, leaves fewer people affected", () => {
  const at = (response: "wait" | "throttle" | "rollback" | "shutdown", delay: number, review = false) =>
    incident({ response, delay, review });
  assert.equal(at("wait", 6).affected, 24000);
  assert.ok(at("rollback", 2).affected < at("rollback", 6).affected);
  assert.ok(at("rollback", 6).affected < at("rollback", 12).affected);
  assert.ok(at("throttle", 6).affected > at("rollback", 6).affected);
  assert.ok(at("throttle", 6).affected < at("wait", 6).affected);
  assert.equal(at("shutdown", 6).affected, at("rollback", 6).affected);
  assert.equal(at("rollback", 0).affected, 0);
  // The cumulative curve never goes down, and ends at the total.
  const curve = at("throttle", 6).hourly;
  assert.equal(curve.length, 25);
  assert.ok(curve.every((v, i) => i === 0 || v >= curve[i - 1]));
  assert.equal(curve[24], at("throttle", 6).affected);
});

test("shutdown costs most, waiting never recovers, and review cuts harm not reach", () => {
  const at = (response: "wait" | "throttle" | "rollback" | "shutdown", review = false) =>
    incident({ response, delay: 6, review });
  assert.ok(at("shutdown").cost > at("rollback").cost && at("rollback").cost > at("throttle").cost && at("throttle").cost > at("wait").cost);
  assert.equal(at("wait").timeToNormal, null);
  assert.ok(at("rollback").timeToNormal! < at("shutdown").timeToNormal!);
  const reviewed = at("wait", true);
  assert.equal(reviewed.affected, at("wait").affected);
  assert.ok(reviewed.harm < at("wait").harm);
});
