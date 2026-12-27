import { range, rng } from "../../../lib/num.ts";
import { link, STEPS, toDbm, toMw, type Band } from "./radio.ts";

/* Small models behind the newer lessons on Wi-Fi. Each is worked out from its settings, with nothing recorded. */

/* -------------------------------------------------------------- decibels */
/** One way from the sender to the receiver, once with factors and once with decibels. */
export function budget(s: { mw: number; cable: number; gain: number; way: number }): { dbm: number; mw: number; rows: { name: string; db: number; factor: number }[] } {
  const rows = [["Cable", -s.cable], ["Antenna", s.gain], ["Way and walls", -s.way]].map(([name, db]) => ({ name: name as string, db: db as number, factor: toMw(db as number) }));
  return { rows, dbm: toDbm(s.mw) + rows.reduce((a, r) => a + r.db, 0), mw: rows.reduce((a, r) => a * r.factor, s.mw) };
}

/* -------------------------------------------------------------- antennas */
export type Antenna = "ball" | "rod" | "tall" | "panel" | "dish";
/** How strongly an antenna sends. A rod sends in a ring around itself, a panel and a dish to the front. A little leaks out everywhere. */
const raw: Record<Antenna, (up: number, front: number) => number> = {
  ball: () => 1,
  rod: (up) => Math.max(0.005, Math.cos(up) ** 2),
  tall: (up) => Math.max(0.005, Math.cos(up) ** 14),
  panel: (_, front) => Math.max(0.01, front > 0 ? front ** 3 : 0),
  dish: (_, front) => Math.max(0.0005, front > 0 ? front ** 70 : 0),
};
/** The mean over the whole sphere. Dividing by it makes sure that no antenna adds energy. */
const mean = (a: Antenna): number => {
  let sum = 0, n = 0;
  for (let i = 0; i < 180; i++) for (let j = 0; j < 180; j++) { const up = ((i + 0.5) / 180 - 0.5) * Math.PI, side = ((j + 0.5) / 180) * 2 * Math.PI, w = Math.cos(up); sum += w * raw[a](up, Math.cos(up) * Math.cos(side)); n += w; }
  return sum / n;
};
const MEAN: Partial<Record<Antenna, number>> = {};
/** Gain in dBi towards an angle, seen from the side: 0 is straight ahead, 90 straight up, 180 behind. */
export function gainAt(a: Antenna, degrees: number): number {
  const t = (degrees * Math.PI) / 180, m = (MEAN[a] ??= mean(a));
  return toDbm(raw[a](Math.asin(Math.sin(t)), Math.cos(t)) / m);
}

/* ----------------------------------------------------------------- bands */
/** Channels that fit side by side, for each width. Numbers for the USA; other countries allow fewer in 6 GHz. */
export const ROOM: Record<Band, Record<number, number>> = { "2.4": { 20: 3, 40: 1, 80: 0, 160: 0 }, "5": { 20: 25, 40: 12, 80: 6, 160: 2 }, "6": { 20: 59, 40: 29, 80: 14, 160: 7 } };
/** The same in 5 GHz, if channels shared with radar are left out. */
export const CALM: Record<number, number> = { 20: 9, 40: 4, 80: 2, 160: 0 };
export function bandSpeed(band: Band, s: { metres: number; walls: number; networks: number; mhz: number; radar: boolean }): { channels: number; sharing: number; rate: number; left: number } {
  const channels = band === "5" && !s.radar ? CALM[s.mhz] : ROOM[band][s.mhz];
  if (!channels) return { channels: 0, sharing: 0, rate: 0, left: 0 };
  // The networks spread evenly. You share your channel with those that found no free one.
  const sharing = Math.max(1, s.networks / channels), rate = link({ band, metres: s.metres, walls: s.walls, power: 20, mhz: s.mhz }).rate;
  return { channels, sharing, rate, left: rate / sharing };
}

