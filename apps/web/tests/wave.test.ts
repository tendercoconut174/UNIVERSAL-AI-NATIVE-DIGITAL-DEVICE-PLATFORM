import assert from "node:assert/strict";
import { test } from "node:test";
import { bandSpeed, budget, deliverAll, gainAt, mesh, rest, sendSymbols, slowOne, train, twoHidden, twoStreams, type Antenna } from "../src/domains/networking/lib/wave.ts";

/* The labs of "Wireless and IEEE 802.11", checked against what the lessons say about them. */

const near = (a: number, b: number, by = 0.5) => assert.ok(Math.abs(a - b) <= by, `${a} is not near ${b}`);

test("decibels: adding gives the same as multiplying", () => {
  const r = budget({ mw: 100, cable: 2, gain: 5, way: 73 });
  near(r.dbm, -50, 1e-9);
  near(10 * Math.log10(r.mw), r.dbm, 1e-9);
  near(budget({ mw: 200, cable: 0, gain: 0, way: 70 }).dbm - budget({ mw: 100, cable: 0, gain: 0, way: 70 }).dbm, 3, 0.02);
});

test("antennas: none adds energy, and more in front means less beside", () => {
  near(gainAt("ball", 30), 0, 1e-9);
  near(gainAt("rod", 0), 2, 0.5);
  near(gainAt("dish", 0), 21, 1);
  assert.ok(gainAt("tall", 0) > gainAt("rod", 0) && gainAt("tall", 45) < gainAt("rod", 45) - 10);
  // A rod looks the same from all sides, so its mean over the sphere can be taken from one side alone.
  for (const a of ["rod", "tall"] as Antenna[]) {
    let sum = 0, n = 0;
    for (let d = -89.5; d < 90; d++) { const w = Math.cos((d * Math.PI) / 180); sum += w * 10 ** (gainAt(a, d) / 10); n += w; }
    near(sum / n, 1, 0.01);
  }
});

test("bands: an empty one beats a fast one, until walls come", () => {
  const at = (metres: number, walls: number) => (["2.4", "5", "6"] as const).map((b) => bandSpeed(b, { metres, walls, networks: 12, mhz: 20, radar: true }));
  const [low, mid] = at(8, 1), far = at(16, 2);
  assert.ok(low.rate > mid.rate && low.left < mid.left);
  assert.ok(far[0].left > far[1].left && far[0].left > far[2].left);
  assert.equal(bandSpeed("2.4", { metres: 5, walls: 0, networks: 30, mhz: 80, radar: true }).channels, 0);
  assert.equal(bandSpeed("5", { metres: 5, walls: 0, networks: 30, mhz: 80, radar: false }).sharing, 15);
});

test("qam: more points need a cleaner signal", () => {
  assert.equal(sendSymbols(4, 25, 1500, 1).wrong, 0);
  assert.equal(sendSymbols(8, 40, 1500, 1).wrong, 0);
  near(sendSymbols(8, 25, 1500, 1).wrong, 0.09, 0.03);
  assert.ok(sendSymbols(10, 15, 1500, 1).wrong > 0.9);
});

test("mimo: two streams double the speed only if the ways differ", () => {
  const rate = (streams: number, angle: number, snr: number) => twoStreams({ streams, angle, snr }).rate;
  near(rate(2, 90, 40) / rate(1, 90, 40), 2, 1e-9);
  assert.ok(rate(2, 5, 40) < rate(1, 5, 40));
  assert.ok(rate(2, 90, 10) < rate(1, 90, 10));
  const r = twoStreams({ streams: 2, angle: 60, snr: 30 });
  near(r.found[0], 1, 1e-9); near(r.found[1], -1, 1e-9);
});

test("hidden stations: asking first saves long messages and harms short ones", () => {
  const used = (hidden: boolean, ask: boolean, frame: number) => twoHidden({ hidden, ask, frame, seed: 1 }).used;
  near(used(true, false, 120), 0.56, 0.005);
  near(used(false, false, 120), 0.88, 0.005);
  near(used(true, true, 120), 0.9, 0.005);
  assert.ok(used(true, true, 10) < used(true, false, 10));
});

test("airtime: the slow one pays, or all others do", () => {
  const go = (slow: number, fair: boolean) => slowOne({ fast: 4, quick: 600, slow, fair });
  near(go(600, false).quick, 93); near(go(6, false).quick, 51); near(go(6, false).slowShare, 0.56, 0.005);
  near(go(6, true).quick, 93); near(go(6, true).slow, 1, 0.2);
  near(go(72, false).slowShare, 0.62, 0.005);
});

test("aggregation: long trains, and a check for each packet", () => {
  const speed = (rate: number, packets: number, broken = 0, own = true) => train({ rate, packets, broken, own }).speed;
  near(speed(600, 1), 57); near(speed(2400, 1), 62); near(speed(600, 32), 463);
  near(speed(600, 32, 0.1, false), 16); near(speed(600, 32, 0.1, true), 416, 1);
});

test("ofdma: the waiting is paid once", () => {
  const time = (devices: number, bytes: number, together: boolean) => deliverAll({ devices, bytes, together }).time;
  near(time(4, 300, false), 790, 5); near(time(4, 300, true), 220, 5);
  near(time(16, 100, false) / time(16, 100, true), 13, 0.5);
  assert.ok(time(4, 12000, false) / time(4, 12000, true) < 1.5);
});

test("sleep: the rarer it listens, the longer the battery and the wait", () => {
  near(rest("awake", 1, 1).days, 1.4, 0.05);
  near(rest("beacon", 1, 1).days, 28, 0.5); near(rest("beacon", 1, 1).asleep, 0.95, 0.002);
  near(rest("beacon", 10, 1).days, 243, 1);
  near(rest("date", 1, 10).days / 365, 4.5, 0.1);
});

test("mesh: a radio of its own, and one box too many", () => {
  const speed = (boxes: number, back: "same" | "own" | "cable") => mesh({ boxes, metres: 24, back }).speed;
  assert.equal(speed(1, "same"), 0);
  near(speed(3, "same"), 65); near(speed(3, "own"), 195); near(speed(4, "same"), 54);
});
