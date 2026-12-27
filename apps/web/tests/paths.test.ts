import assert from "node:assert/strict";
import { test } from "node:test";
import { askAround, CABLES, copies, covers, deliver, inspect, judge, knock, NETS, newsTimes, openLine, outage, PACKETS, readerDay, ruleList, spanningTree, tripAt, visit, whereTo, type PacketName } from "../src/domains/networking/lib/paths.ts";
import type { Link } from "../src/domains/networking/lib/net.ts";

/* The labs of "Networking fundamentals", checked against what the lessons say about them. */

const NET: Link[] = ([["A", "B", 2], ["A", "C", 4], ["B", "D", 3], ["C", "D", 2], ["B", "E", 7], ["C", "F", 7], ["D", "E", 3], ["D", "F", 3], ["E", "G", 2], ["F", "G", 1]] as const).map(([a, b, cost]) => ({ a, b, cost }));

test("ports: the right program answers, and a firewall is silent", () => {
  assert.equal(knock(443, "tcp", "other", true).program, "nginx");
  assert.equal(knock(53, "tcp", "other", false).says, "refused");
  assert.equal(knock(5432, "tcp", "other", false).says, "refused");
  assert.equal(knock(5432, "tcp", "same", false).program, "postgres");
  assert.equal(knock(22, "tcp", "other", true).says, "silence");
});

test("arp: far addresses go to the router, and a false answer wins unless it is checked", () => {
  assert.equal(askAround({ far: false, known: false, liar: false, guard: false }).envelope, 1);
  assert.equal(askAround({ far: true, known: false, liar: false, guard: false }).envelope, 2);
  assert.deepEqual(askAround({ far: true, known: false, liar: true, guard: false }).readers, [3, 2]);
  assert.equal(askAround({ far: true, known: false, liar: true, guard: true }).envelope, 2);
  assert.equal(askAround({ far: true, known: true, liar: false, guard: false }).calls, 0);
});

test("spanning tree: no circle, every switch reached, and a spare cable takes over", () => {
  for (const cut of ["none", ...CABLES.map((c) => c.join("-"))]) for (const root of ["A", "B", "C", "D", "E"]) {
    const cables = CABLES.filter((c) => c.join("-") !== cut), t = spanningTree(cables, root);
    assert.equal(Object.keys(t.steps).length, 5);
    assert.equal(t.open.length, 4);
    assert.equal(copies(t.open, "A", 10)[9], 0);
  }
  assert.equal(copies(CABLES, "A", 10)[9], 58);
  assert.ok(spanningTree(CABLES.filter((c) => c.join() !== "A,C"), "A").open.some((c) => c.join() === "B,C"));
});

test("ospf: circles while the news travels, then a new way", () => {
  assert.equal(tripAt(NET, "F-G", "cable", 70, "A", "G").end, "too many steps");
  assert.deepEqual(tripAt(NET, "F-G", "cable", 80, "A", "G").path, ["A", "B", "D", "E", "G"]);
  assert.deepEqual([outage(NET, "F-G", "cable", "A", "G"), outage(NET, "F-G", "bfd", "A", "G"), outage(NET, "F-G", "hello", "A", "G")], [80, 220, 40070]);
  assert.equal(Object.keys(newsTimes(NET, "F-G", "cable")).length, 7);
});

test("bgp: who is fooled, and who stops the lie", () => {
  const fooled = (...a: Parameters<typeof whereTo>) => { const w = whereTo(...a); return NETS.filter((n) => n !== "Shop" && n !== "Liar" && w[n].at(-1) === "Liar"); };
  assert.deepEqual(whereTo("none", "nobody").You, ["You", "P1", "T1", "T2", "P3", "Shop"]);
  assert.deepEqual(fooled("same", "nobody"), ["You", "P1", "P2", "T1"]);
  assert.equal(fooled("exact", "nobody").length, 7);
  assert.deepEqual(fooled("exact", "big"), ["P2"]);
  assert.deepEqual([fooled("same", "all"), fooled("exact", "all")], [[], []]);
});

test("the handshake: one round trip, a second for a lost SYN, 127 seconds of silence", () => {
  assert.deepEqual([openLine("open", "none", 80).wait, openLine("open", "syn", 80).wait, openLine("open", "ack", 80).wait], [80, 1080, 80]);
  assert.equal(openLine("closed", "none", 80).says, "connection refused");
  const silent = openLine("silent", "none", 80);
  assert.deepEqual([silent.says, silent.wait, silent.steps.length], ["timed out", 127000, 7]);
});

test("flow control: the smallest of line, reader and room sets the speed", () => {
  const speed = (reads: number, room: number, pause = 0) => Math.round(readerDay({ line: 100, reads, room, pause }).speed);
  assert.deepEqual([speed(200, 256), speed(200, 1024), speed(40, 256), speed(200, 64)], [51, 100, 40, 13]);
  const r = readerDay({ line: 100, reads: 200, room: 256, pause: 2 });
  assert.ok(Math.abs(r.stopped - 2) < 0.1 && Math.max(...r.fill) <= 256);
});

test("udp loses, tcp holds up, quic holds up only its own stream", () => {
  const inTime = (how: "tcp" | "udp" | "quic", wait = 100) => deliver(how, 0.05, 2).filter((v) => v !== null && v <= wait).length;
  assert.deepEqual([inTime("tcp"), inTime("udp"), inTime("quic"), inTime("tcp", 180)], [73, 93, 93, 100]);
  // The lesson's example: the second of four packets is lost.
  for (const seed of [1, 2, 3]) { const lost = deliver("udp", 0.1, seed), tcp = deliver("tcp", 0.1, seed); lost.forEach((v, i) => assert.ok(v !== null || tcp[i] === 170)); }
});

test("port forwarding: the first shut gate decides", () => {
  const all = { shared: false, rule: true, fixed: true, runs: true, wall: true };
  assert.equal(visit(all).sees, "the page");
  assert.equal(visit({ ...all, runs: false }).sees, "connection refused");
  for (const k of ["rule", "fixed", "wall"]) assert.equal(visit({ ...all, [k]: false }).sees, "timed out");
  assert.equal(visit({ ...all, shared: true }).gate, 0);
});

test("firewalls: order and default decide", () => {
  const right = (rest: boolean, answers: boolean, early: boolean) => (Object.keys(PACKETS) as PacketName[]).filter((k) => judge(ruleList(answers, early), rest, k).allow === PACKETS[k].wish).length;
  assert.deepEqual([right(false, true, false), right(false, true, true), right(true, true, true), right(false, false, true)], [5, 6, 4, 5]);
});

test("certificates: chain, date and name", () => {
  const ok = { cert: "one", name: "shop.example", middle: true, day: 10, life: 90, renew: false } as const;
  assert.deepEqual([inspect(ok).fault, inspect(ok).left], ["none", 80]);
  assert.equal(inspect({ ...ok, name: "www.shop.example" }).fault, "name");
  assert.equal(inspect({ ...ok, middle: false }).fault, "chain");
  assert.deepEqual([inspect({ ...ok, day: 100 }).fault, inspect({ ...ok, day: 100, renew: true }).left], ["date", 50]);
  assert.deepEqual(["shop.example", "www.shop.example", "eu.www.shop.example"].map((n) => covers("*.shop.example", n)), [false, true, false]);
  for (let day = 0; day < 400; day++) assert.equal(inspect({ ...ok, day, renew: true }).fault, "none");
});
