import { range, rng } from "../../../lib/num.ts";
import { nameOf, travel, type Link, type Trip } from "./net.ts";

/* Small models behind the newer lessons on networks. Each is worked out from its settings, with nothing recorded. */

/* ----------------------------------------------------------------- ports */
export interface Service { port: number; proto: "tcp" | "udp"; program: string; self: boolean }
export const SERVICES: Service[] = [
  { port: 22, proto: "tcp", program: "sshd", self: false },
  { port: 53, proto: "udp", program: "named", self: false },
  { port: 443, proto: "tcp", program: "nginx", self: false },
  { port: 5432, proto: "tcp", program: "postgres", self: true },
];
/** Somebody knocks at a port. `self` services listen only for programs on the same computer. */
export function knock(port: number, proto: "tcp" | "udp", from: "other" | "same", wall: boolean): { program: string | null; says: "answers" | "refused" | "silence" } {
  if (wall && from === "other" && !(port === 443 && proto === "tcp")) return { program: null, says: "silence" };
  const s = SERVICES.find((x) => x.port === port && x.proto === proto && (!x.self || from === "same"));
  return s ? { program: s.program, says: "answers" } : { program: null, says: "refused" };
}

/* ------------------------------------------------------------------- arp */
export const PEOPLE = ["You", "Printer", "Router", "Stranger"] as const;
export interface Frame { from: number; to: number | "all"; text: string; bad?: boolean }
/** You want to send one packet. Whose MAC address goes on the envelope? */
export function askAround(s: { far: boolean; known: boolean; liar: boolean; guard: boolean }): { frames: Frame[]; envelope: number; calls: number; readers: number[] } {
  const next = s.far ? 2 : 1, frames: Frame[] = [];
  let envelope = next;
  if (!s.known) {
    frames.push({ from: 0, to: "all", text: `Who has ${s.far ? "192.168.1.1" : "192.168.1.20"}?` }, { from: next, to: 0, text: "I have it" });
    // The later answer replaces the earlier one. A switch that checks answers throws the false one away.
    if (s.liar && !s.guard) { frames.push({ from: 3, to: 0, text: "No, I have it", bad: true }); envelope = 3; }
  }
  const calls = frames.length;
  frames.push({ from: 0, to: envelope, text: "Your packet", bad: envelope !== next });
  if (envelope !== next) frames.push({ from: 3, to: next, text: "passed on, after reading", bad: true });
  return { frames, envelope, calls, readers: envelope === next ? [next] : [3, next] };
}

/* --------------------------------------------------------- spanning tree */
export const SWITCHES = ["A", "B", "C", "D", "E"];
export const CABLES: [string, string][] = [["A", "B"], ["A", "C"], ["B", "C"], ["B", "D"], ["C", "E"], ["D", "E"]];
/** Every switch keeps the one cable that leads to the root in the fewest steps. All others are blocked. */
export function spanningTree(cables: [string, string][], root: string): { open: [string, string][]; steps: Record<string, number> } {
  const steps: Record<string, number> = { [root]: 0 }, open: [string, string][] = [];
  for (let line = [root]; line.length; ) {
    const next: string[] = [];
    for (const s of SWITCHES) {
      if (s in steps) continue;
      const c = [...line].sort().map((q) => cables.find(([a, b]) => (a === q && b === s) || (b === q && a === s))).find(Boolean);
      if (c) { open.push(c); next.push(s); }
    }
    for (const s of next) steps[s] = steps[line[0]] + 1;
    line = next;
  }
  return { open, steps };
}
/** One call from switch `from`. How many copies are on the cables after each step? */
export function copies(cables: [string, string][], from: string, rounds: number): number[] {
  const out: number[] = [];
  let on = cables.flatMap(([a, b]) => (a === from ? [{ at: b, by: a }] : b === from ? [{ at: a, by: b }] : []));
  for (let r = 0; r < rounds; r++) {
    out.push(on.length);
    on = on.flatMap((f) => cables.flatMap(([a, b]) => (a === f.at && b !== f.by ? [{ at: b, by: a }] : b === f.at && a !== f.by ? [{ at: a, by: b }] : [])));
  }
  return out;
}
/** The longest way between two switches, in cables. */
export function longest(cables: [string, string][]): number {
  const far = (s: string) => { const seen: Record<string, number> = { [s]: 0 }; for (let line = [s]; line.length; ) { const next: string[] = []; for (const q of line) for (const [a, b] of cables) for (const [x, y] of [[a, b], [b, a]]) if (x === q && !(y in seen)) { seen[y] = seen[q] + 1; next.push(y); } line = next; } return Math.max(...Object.values(seen)); };
  return Math.max(...SWITCHES.map(far));
}