/* ------------------------------------------------------------------- qam */
export interface Symbols { side: number; points: { x: number; y: number; bad: boolean }[]; wrong: number; good: number }
/** Sends random symbols of `bits` bits through noise, and counts how many land nearest to a wrong point. */
export function sendSymbols(bits: number, snr: number, n: number, seed: number): Symbols {
  const r = rng(seed), side = 2 ** (bits / 2), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  // The mean power of the pattern is 1, however many points it has.
  const gap = Math.sqrt(6 / (side * side - 1)), at = (i: number) => (i - (side - 1) / 2) * gap, noise = Math.sqrt(10 ** (-snr / 10) / 2);
  const near = (v: number) => Math.min(side - 1, Math.max(0, Math.round(v / gap + (side - 1) / 2)));
  const points = range(n).map(() => { const i = Math.floor(r() * side), j = Math.floor(r() * side), x = at(i) + noise * gauss(), y = at(j) + noise * gauss(); return { x, y, bad: near(x) !== i || near(y) !== j }; });
  const wrong = points.filter((p) => p.bad).length / n;
  return { side, points, wrong, good: bits * (1 - wrong) };
}

/* ------------------------------------------------------------------ mimo */
/** Two antennas on both sides. `angle` says how different the two ways through the room are. */
export function twoStreams(s: { snr: number; angle: number; streams: number }): { each: number; rate: number; heard: [number, number]; found: [number, number] } {
  const t = (s.angle * Math.PI) / 180, det = Math.sin(t);
  // One stream: both antennas listen to the same thing, which doubles the signal. Two: half the power each, and pulling them apart lifts the noise.
  const each = s.streams === 1 ? s.snr + 3 : s.snr - 3 + 20 * Math.log10(Math.max(1e-6, det));
  const step = STEPS.filter((x) => each >= x.snr).at(-1);
  const sent = [1, -1], heard: [number, number] = [sent[0] + sent[1] * Math.cos(t), sent[1] * det];
  return { each, rate: (step?.rate ?? 0) * 4.19 * s.streams, heard, found: det < 1e-6 ? [NaN, NaN] : [heard[0] - (heard[1] / det) * Math.cos(t), heard[1] / det] };
}

/* -------------------------------------------------------- hidden station */
export interface Hidden { a: string[]; b: string[]; ok: number; lost: number; used: number }
const ASK = 3, SLOTS = 20000;
/**
 * Two stations that cannot hear each other, one access point that hears both. Slots of 9 microseconds.
 * With `ask`, a station first sends a short question, and the answer silences the other.
 */
export function twoHidden(s: { hidden: boolean; ask: boolean; frame: number; seed: number }): Hidden {
  const r = rng(s.seed), st = [0, 1].map(() => ({ wait: Math.floor(r() * 16), window: 16, left: 0, bad: false, phase: "" as "" | "ask" | "data" }));
  let quiet = 0, ok = 0, lost = 0, good = 0;
  const strip: string[][] = [[], []];
  for (let t = 0; t < SLOTS; t++) {
    const on = st.map((x) => x.left > 0);
    st.forEach((x, i) => {
      if (x.left > 0 || quiet > 0 || (!s.hidden && on[1 - i])) return;
      if (x.wait-- === 0) { x.phase = s.ask ? "ask" : "data"; x.left = s.ask ? ASK : s.frame; x.bad = false; }
    });
    const busy = st.filter((x) => x.left > 0).length;
    if (quiet > 0) quiet--;
    st.forEach((x, i) => {
      strip[i].push(x.left > 0 ? (x.phase === "ask" ? "?" : "#") : ".");
      if (x.left === 0) return;
      if (busy > 1) x.bad = true;
      if (--x.left > 0) return;
      if (x.bad) { lost++; x.window = Math.min(1024, x.window * 2); x.wait = 1 + Math.floor(r() * x.window); return; }
      // The access point answers so that everybody hears it. From now on the other one keeps quiet.
      if (x.phase === "ask") { x.phase = "data"; x.left = s.frame; quiet = s.frame; return; }
      ok++; good += s.frame; x.window = 16; x.wait = 1 + Math.floor(r() * 16);
    });
    if (st.some((x) => x.phase === "data" && s.ask && x.left > 0)) quiet = Math.max(quiet, 1);
  }
  return { a: strip[0], b: strip[1], ok, lost, used: good / SLOTS };
}

