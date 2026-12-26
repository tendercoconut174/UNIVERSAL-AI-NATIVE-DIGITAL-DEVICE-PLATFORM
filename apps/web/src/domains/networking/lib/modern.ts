import { power } from "./crypto.ts";

/* ------------------------------------------------------------------ IPv6 */
/** Eight groups of 16 bits, or null if the text is no address. */
export function parse6(text: string): number[] | null {
  const t = text.trim().toLowerCase();
  const halves = t.split("::");
  if (halves.length > 2) return null;
  const read = (s: string) => (s === "" ? [] : s.split(":").map((g) => (/^[0-9a-f]{1,4}$/.test(g) ? parseInt(g, 16) : NaN)));
  const [a, b] = [read(halves[0]), read(halves[1] ?? "")];
  if ([...a, ...b].some(Number.isNaN)) return null;
  const gap = 8 - a.length - b.length;
  if (halves.length === 1 ? gap !== 0 : gap < 1) return null;
  return [...a, ...new Array<number>(gap).fill(0), ...b];
}
/** The one short form that everybody should write (RFC 5952): the longest run of zero groups becomes "::". */
export function shorten(g: number[]): string {
  let best = { at: -1, n: 1 };
  for (let i = 0; i < 8; i++) { let n = 0; while (i + n < 8 && g[i + n] === 0) n++; if (n > best.n) best = { at: i, n }; }
  const hex = (x: number[]) => x.map((v) => v.toString(16)).join(":");
  return best.at < 0 ? hex(g) : `${hex(g.slice(0, best.at))}::${hex(g.slice(best.at + best.n))}`;
}
export const inFull = (g: number[]): string[] => g.map((v) => v.toString(16).padStart(4, "0"));
export function kind6(g: number[]): string {
  const rest = g.slice(0, 7).every((v) => v === 0);
  if (rest && g[7] === 0) return "no address yet";
  if (rest && g[7] === 1) return "this device itself";
  if (g[0] >> 8 === 0xff) return "a group of devices";
  if ((g[0] & 0xffc0) === 0xfe80) return "only on this cable";
  if ((g[0] & 0xfe00) === 0xfc00) return "private";
  if (g[0] === 0x2001 && g[1] === 0xdb8) return "for books and examples";
  return (g[0] & 0xe000) === 0x2000 ? "public" : "reserved";
}
/** The second half as older devices make it: the MAC address with ff:fe in the middle and one bit turned over. */
export const fromMac = (mac: number[]): number[] => { const b = [mac[0] ^ 2, mac[1], mac[2], 0xff, 0xfe, mac[3], mac[4], mac[5]]; return [0, 2, 4, 6].map((i) => (b[i] << 8) | b[i + 1]); };

/* ------------------------------------------------------------------ VLANs */
/** Three devices at each of two switches. A frame leaves a port only if the port belongs to the same VLAN. */
export interface Lan { vlan: number[]; trunk: number[]; router: boolean }
const at = (i: number) => (i < 3 ? 0 : 1);
const linked = (n: Lan, a: number, b: number, vlan: number) => at(a) === at(b) || n.trunk.includes(vlan);
/** Who hears a call to everybody. */
export const hears = (n: Lan, from: number): number[] => n.vlan.flatMap((v, i) => (i !== from && v === n.vlan[from] && linked(n, from, i, v) ? [i] : []));
/** The router stands at the first switch and has a foot in every VLAN. */
export function way(n: Lan, a: number, b: number): "direct" | "router" | "none" {
  const [x, y] = [n.vlan[a], n.vlan[b]];
  if (x === y) return linked(n, a, b, x) ? "direct" : "none";
  const reach = (i: number) => at(i) === 0 || n.trunk.includes(n.vlan[i]);
  return n.router && reach(a) && reach(b) ? "router" : "none";
}
/**
 * One call to everybody at the first switch, with one or two cables to the second. Each round, a frame crosses a cable once.
 * Returns how often a device at the second switch has heard it. With a loop, frames go round for ever.
 */
export function storm(cables: number, tree: boolean, rounds: number): number {
  const open = tree ? 1 : cables;
  let frames = Array.from({ length: open }, (_, i) => ({ cable: i, to: 1 }));
  let heard = 0;
  for (let r = 0; r < rounds; r++) {
    heard += frames.filter((f) => f.to === 1).length;
    // A switch passes a call on through every port but the one it came from.
    frames = frames.flatMap((f) => Array.from({ length: open }, (_, i) => i).filter((i) => i !== f.cable).map((cable) => ({ cable, to: 1 - f.to })));
  }
  return heard;
}

/* -------------------------------------------------------------------- NAT */
export interface Entry { inside: string; port: number; outside: number; age: number }
export const PUBLIC = "203.0.113.7";
/** Every device happens to use the same port of its own, so the router has to give out different ones. */
export const table = (devices: number, idle: number, limit: number): Entry[] => (idle >= limit ? [] : Array.from({ length: devices }, (_, i) => ({ inside: `192.168.1.${10 + i}`, port: 50000, outside: 50000 + i, age: idle })));
export type Caller = "server" | "stranger" | "web";
/** What happens to a packet from outside. `strict`: only the one who was asked may answer. */
export function arrives(t: Entry[], from: Caller, strict: boolean, forward: boolean): { to: string | null; why: string } {
  if (from === "web") return forward ? { to: "192.168.1.50", why: "A fixed rule sends port 443 to the server at home." } : { to: null, why: "Nobody at home asked for this, and there is no rule for port 443. The router does not know whom it is for." };
  const e = t[0];
  if (!e) return { to: null, why: "The entry was forgotten after a time without packets. The answer comes home and finds no address on the door." };
  if (from === "stranger" && strict) return { to: null, why: "There is an entry for this port, but the packet comes from somebody who was not asked." };
  return { to: e.inside, why: from === "server" ? "The table says who asked, so the address is put back and the packet goes in." : "The router looks only at the port. A stranger who guesses it gets in." };
}

/* -------------------------------------------------------------------- TLS */
export type Tls = "1.2" | "1.3" | "quic";
/** Round trips until the first byte of the page: the line, the keys, and the question itself. */
export const trips = (v: Tls, again: boolean): { line: number; keys: number; ask: number } => ({ line: v === "quic" ? 0 : 1, keys: v === "1.2" ? (again ? 1 : 2) : again ? 0 : 1, ask: 1 });
/** Both sides raise 4 to a secret number, modulo 2579, and swap the results. */
export const START = 4;
export const half = (secret: number): number => power(START, secret);
export const both = (other: number, secret: number): number => power(other, secret);
export type Fault = "none" | "expired" | "name" | "self" | "middle";
export const checks = (f: Fault): { what: string; ok: boolean }[] => [
  { what: "The name on it is shop.example", ok: f !== "name" },
  { what: "Today lies within its dates", ok: f !== "expired" },
  { what: "Signed by somebody the device trusts", ok: f !== "self" && f !== "middle" },
  { what: "The sender holds the key that belongs to it", ok: true },
];
