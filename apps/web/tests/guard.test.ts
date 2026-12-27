import assert from "node:assert/strict";
import { test } from "node:test";
import { fallback, goodbyes, guessing, pick, readable, stream, twoMessages } from "../src/domains/networking/lib/guard.ts";

/* The labs of "Wi-Fi security", checked against what the lessons say about them. */

const DAY = 86400, YEAR = 31557600;
const near = (a: number, b: number, by: number) => assert.ok(Math.abs(a - b) <= by, `${a} is not near ${b}`);

test("guessing: length wins, and asking at the door is slow", () => {
  const time = (kind: "digits" | "lower" | "all" | "words", long: number, cards = 1, home = true) => guessing({ kind, long, cards, home }).seconds;
  near(time("digits", 8), 100, 1e-9);
  near(time("lower", 8) / DAY, 2.4, 0.1);
  near(time("all", 8, 10000) / DAY, 7, 0.1);
  near(time("words", 4) / YEAR, 116, 1);
  near(time("words", 5, 10000) / YEAR, 90, 1);
  near(time("words", 6, 10000) / YEAR, 700000, 1000);
  assert.equal(time("digits", 8, 1, false), time("digits", 8, 10000, false));
  near(time("digits", 8, 1, false) / DAY, 116, 0.5);
});

test("key streams: used twice, they cancel out", () => {
  const [one, two] = ["GET /index.html HTTP", "my PIN is 4071"];
  assert.equal(String.fromCharCode(...twoMessages(one, two, true).read), two);
  assert.equal(twoMessages(one, two, false).right, 1);
  assert.equal(twoMessages("GET /", two, true).right, 5);
  assert.deepEqual(stream(7, 40).slice(0, 10), stream(7, 10));
  assert.notDeepEqual(stream(7, 10), stream(8, 10));
});

test("mixed mode: a copy with WPA2 wins unless the phone has dropped it", () => {
  assert.deepEqual([fallback({ offer: "both", fresh: true, copy: false, lock: false }).uses, fallback({ offer: "both", fresh: true, copy: true, lock: false }).uses], ["WPA3", "WPA2"]);
  assert.equal(fallback({ offer: "both", fresh: true, copy: true, lock: true }).exposed, false);
  assert.equal(fallback({ offer: "both", fresh: false, copy: false, lock: true }).exposed, true);
  assert.deepEqual([fallback({ offer: "wpa3", fresh: false, copy: false, lock: false }).inside, fallback({ offer: "wpa3", fresh: true, copy: true, lock: false }).inside], [false, true]);
});

test("goodbyes: believed without protection, ignored with it", () => {
  const on = (shield: "off" | "can" | "must", every: number, able = true, noise = false) => goodbyes({ shield, every, able, noise }).on;
  assert.deepEqual([on("off", 10), on("off", 3), on("can", 3), on("must", 3)], [45, 3, 60, 60]);
  assert.equal(on("can", 10, false), 45);
  assert.equal(on("must", 10, false), 0);
  assert.equal(on("must", 10, true, true), 0);
  assert.equal(goodbyes({ shield: "can", every: 3, able: true, noise: false }).forged.length, 19);
});

test("the café: encryption hides from listeners, not from a false access point", () => {
  const n = (net: "open" | "owe" | "shared", twin = false, vpn = false) => readable({ net, twin, vpn }).filter(Boolean).length;
  assert.deepEqual([n("open"), n("shared"), n("owe"), n("owe", true), n("owe", true, true)], [3, 3, 1, 3, 1]);
});

test("evil twin: louder is not enough if there is something to check", () => {
  const join = (proof: "open" | "password" | "cert" | "blind", known: boolean, close = 3) => pick({ proof, known, near: close, far: 12 }).joins;
  assert.deepEqual([join("open", false), join("password", false), join("password", true), join("cert", true), join("blind", false)], ["false", "real", "false", "real", "false"]);
  assert.equal(join("open", false, 20), "real");
  const r = pick({ proof: "open", known: false, near: 3, far: 12 });
  near(r.fake - r.real, 18, 0.1);
});