/* ------------------------------------------------------------------ ospf */
export type Notice = "cable" | "bfd" | "hello";
/** Milliseconds until a router next to a dead link knows it. */
export const NOTICE: Record<Notice, number> = { cable: 10, bfd: 150, hello: 40000 };
const PASS = 20, THINK = 50;
/** When does each router use its new table? The news travels one link at a time. */
export function newsTimes(links: Link[], cut: string, notice: Notice): Record<string, number> {
  const real = links.filter((l) => nameOf(l) !== cut), gone = links.find((l) => nameOf(l) === cut), out: Record<string, number> = {};
  if (!gone) return out;
  let line = [gone.a, gone.b];
  for (const r of line) out[r] = NOTICE[notice] + THINK;
  while (line.length) {
    const next: string[] = [];
    for (const r of line) for (const l of real) { const to = l.a === r ? l.b : l.b === r ? l.a : null; if (to && !(to in out)) { out[to] = out[r] + PASS; next.push(to); } }
    line = next;
  }
  return out;
}
/** A packet at a certain moment after the cut. */
export function tripAt(links: Link[], cut: string, notice: Notice, ms: number, from: string, to: string): Trip {
  const know = newsTimes(links, cut, notice), real = links.filter((l) => nameOf(l) !== cut);
  return travel(real, (r) => (know[r] !== undefined && ms >= know[r] ? real : links), from, to);
}
/** Milliseconds until packets arrive again and go on arriving. */
export function outage(links: Link[], cut: string, notice: Notice, from: string, to: string): number {
  const times = [0, ...new Set(Object.values(newsTimes(links, cut, notice)))].sort((a, b) => a - b);
  let since = 0;
  for (const t of times) if (tripAt(links, cut, notice, t, from, to).end !== "arrived") since = times[times.indexOf(t) + 1] ?? Infinity;
  return since;
}

/* ------------------------------------------------------------------- bgp */
export type Bond = "customer" | "peer" | "provider";
export const NETS = ["You", "P1", "P2", "P3", "P4", "T1", "T2", "Shop", "Liar"];
/** Who pays whom: [customer, provider]. T1 and T2 exchange traffic for nothing. */
const PAYS: [string, string][] = [["You", "P1"], ["P1", "T1"], ["P2", "T1"], ["P3", "T2"], ["P4", "T2"], ["Shop", "P3"], ["Liar", "P2"]];
export const EDGES: [string, string][] = [...PAYS, ["T1", "T2"]];
/** What `b` is for `a`. */
const bond = (a: string, b: string): Bond | null => (PAYS.some(([c, p]) => c === a && p === b) ? "provider" : PAYS.some(([c, p]) => c === b && p === a) ? "customer" : (a === "T1" && b === "T2") || (a === "T2" && b === "T1") ? "peer" : null);
const WORTH: Record<Bond, number> = { customer: 3, peer: 2, provider: 1 };
/** Each network picks one way: customers before peers before providers, then the shortest. `drops` says who refuses a false origin. */
export function announce(origins: string[], drops: (net: string) => boolean): Record<string, string[]> {
  let best: Record<string, string[]> = Object.fromEntries(origins.map((o) => [o, [o]]));
  for (let round = 0; round < 12; round++) {
    const next: Record<string, string[]> = Object.fromEntries(origins.map((o) => [o, [o]]));
    for (const me of NETS) {
      if (origins.includes(me)) continue;
      const ways = NETS.flatMap((n) => {
        const b = bond(me, n), way = best[n];
        if (!b || !way || way.includes(me)) return [];
        // A network passes on what it learned from customers to all, and everything else only to its own customers.
        const learned = way.length > 1 ? bond(n, way[1]) : "customer";
        if (learned !== "customer" && b !== "provider") return [];
        if (way.at(-1) === "Liar" && drops(me)) return [];
        return [{ way: [me, ...way], worth: WORTH[b] }];
      });
      ways.sort((x, y) => y.worth - x.worth || x.way.length - y.way.length || x.way.join().localeCompare(y.way.join()));
      if (ways[0]) next[me] = ways[0].way;
    }
    if (JSON.stringify(next) === JSON.stringify(best)) break;
    best = next;
  }
  return best;
}
export type Lie = "none" | "same" | "exact";
/** Where does traffic for the shop end up? A more exact false prefix wins wherever it is known. */
export function whereTo(lie: Lie, check: "nobody" | "big" | "all"): Record<string, string[]> {
  const drops = (n: string) => check === "all" || (check === "big" && (n === "T1" || n === "T2"));
  if (lie === "none") return announce(["Shop"], drops);
  if (lie === "same") return announce(["Shop", "Liar"], drops);
  const right = announce(["Shop"], drops), wrong = announce(["Liar"], drops);
  // On each router the more exact entry is used, so every step has to be looked up again.
  const walk = (from: string): string[] => { const path = [from]; for (let at = from; at !== "Shop" && at !== "Liar" && path.length < 10; ) { const way = wrong[at] ?? right[at]; if (!way) break; path.push((at = way[1])); } return path; };
  return Object.fromEntries(NETS.map((n) => [n, n === "Shop" ? ["Shop"] : walk(n)]));
}

