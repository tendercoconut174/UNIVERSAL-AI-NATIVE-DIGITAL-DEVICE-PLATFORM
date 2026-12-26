import { rng } from "../../../lib/num.ts";

export type Band = "2.4" | "5" | "6";
export const MHZ: Record<Band, number> = { "2.4": 2437, "5": 5500, "6": 6200 };
/** Typical loss of one brick wall. Higher frequencies lose more. */
export const WALL: Record<Band, number> = { "2.4": 6, "5": 10, "6": 11 };
/** Decibels from milliwatts and back. */
export const toDbm = (mw: number): number => 10 * Math.log10(mw);
export const toMw = (dbm: number): number => 10 ** (dbm / 10);
/** What is lost on the way: the first metre in free space, then indoors a little more than the square of the distance. */
export const pathLoss = (band: Band, metres: number, walls: number): number => 20 * Math.log10(MHZ[band]) - 27.55 + 30 * Math.log10(Math.max(1, metres)) + walls * WALL[band];
/** Heat alone makes noise, and a wider channel lets more of it in. 7 dB come from the receiver itself. */
export const noise = (mhz: number): number => -174 + 10 * Math.log10(mhz * 1e6) + 7;
/** Wi-Fi 6 with one antenna stream: signal above noise that is needed, and megabits per second in 20 MHz. Thresholds are typical values. */
export const STEPS: { name: string; snr: number; rate: number }[] = [
  ["BPSK ½", 5, 8.6], ["QPSK ½", 8, 17.2], ["QPSK ¾", 11, 25.8], ["16-QAM ½", 14, 34.4], ["16-QAM ¾", 17, 51.6], ["64-QAM ⅔", 21, 68.8],
  ["64-QAM ¾", 23, 77.4], ["64-QAM ⅚", 25, 86], ["256-QAM ¾", 29, 103.2], ["256-QAM ⅚", 31, 114.7], ["1024-QAM ¾", 35, 129], ["1024-QAM ⅚", 37, 143.4],
].map(([name, snr, rate]) => ({ name: name as string, snr: snr as number, rate: rate as number }));
export const WIDER: Record<number, number> = { 20: 1, 40: 2, 80: 4.19, 160: 8.38 };
export function link(s: { band: Band; metres: number; walls: number; power: number; mhz: number }): { signal: number; snr: number; step: (typeof STEPS)[number] | null; rate: number } {
  const signal = s.power - pathLoss(s.band, s.metres, s.walls);
  const snr = signal - noise(s.mhz);
  const step = STEPS.filter((x) => snr >= x.snr).at(-1) ?? null;
  return { signal, snr, step, rate: step ? step.rate * WIDER[s.mhz] : 0 };
}

/* -------------------------------------------------------------- channels */
/** The middle of a channel in the 2.4 GHz band. */
export const middle = (channel: number): number => 2407 + 5 * channel;
/** How much of a channel somebody else covers, from 0 to 1. */
export const overlap = (a: number, b: number, mhz: number): number => Math.max(0, 1 - Math.abs(middle(a) - middle(b)) / mhz);
/** What is left for each network. On the same channel they take turns; a partial overlap is noise, which costs more than its share. */
export function shares(channels: number[], mhz: number): number[] {
  return channels.map((c, i) => 1 / (1 + channels.reduce((s, d, j) => { const o = i === j ? 0 : overlap(c, d, mhz); return s + (o === 0 ? 0 : o === 1 ? 1 : 0.6 + 0.8 * o); }, 0)));
}

/* ----------------------------------------------------- sharing the medium */
export interface Air { slot: number; stations: { wait: number; window: number; left: number; clash: boolean; tries: number; got: number }[]; fine: number; clashes: number; busy: number; strip: string[]; r: () => number }
export const FRAME = 24;
export const airStart = (n: number, window: number, seed: number): Air => {
  const r = rng(seed);
  return { slot: 0, r, fine: 0, clashes: 0, busy: 0, strip: [], stations: Array.from({ length: n }, () => ({ wait: Math.floor(r() * window), window, left: 0, clash: false, tries: 0, got: 0 })) };
};
/**
 * One slot of 9 microseconds. Everybody has something to send. Who hears nobody counts down, and sends at zero.
 * If two overlap at the access point, both are lost and draw from a window twice as large.
 * With `hidden`, the first half of the stations cannot hear the second.
 */
export function airSlot(a: Air, first: number, hidden: boolean): Air {
  const n = a.stations.length;
  const hears = (i: number, j: number) => !hidden || i < n / 2 === j < n / 2;
  const on = a.stations.map((s) => s.left > 0);
  const st = a.stations.map((s, i) => {
    if (s.left > 0) return { ...s };
    if (on.some((x, j) => x && j !== i && hears(i, j))) return { ...s };
    return s.wait === 0 ? { ...s, left: FRAME, clash: false } : { ...s, wait: s.wait - 1 };
  });
  const sending = st.flatMap((s, i) => (s.left > 0 ? [i] : []));
  if (sending.length > 1) for (const i of sending) st[i].clash = true;
  let { fine, clashes } = a;
  for (const i of sending) if (--st[i].left === 0) {
    if (st[i].clash) { clashes++; st[i].tries++; } else { fine++; st[i].got++; }
    // After seven tries the frame is given up, and the next one starts fresh.
    if (!st[i].clash || st[i].tries >= 7) { st[i].tries = 0; st[i].window = first; } else st[i].window = Math.min(1024, st[i].window * 2);
    st[i].wait = 1 + Math.floor(a.r() * st[i].window);
  }
  const mark = sending.length === 0 ? "." : sending.length > 1 || st[sending[0]].clash ? "x" : String(sending[0]);
  return { ...a, slot: a.slot + 1, stations: st, fine, clashes, busy: a.busy + (sending.length ? 1 : 0), strip: [...a.strip, mark].slice(-280) };
}
/** Chance that somebody else draws the same number as you. */
export const sameDraw = (others: number, window: number): number => 1 - (1 - 1 / window) ** others;
