import { range, rng } from "../../../lib/num.ts";

/* ---------------------------------------------------------------- switch */
export interface Sent { from: number; to: number; ports: number[]; known: boolean }
/** Frames through a switch with `hosts` ports. It learns where a sender is, and floods while it does not know the receiver. */
export function switching(hosts: number, frames: number, seed: number, hub: boolean): { sent: Sent[]; table: number[] } {
  const r = rng(seed);
  const table = new Set<number>();
  const sent: Sent[] = [];
  let last: [number, number] | null = null;
  for (let i = 0; i < frames; i++) {
    // Every second frame answers the one before.
    const from: number = i % 2 && last ? last[1] : Math.floor(r() * hosts);
    const to: number = i % 2 && last ? last[0] : (from + 1 + Math.floor(r() * (hosts - 1))) % hosts;
    const known = !hub && table.has(to);
    if (!hub) table.add(from);
    sent.push({ from, to, known, ports: known ? [to] : range(hosts).filter((p) => p !== from) });
    last = [from, to];
  }
  return { sent, table: [...table].sort((a, b) => a - b) };
}

/* --------------------------------------------------------------- routing */
export interface Link { a: string; b: string; cost: number }
export const nameOf = (l: Link) => `${l.a}-${l.b}`;
/** Dijkstra: the cheapest way from one router to all others. Gives for each the cost and the router before it. */
export function cheapest(links: Link[], from: string): Map<string, { cost: number; before: string | null }> {
  const best = new Map<string, { cost: number; before: string | null }>([[from, { cost: 0, before: null }]]);
  const done = new Set<string>();
  for (;;) {
    const at = [...best].filter(([n]) => !done.has(n)).sort((x, y) => x[1].cost - y[1].cost)[0]?.[0];
    if (at === undefined) return best;
    done.add(at);
    for (const l of links) {
      const to = l.a === at ? l.b : l.b === at ? l.a : null;
      if (to && best.get(at)!.cost + l.cost < (best.get(to)?.cost ?? Infinity)) best.set(to, { cost: best.get(at)!.cost + l.cost, before: at });
    }
  }
}
/** What a router really keeps: only the next step towards each destination. */
export function nextHop(links: Link[], from: string, to: string): string | null {
  const best = cheapest(links, from);
  let at = to;
  if (!best.has(to)) return null;
  while (best.get(at)!.before !== from) { const b = best.get(at)!.before; if (b === null) return null; at = b; }
  return at;
}
export interface Trip { path: string[]; end: "arrived" | "no route" | "link down" | "too many steps" }
/** Sends a packet. `views` are the links each router believes in, `real` the ones that work. */
export function travel(real: Link[], views: (router: string) => Link[], from: string, to: string, ttl = 12): Trip {
  const path = [from];
  for (let at = from; at !== to; ) {
    if (path.length > ttl) return { path, end: "too many steps" };
    const next = nextHop(views(at), at, to);
    if (!next) return { path, end: "no route" };
    if (!real.some((l) => (l.a === at && l.b === next) || (l.b === at && l.a === next))) return { path, end: "link down" };
    path.push((at = next));
  }
  return { path, end: "arrived" };
}

/* ------------------------------------------------------------------- tcp */
export interface TcpSetup { rtt: number; /** Megabits per second. */ band: number; loss: number; /** Segments the receiver has room for. */ room: number; /** Segments that may wait at the slowest place. */ queue: number }
export interface Tcp { t: number; got: number; again: number; cwnd: number; slow: number; log: { cwnd: number; sent: number; lost: number }[]; r: () => number }
export const SEGMENT = 1460;
export const tcpStart = (seed: number): Tcp => ({ t: 0, got: 0, again: 0, cwnd: 10, slow: 1000, log: [], r: rng(seed) });
/** How many segments fit into the pipe itself. */
export const pipe = (s: TcpSetup): number => (s.band * 1e6 * (s.rtt / 1000)) / 8 / SEGMENT;
/** One round trip: send a window, hear what arrived, then grow or halve the window. */
export function tcpRound(o: Tcp, s: TcpSetup): Tcp {
  const sent = Math.max(1, Math.floor(Math.min(o.cwnd, s.room)));
  const most = Math.floor(pipe(s) + s.queue);
  let lost = Math.max(0, sent - Math.max(1, most));
  for (let i = 0; i < sent - Math.max(0, sent - Math.max(1, most)); i++) if (o.r() < s.loss) lost++;
  const waiting = Math.max(0, Math.min(sent, most) - pipe(s));
  const t = o.t + s.rtt / 1000 + (waiting * SEGMENT * 8) / (s.band * 1e6);
  let { cwnd, slow } = o;
  if (lost) { slow = Math.max(2, cwnd / 2); cwnd = slow; } else if (cwnd < slow) cwnd = Math.min(cwnd * 2, slow); else cwnd += 1;
  return { ...o, t, got: o.got + sent - lost, again: o.again + lost, cwnd, slow, log: [...o.log, { cwnd: sent, sent, lost }].slice(-200) };
}
export const megabits = (o: Tcp): number => (o.t ? (o.got * SEGMENT * 8) / o.t / 1e6 : 0);

/* ------------------------------------------------------------------ dhcp */
export interface Lease { device: number; ip: number; from: number; until: number }
/** A day in a café. Guests arrive evenly over the day and leave without saying so, while their address stays reserved. */
export function dhcpDay(s: { pool: number; perHour: number; lease: number; stay: number }): { leases: Lease[]; refused: number; most: number; guests: number; inUse: number[] } {
  const leases: Lease[] = [];
  const guests = Math.round(s.perHour * 12);
  let refused = 0;
  for (let g = 0; g < guests; g++) {
    const now = 8 + g / s.perHour;
    const free = range(s.pool).find((ip) => !leases.some((l) => l.ip === ip && l.until > now));
    if (free === undefined) refused++;
    // Half-way through its lease a device asks again, for as long as it is there.
    else leases.push({ device: g, ip: free, from: now, until: now + (Math.floor(s.stay / (s.lease / 2)) * s.lease) / 2 + s.lease });
  }
  const inUse = range(97).map((i) => leases.filter((l) => l.from <= 8 + i / 6 && l.until > 8 + i / 6).length);
  return { leases, refused, guests, inUse, most: Math.max(0, ...inUse) };
}

/* ------------------------------------------------------------------- dns */
export const DNS_STEPS = [["root", "Who knows about .org?", 14], ["org", "Who knows about example.org?", 22], ["example.org", "And www.example.org?", 31]] as const;
export const NEAR = 4;
export interface Ask { t: number; hit: boolean; ms: number; old: boolean }
/** One resolver, asked every `gap` seconds for an hour. After `moves` seconds the site has a new address. */
export function dnsHour(ttl: number, gap: number, moves: number): { asks: Ask[]; hits: number; ms: number; wrongFor: number } {
  const asks: Ask[] = [];
  let until = -1, learned = 0;
  for (let t = 0; t < 3600; t += gap) {
    const hit = t < until;
    if (!hit) { until = t + ttl; learned = t; }
    asks.push({ t, hit, ms: NEAR + (hit ? 0 : DNS_STEPS.reduce((s, x) => s + x[2], 0)), old: t >= moves && learned < moves });
  }
  const old = asks.filter((a) => a.old);
  return { asks, hits: asks.filter((a) => a.hit).length / asks.length, ms: asks.reduce((s, a) => s + a.ms, 0) / asks.length, wrongFor: old.length ? old.at(-1)!.t - moves : 0 };
}