/* --------------------------------------------------------------- airtime */
/** Microseconds for everything that is not data: waiting, countdown, preamble, acknowledgement. */
export const EXTRA = 190;
const PACKET = 1500 * 8;
export const airTime = (rate: number, packets = 1): number => EXTRA + (packets * PACKET) / rate;
/** One slow device among fast ones. Either everybody gets the same number of turns, or the same time. */
export function slowOne(s: { fast: number; quick: number; slow: number; fair: boolean }): { quick: number; slow: number; total: number; slowShare: number } {
  // Up to 32 packets go in one turn, but no turn may last longer than 5.4 ms.
  const turn = (rate: number) => { const k = Math.max(1, Math.min(32, Math.floor(((5400 - EXTRA) * rate) / PACKET))); return { bits: k * PACKET, time: airTime(rate, k) }; };
  const q = turn(s.quick), l = turn(s.slow);
  if (s.fair) { const n = s.fast + 1, quick = q.bits / q.time / n, slow = l.bits / l.time / n; return { quick, slow, total: quick * s.fast + slow, slowShare: 1 / n }; }
  const round = s.fast * q.time + l.time;
  return { quick: q.bits / round, slow: l.bits / round, total: (s.fast * q.bits + l.bits) / round, slowShare: l.time / round };
}

/* ----------------------------------------------------------- aggregation */
/** Many packets in one go. A longer train is hit by an error more often; only broken packets are repeated if each has a check of its own. */
export function train(s: { rate: number; packets: number; broken: number; own: boolean }): { time: number; useful: number; speed: number } {
  const time = airTime(s.rate, s.packets), fine = s.own ? 1 - s.broken : (1 - s.broken) ** s.packets;
  return { time, useful: (s.packets * PACKET) / s.rate / time, speed: (s.packets * PACKET * fine) / time };
}

/* ----------------------------------------------------------------- ofdma */
/** Tones for data that each of n devices gets in a channel of 80 MHz. */
export const PARTS: Record<number, number> = { 1: 980, 2: 468, 4: 234, 8: 102, 16: 48 };
const TONE = 5 / 13.6;
/** Every device has one message. One after another, each with its own waiting, or all at once on parts of the channel. */
export function deliverAll(s: { devices: number; bytes: number; together: boolean }): { each: number; time: number; waste: number } {
  const bits = s.bytes * 8, one = bits / (980 * TONE), part = bits / (PARTS[s.devices] * TONE);
  const each = s.together ? part : one, time = s.together ? EXTRA + part : s.devices * (EXTRA + one);
  return { each, time, waste: 1 - (s.devices * one) / time };
}

/* ----------------------------------------------------------------- sleep */
export type Rest = "awake" | "beacon" | "date";
export const BEACON = 102.4;
/** Milliseconds between two moments at which the device listens. */
export const nap = (how: Rest, beacons: number, minutes: number): number => (how === "awake" ? 0 : how === "beacon" ? beacons * BEACON : minutes * 60000);
const LISTEN = 5, ON = 60, OFF = 0.05, BATTERY = 2000;
export function rest(how: Rest, beacons: number, minutes: number): { asleep: number; mean: number; worst: number; days: number } {
  const gap = nap(how, beacons, minutes), on = how === "awake" ? 1 : Math.min(1, LISTEN / gap);
  return { asleep: 1 - on, mean: gap / 2, worst: gap, days: BATTERY / (on * ON + (1 - on) * OFF) / 24 };
}

/* ------------------------------------------------------------------ mesh */
export type Back = "same" | "own" | "cable";
/** A long flat with a wall every 6 metres, and boxes at even distances. The laptop stands at the far end. */
export function mesh(s: { boxes: number; metres: number; back: Back }): { hops: number[]; last: number; speed: number; apart: number } {
  const apart = s.metres / s.boxes, rate = (m: number) => link({ band: "5", metres: m, walls: Math.floor(m / 6), power: 20, mhz: 80 }).rate;
  const last = rate(apart), hops = range(s.boxes - 1).map(() => rate(apart));
  const all = [...hops, last];
  if (all.some((x) => !x)) return { hops, last, speed: 0, apart };
  // On the same radio only one box can speak at a time. With a radio of its own, the slowest part decides.
  const speed = s.back === "cable" ? last : s.back === "own" ? Math.min(...all) : 1 / all.reduce((t, x) => t + 1 / x, 0);
  return { hops, last, speed: speed * 0.6, apart };
}
