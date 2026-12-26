import assert from "node:assert/strict";
import { test } from "node:test";
import { bestSize, buildIndex, indexScore, photoScore, scaled, shapley, tokensFor, trainPhotos, twoGroups, whichRule } from "../src/domains/ai/lib/applied.ts";
import { eigen2, interval, pValue } from "../src/domains/ai/lib/classical.ts";
import { outOfMemory, share, weight } from "../src/domains/linux/lib/processes.ts";
import { read, resolve, used, world } from "../src/domains/linux/lib/tree.ts";
import { afterTheft, now, speed, twin, walk } from "../src/domains/networking/lib/air.ts";
import { arrives, both, fromMac, half, hears, kind6, parse6, shorten, storm, table, trips, way } from "../src/domains/networking/lib/modern.ts";

const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);

test("eigenvalues, intervals and p-values agree with the textbook", () => {
  const e = eigen2([2, 1, 1, 2]);
  assert.deepEqual(e.map((x) => +x.value.toFixed(6)).sort(), [1, 3]);
  // 14 heads or more, or 6 or fewer, out of 20 fair tosses.
  near(pValue(20, 14), 0.1153, 1e-3);
  const [lo, hi] = interval(20, 14);
  assert.ok(lo < 0.7 && hi > 0.7);
});

test("the best size of a model is where the loss is lowest, at about twenty tokens per weight", () => {
  for (const b of [1e21, 1e23, 1e25]) {
    const n = bestSize(b), d = tokensFor(b, n);
    assert.ok(d / n > 15 && d / n < 26);
    for (const f of [0.7, 1.4]) assert.ok(scaled(n * f, tokensFor(b, n * f)) > scaled(n, d));
  }
});

test("the shares of a prediction add up to the prediction", () => {
  const s = shapley([6, 8, 4, 4]);
  near(s.base + s.parts.reduce((x, y) => x + y, 0), s.out, 1e-9);
});

test("a second, different example settles the rule, and the same one again does not", () => {
  const ten = (e: [number, number][]) => whichRule(e, false, 5).answers.find((a) => a.value === "10")!.p;
  near(ten([[3, 6]]), ten([[3, 6], [3, 6], [3, 6]]), 0.02);
  assert.ok(ten([[3, 6], [2, 4]]) > 0.95);
});

test("more open drawers find more and compare more", () => {
  const ix = buildIndex(16);
  const [a, b, all] = [1, 4, 16].map((k) => indexScore(ix, k));
  assert.ok(a.recall < b.recall && a.work < b.work);
  near(all.recall, 1);
});

test("aimed changes fool the model, random ones of the same size do not", () => {
  const s = photoScore(trainPhotos(16, 0), 16, 0.06);
  assert.ok(s.calm > 0.95 && s.noisy > 0.95 && s.attacked < 0.5);
  assert.ok(photoScore(trainPhotos(16, 0.03), 16, 0.06).attacked > s.attacked);
});

test("each kind of fairness makes equal what it promises", () => {
  const share = twoGroups(0.5, 0.3, "share"), chance = twoGroups(0.5, 0.3, "chance"), cut = twoGroups(0.5, 0.3, "cut");
  near(share.a.taken, share.b.taken, 0.01);
  near(chance.a.found, chance.b.found, 0.01);
  assert.ok(cut.repaid > chance.repaid && chance.repaid > share.repaid);
});

test("IPv6 addresses are read and shortened as RFC 5952 says", () => {
  const s = (t: string) => { const g = parse6(t); return g && shorten(g); };
  assert.equal(s("2001:0db8:0000:0000:0001:0000:0000:0001"), "2001:db8::1:0:0:1");
  assert.equal(s("2001:db8:0:1:1:1:1:1"), "2001:db8:0:1:1:1:1:1");
  assert.deepEqual(["::1", "::", "FE80::1"].map(s), ["::1", "::", "fe80::1"]);
  assert.deepEqual(["1::2::3", "1:2:3", "12345::", "g::", "1:2:3:4:5:6:7::8"].map(parse6), [null, null, null, null, null]);
  assert.deepEqual(["fe80::1", "fd00::1", "ff02::1", "2a00::1"].map((t) => kind6(parse6(t)!)), ["only on this cable", "private", "a group of devices", "public"]);
  assert.equal(shorten([0xfe80, 0, 0, 0, ...fromMac([0xa4, 0x83, 0xe7, 0x2b, 0x10, 0x5c])]), "fe80::a683:e7ff:fe2b:105c");
});

