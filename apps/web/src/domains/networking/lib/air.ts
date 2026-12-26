import { rng } from "../../../lib/num.ts";
import { noise, pathLoss } from "./radio.ts";

/* ------------------------------------------------------ Wi-Fi generations */
export type Gen = "4" | "5" | "6" | "7";
/** Tones that carry data, for each width in MHz. From Wi-Fi 6 on they are four times as narrow. */
const NARROW: Record<number, number> = { 20: 52, 40: 108, 80: 234, 160: 468 };
const FINE: Record<number, number> = { 20: 234, 40: 468, 80: 980, 160: 1960, 320: 3920 };
export const GENS: Record<Gen, { name: string; year: number; bits: number; mhz: number; streams: number; tones: Record<number, number>; time: number }> = {
  "4": { name: "Wi-Fi 4 (n)", year: 2009, bits: 6, mhz: 40, streams: 4, tones: NARROW, time: 3.6 },
  "5": { name: "Wi-Fi 5 (ac)", year: 2013, bits: 8, mhz: 160, streams: 8, tones: NARROW, time: 3.6 },
  "6": { name: "Wi-Fi 6 (ax)", year: 2021, bits: 10, mhz: 160, streams: 8, tones: FINE, time: 13.6 },
  "7": { name: "Wi-Fi 7 (be)", year: 2024, bits: 12, mhz: 320, streams: 16, tones: FINE, time: 13.6 },
};
/** Ways to put bits on a tone: bits, share that is data and not protection, signal above noise that is needed (typical values). */
export const LEVELS: { name: string; bits: number; code: number; snr: number }[] = ([
  ["BPSK ½", 1, 1 / 2, 5], ["QPSK ½", 2, 1 / 2, 8], ["QPSK ¾", 2, 3 / 4, 11], ["16-QAM ½", 4, 1 / 2, 14], ["16-QAM ¾", 4, 3 / 4, 17], ["64-QAM ⅔", 6, 2 / 3, 21], ["64-QAM ¾", 6, 3 / 4, 23], ["64-QAM ⅚", 6, 5 / 6, 25],
  ["256-QAM ¾", 8, 3 / 4, 29], ["256-QAM ⅚", 8, 5 / 6, 31], ["1024-QAM ¾", 10, 3 / 4, 35], ["1024-QAM ⅚", 10, 5 / 6, 37], ["4096-QAM ¾", 12, 3 / 4, 40], ["4096-QAM ⅚", 12, 5 / 6, 42],
] as [string, number, number, number][]).map(([name, bits, code, snr]) => ({ name, bits, code, snr }));
/** Tones × bits × share of data × streams, divided by the time of one symbol. In megabits per second. */
export function speed(gen: Gen, s: { mhz: number; streams: number; snr: number }) {
  const g = GENS[gen];
  const mhz = Math.min(s.mhz, g.mhz), streams = Math.min(s.streams, g.streams);
  // Wi-Fi 5 leaves out the highest level in 20 MHz, unless the bits divide evenly over three streams.
  const level = LEVELS.filter((l) => l.bits <= g.bits && l.snr <= s.snr && !(gen === "5" && mhz === 20 && l.name === "256-QAM ⅚" && streams % 3)).at(-1) ?? null;
  return { mhz, streams, level, tones: g.tones[mhz], time: g.time, rate: level ? (g.tones[mhz] * level.bits * level.code * streams) / g.time : 0 };
}

/* ---------------------------------------------------------------- roaming */
export interface Walk { at: number[]; a: number[]; b: number[]; on: number[]; changes: number[] }
export const PACE = 1.2;
/** A walk from one access point to the next. The device decides by itself, from what it measures. */
export function walk(s: { apart: number; power: number; search: number; margin: number; seed: number }): Walk {
  const r = rng(s.seed);
  const shake = () => (r() + r() + r() - 1.5) * 5;
  const level = (d: number) => s.power - pathLoss("5", Math.max(1, d), 0);
  const w: Walk = { at: [], a: [], b: [], on: [], changes: [] };
  let on = 0, [ma, mb] = [level(1), level(s.apart)];
  for (let x = 0; x <= s.apart; x += PACE / 2) {
    const [a, b] = [level(x) + shake(), level(s.apart - x) + shake()];
    // What a device acts on is a running average of what it hears.
    ma += (a - ma) * 0.4; mb += (b - mb) * 0.4;
    const [mine, other] = on === 0 ? [ma, mb] : [mb, ma];
    if (mine < s.search && other > mine + s.margin) { on = 1 - on; w.changes.push(w.at.length); }
    w.at.push(x); w.a.push(ma); w.b.push(mb); w.on.push(on);
  }
  return w;
}
export type Entry = "eap" | "psk" | "ft";
/** Typical pause in milliseconds until data flows again after a change. */
export const PAUSE: Record<Entry, number> = { eap: 500, psk: 70, ft: 40 };
export const now = (w: Walk): number[] => w.on.map((o, i) => (o ? w.b[i] : w.a[i]));
/** Seconds of the walk in which the signal is too weak for a good call. */
export const weak = (w: Walk, below = -70): number => now(w).filter((v) => v < below).length / 2;
export const floor = (): number => noise(80);

/* --------------------------------------------------------- 802.1X at work */
export type Method = "psk" | "peap" | "tls";
export type Twin = "none" | "password" | "guess" | "joins" | "safe";
/** What a false access point with the same name gets from a device that comes by. */
export function twin(m: Method, check: boolean): Twin {
  if (m === "psk") return "guess";
  if (check) return "safe";
  return m === "peap" ? "password" : "joins";
}
/** How many devices must be changed if one laptop is stolen. */
export const afterTheft = (m: Method, devices: number): number => (m === "psk" ? devices : 1);