/* --------------------------------------------------------- tcp handshake */
export type Door = "open" | "closed" | "silent";
export type Missing = "none" | "syn" | "synack" | "ack";
export interface Step { from: 0 | 1; text: string; at: number; lost: boolean }
/** Opens a connection. A lost message is repeated after 1 s, then 2, 4 and so on, up to 6 times. */
export function openLine(door: Door, missing: Missing, rtt: number): { steps: Step[]; says: "connected" | "connection refused" | "timed out"; wait: number } {
  const steps: Step[] = [], half = rtt / 2;
  if (door === "silent") {
    let at = 0;
    for (let i = 0; i <= 6; i++) { steps.push({ from: 0, text: "SYN", at, lost: true }); at += 1000 * 2 ** i; }
    return { steps, says: "timed out", wait: at };
  }
  let at = 0;
  if (missing === "syn") { steps.push({ from: 0, text: "SYN", at, lost: true }); at = 1000; }
  steps.push({ from: 0, text: "SYN", at, lost: false });
  if (door === "closed") { steps.push({ from: 1, text: "RST", at: at + half, lost: false }); return { steps, says: "connection refused", wait: at + rtt }; }
  if (missing === "synack") { steps.push({ from: 1, text: "SYN-ACK", at: at + half, lost: true }, { from: 0, text: "SYN", at: at + 1000, lost: false }); at += 1000; }
  steps.push({ from: 1, text: "SYN-ACK", at: at + half, lost: false }, { from: 0, text: "ACK", at: at + rtt, lost: missing === "ack" }, { from: 0, text: "first data, with ACK", at: at + rtt, lost: false });
  return { steps, says: "connected", wait: at + rtt };
}

/* ---------------------------------------------------------- flow control */
export const TRIP = 0.04;
/** Five seconds of a download, one round trip at a time. The receiver says how much room it has, and the sender keeps to it. */
export function readerDay(s: { line: number; reads: number; room: number; pause: number }): { fill: number[]; window: number[]; speed: number; stopped: number } {
  const fill: number[] = [], window: number[] = [], kb = (mbit: number) => (mbit * 1000 * TRIP) / 8;
  let full = 0, got = 0;
  const n = Math.round(5 / TRIP);
  for (let i = 0; i < n; i++) {
    const t = i * TRIP, free = s.room - full;
    window.push(free);
    const sent = Math.min(free, kb(s.line));
    // The program reads while the data comes in, so what it takes makes room only for the next round.
    full += sent;
    const read = t >= 1 && t < 1 + s.pause ? 0 : Math.min(full, kb(s.reads));
    full -= read; got += read;
    fill.push(full);
  }
  return { fill, window, speed: (got * 8) / 1000 / 5, stopped: (window.filter((w) => w < 1).length / n) * 5 };
}