test("a VLAN ends where the trunk does not carry it, and only a router leads out of it", () => {
  const n = { vlan: [10, 20, 30, 10, 20, 10], trunk: [10], router: false };
  assert.deepEqual(hears(n, 0), [3, 5]);
  assert.deepEqual([way(n, 1, 4), way(n, 0, 1), way({ ...n, router: true }, 0, 1), way({ ...n, router: true }, 0, 4)], ["none", "none", "router", "none"]);
  assert.deepEqual([storm(1, false, 20), storm(2, true, 20), storm(2, false, 20)], [1, 1, 20]);
});

test("the router lets in answers, and strangers only if it is careless", () => {
  const t = table(2, 0, 5);
  assert.deepEqual(t.map((e) => e.outside), [50000, 50001]);
  assert.ok(arrives(t, "server", true, false).to && !arrives(t, "stranger", true, false).to && arrives(t, "stranger", false, false).to);
  assert.equal(arrives(table(2, 6, 5), "server", true, false).to, null);
});

test("both sides of a TLS handshake get the same key, and each version costs what it should", () => {
  for (const [a, b] of [[321, 1044], [2, 1288], [77, 78]]) assert.equal(both(half(b), a), both(half(a), b));
  const sum = (v: "1.2" | "1.3" | "quic", again: boolean) => Object.values(trips(v, again)).reduce((x, y) => x + y, 0);
  assert.deepEqual([sum("1.2", false), sum("1.3", false), sum("1.3", true), sum("quic", false), sum("quic", true)], [4, 3, 2, 2, 1]);
});

test("link speeds match the tables of the standards", () => {
  const s = (g: "4" | "5" | "6" | "7", mhz: number, streams: number) => Math.round(speed(g, { mhz, streams, snr: 60 }).rate);
  assert.deepEqual([s("4", 20, 1), s("5", 80, 1), s("5", 20, 1), s("6", 80, 2), s("7", 320, 1)], [72, 433, 87, 1201, 2882]);
  assert.equal(speed("7", { mhz: 320, streams: 2, snr: 1 }).rate, 0);
});

test("a sticky phone never changes, and a margin keeps it from jumping", () => {
  const w = (search: number, margin: number) => walk({ apart: 60, power: 17, seed: 3, search, margin });
  assert.equal(w(-90, 8).changes.length, 0);
  assert.equal(w(-70, 8).changes.length, 1);
  assert.ok(w(-50, 0).changes.length > 1);
  assert.equal(now(w(-70, 8)).length, w(-70, 8).at.length);
});

test("logins of one's own cost one change after a theft, and the certificate check stops a false access point", () => {
  assert.deepEqual([afterTheft("psk", 60), afterTheft("peap", 60)], [60, 1]);
  assert.deepEqual([twin("peap", false), twin("peap", true), twin("tls", false), twin("psk", true)], ["password", "safe", "joins", "guess"]);
});

test("links behave as on a real file system", () => {
  assert.deepEqual((["copy", "hard", "soft"] as const).map((l) => read(world(l, "edit", false), "latest.txt")), ["draft 1", "draft 2", "draft 2"]);
  assert.deepEqual((["copy", "hard", "soft"] as const).map((l) => read(world(l, "delete", false), "latest.txt")), ["draft 1", "draft 1", null]);
  assert.deepEqual([used(world("soft", "delete", false)), used(world("soft", "delete", true)), used(world("hard", "nothing", false))], [0, 40, 40]);
  assert.deepEqual([resolve("/a/b", "../c"), resolve("/a", "/x/./y"), resolve("/a", "../../.."), resolve("/a", "~/n")], ["/a/c", "/x/y", "/", "/home/asha/n"]);
});

test("cores are shared by weight, nothing is wasted, and memory kills the largest", () => {
  const web = { name: "web", wants: 0.8, weight: 1, gb: 1 }, job = (nice: number) => ({ name: "job", wants: 1, weight: weight(nice), gb: 2 });
  const got = share(2, [web, ...Array.from({ length: 4 }, () => job(0))]);
  got.forEach((g) => near(g, 0.4));
  near(share(2, [web, job(10), job(10), job(10)])[0], 0.8);
  near(share(4, [web, job(0)]).reduce((a, b) => a + b, 0), 1.8);
  assert.deepEqual(outOfMemory([web, job(0), { ...job(0), name: "big", gb: 5 }], 6).killed, ["big"]);
});