/* ---------------------------------------------------------- udp and quic */
export type Carrier = "tcp" | "udp" | "quic";
export const GAP = 20, WAY = 50, AGAIN = 120, CALLS = 100, STREAMS = 4;
/** A hundred packets, one every 20 ms. Returns how long after sending each one reaches the program, or null if never. */
export function deliver(how: Carrier, loss: number, seed: number): (number | null)[] {
  const r = rng(seed), arrive = range(CALLS).map((i) => ({ sent: i * GAP, lost: r() < loss })), out: (number | null)[] = [];
  const done = range(STREAMS).map(() => 0);
  arrive.forEach(({ sent, lost }, i) => {
    if (how === "udp") { out.push(lost ? null : WAY); return; }
    // In TCP everything stands in one line. QUIC has several, and only the one with the gap waits.
    const line = how === "tcp" ? 0 : i % STREAMS, here = sent + WAY + (lost ? AGAIN : 0);
    done[line] = Math.max(done[line], here);
    out.push(done[line] - sent);
  });
  return out;
}

/* -------------------------------------------------------- port forwarding */
export interface Way { shared: boolean; rule: boolean; fixed: boolean; runs: boolean; wall: boolean }
export const GATES = ["Your provider", "Rule in the router", "Address of the server", "Firewall of the server", "Program on port 443"];
/** A visitor wants to reach a server at home. The first gate that is shut decides what they see. */
export function visit(w: Way): { gate: number; sees: "the page" | "timed out" | "connection refused" } {
  const open = [!w.shared, w.rule, w.fixed, w.wall, w.runs], gate = open.indexOf(false);
  return { gate, sees: gate < 0 ? "the page" : gate === 4 ? "connection refused" : "timed out" };
}

/* -------------------------------------------------------------- firewalls */
export const PACKETS = {
  web: { say: "Laptop opens a website", from: "lan", to: "wan", answer: false, camera: false, wish: true },
  answer: { say: "The website answers", from: "wan", to: "lan", answer: true, camera: false, wish: true },
  stranger: { say: "A stranger knocks", from: "wan", to: "lan", answer: false, camera: false, wish: false },
  guest: { say: "A guest opens a website", from: "guests", to: "wan", answer: false, camera: false, wish: true },
  printer: { say: "A guest tries your printer", from: "guests", to: "lan", answer: false, camera: false, wish: false },
  camera: { say: "The camera calls abroad", from: "lan", to: "wan", answer: false, camera: true, wish: false },
} as const;
export type PacketName = keyof typeof PACKETS;
type Seen = (typeof PACKETS)[PacketName];
export interface WallRule { say: string; fits: (p: Seen) => boolean; allow: boolean }
export function ruleList(answers: boolean, early: boolean): WallRule[] {
  const camera: WallRule = { say: "from the camera to the internet: drop", fits: (p) => p.camera && p.to === "wan", allow: false };
  const home: WallRule = { say: "from home to the internet: accept", fits: (p) => p.from === "lan" && p.to === "wan", allow: true };
  return [...(answers ? [{ say: "answers to open connections: accept", fits: (p: Seen) => p.answer, allow: true }] : []), ...(early ? [camera, home] : [home, camera]), { say: "from guests to the internet: accept", fits: (p) => p.from === "guests" && p.to === "wan", allow: true }];
}
/** The first rule that fits decides. If none does, the last line counts. `rule` is -1 then. */
export function judge(rules: WallRule[], rest: boolean, p: PacketName): { allow: boolean; rule: number } {
  const rule = rules.findIndex((r) => r.fits(PACKETS[p]));
  return { rule, allow: rule < 0 ? rest : rules[rule].allow };
}

/* ----------------------------------------------------------- certificates */
export const CERTS = { one: ["shop.example"], star: ["*.shop.example"], both: ["shop.example", "*.shop.example"] } as const;
/** A star stands for exactly one part of a name. */
export const covers = (pattern: string, name: string): boolean => (pattern.startsWith("*.") ? name.split(".").slice(1).join(".") === pattern.slice(2) : pattern === name);
/** The browser checks the chain, the dates and the name. Renewal happens when a third of the life is left. */
export function inspect(s: { cert: keyof typeof CERTS; name: string; middle: boolean; day: number; life: number; renew: boolean }): { left: number; chain: number; fault: "none" | "chain" | "date" | "name" } {
  const step = Math.floor((s.life * 2) / 3), age = s.renew ? s.day % step : s.day, left = s.life - age;
  const fault = !s.middle ? "chain" : left <= 0 ? "date" : !CERTS[s.cert].some((c) => covers(c, s.name)) ? "name" : "none";
  return { left, chain: s.middle ? 3 : 1, fault };
}
