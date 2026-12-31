import assert from "node:assert/strict";
import { test } from "node:test";
import { bytesOf, commit, element, explains, hex, hmac, masterKey, P, power, proof, Q, sessionKey, sha1, sharedKey } from "../src/domains/networking/lib/crypto.ts";
import { broadcastOf, hostsIn, maskOf, networkOf, pickRoute, toNumber, toText } from "../src/domains/networking/lib/ip.ts";
import { cheapest, dhcpDay, dnsHour, megabits, nextHop, switching, tcpRound, tcpStart, travel, type Link } from "../src/domains/networking/lib/net.ts";
import { build, checksum, dataFine, headerFine } from "../src/domains/networking/lib/packet.ts";
import { airSlot, airStart, link, overlap, sameDraw, shares, toDbm, toMw } from "../src/domains/networking/lib/radio.ts";
import { COMMANDS, FAULTS, grep, run, stillPossible, writeLog, type Command, type Fault, type Story } from "../src/domains/networking/lib/repair.ts";
import { crc32, frame, join, KINDS, type FrameKind, type Setup } from "../src/domains/networking/lib/wifi.ts";

test("addresses: masks, limits and the longest prefix", () => {
  const ip = toNumber("192.168.10.77");
  assert.equal(toText(ip), "192.168.10.77");
  assert.equal(toText(maskOf(26)), "255.255.255.192");
  assert.deepEqual([networkOf(ip, 26), broadcastOf(ip, 26)].map(toText), ["192.168.10.64", "192.168.10.127"]);
  assert.deepEqual([hostsIn(24), hostsIn(30), hostsIn(31), maskOf(0)], [254, 2, 2, 0]);
  const table = [{ net: "0.0.0.0", prefix: 0, via: "out" }, { net: "10.0.0.0", prefix: 8, via: "a" }, { net: "10.1.0.0", prefix: 16, via: "b" }];
  assert.deepEqual(["10.1.2.3", "10.9.2.3", "8.8.8.8"].map((x) => pickRoute(table, x)!.via), ["b", "a", "out"]);
});

test("packets carry checksums that are right, and that show damage", () => {
  // The worked example of RFC 1071.
  assert.equal(checksum([0x00, 0x01, 0xf2, 0x03, 0xf4, 0xf5, 0xf6, 0xf7]), ~0xddf2 & 0xffff);
  for (const proto of ["tcp", "udp"] as const) for (const say of ["Hello", "Hello!"]) {
    const { bytes, fields } = build({ say, proto, port: 80, ttl: 64, from: "192.168.1.23", to: "203.0.113.80" });
    assert.equal(bytes.length, 14 + 20 + (proto === "tcp" ? 20 : 8) + say.length);
    assert.equal(fields.reduce((s, f) => s + f.size, 0), bytes.length);
    assert.ok(headerFine(bytes) && dataFine(bytes), `${proto} ${say}`);
    const hurt = [...bytes]; hurt[22] ^= 1; assert.ok(!headerFine(hurt));
    const bad = [...bytes]; bad[bad.length - 1] ^= 1; assert.ok(headerFine(bad) && !dataFine(bad));
  }
  // Empty data stays empty: no invented space byte, and the checks still hold.
  for (const proto of ["tcp", "udp"] as const) {
    const { bytes, fields } = build({ say: "", proto, port: 80, ttl: 64, from: "192.168.1.23", to: "203.0.113.80" });
    assert.equal(bytes.length, 14 + 20 + (proto === "tcp" ? 20 : 8));
    assert.equal(fields.at(-1)!.size, 0);
    assert.ok(headerFine(bytes) && dataFine(bytes), `${proto} empty`);
  }
});

test("Wi-Fi frames end with the usual check sum, and every kind can be built", () => {
  assert.equal(hex(crc32(bytesOf("123456789")).reverse()), "cbf43926");
  for (const k of Object.keys(KINDS) as FrameKind[]) { const f = frame(k, { retry: false, ssid: "Home", reason: 15 }); assert.equal(f.fields.reduce((s, x) => s + x.size, 0), f.bytes.length); assert.ok(f.fields.every((x) => !/undefined/.test(x.says))); }
  assert.equal(frame("beacon", { retry: false, ssid: "Home", reason: 1 }).bytes[0], 0x80);
  assert.equal(frame("ack", { retry: false, ssid: "", reason: 1 }).bytes.length, 14);
});

test("the switch learns senders and stops flooding", () => {
  const s = switching(6, 40, 1, false);
  assert.equal(s.sent[0].ports.length, 5);
  assert.ok(s.sent.slice(20).every((x) => x.known && x.ports.length === 1));
  assert.ok(switching(6, 40, 1, true).sent.every((x) => x.ports.length === 5));
});

const net: Link[] = [["A", "B", 1], ["B", "C", 1], ["A", "D", 5], ["D", "C", 1]].map(([a, b, cost]) => ({ a, b, cost }) as Link);
test("routers find the cheapest way, and stale tables lose packets", () => {
  assert.equal(cheapest(net, "A").get("C")!.cost, 2);
  assert.equal(nextHop(net, "A", "C"), "B");
  const cut = net.filter((l) => !(l.a === "B" && l.b === "C"));
  assert.deepEqual(travel(cut, () => cut, "A", "C"), { path: ["A", "D", "C"], end: "arrived" });
  assert.equal(travel(cut, () => net, "A", "C").end, "link down");
  assert.equal(travel(cut, (r) => (r === "B" ? cut : net), "A", "C").end, "too many steps");
});

test("tcp is held back by distance, loss and a small window", () => {
  const go = (o: object) => { const s = { rtt: 40, band: 100, loss: 0, room: 1000, queue: 50, ...o }; let t = tcpStart(1); for (let i = 0; i < 400; i++) t = tcpRound(t, s); return megabits(t); };
  const base = go({});
  assert.ok(base > 60 && base <= 100, `${base}`);
  assert.ok(go({ loss: 0.01 }) < base / 2);
  assert.ok(go({ room: 44 }) < 14 && go({ room: 44 }) > 11);
  assert.ok(go({ loss: 0.01, rtt: 160 }) < go({ loss: 0.01 }) / 2);
});

test("addresses run out when leases outlast the guests, and caches trade speed for being up to date", () => {
  assert.equal(dhcpDay({ pool: 50, perHour: 20, lease: 1, stay: 0.5 }).refused, 0);
  assert.ok(dhcpDay({ pool: 50, perHour: 20, lease: 24, stay: 0.5 }).refused > 100);
  assert.equal(dhcpDay({ pool: 50, perHour: 20, lease: 24, stay: 0.5 }).most, 50);
  const [short, long] = [dnsHour(60, 30, 1000), dnsHour(1800, 30, 1000)];
  assert.ok(long.hits > short.hits && long.ms < short.ms && long.wrongFor > short.wrongFor);
});

test("signal: 3 dB is half, and walls, distance and width cost", () => {
  assert.equal(Math.round(toDbm(100)), 20);
  assert.ok(Math.abs(toMw(17) - 50) < 0.2);
  const at = { band: "5" as const, metres: 5, walls: 0, power: 20, mhz: 80 };
  assert.ok(link(at).rate > 400);
  assert.ok(link({ ...at, walls: 3 }).rate < link(at).rate);
  assert.ok(Math.abs(link(at).snr - link({ ...at, mhz: 160 }).snr - 3.01) < 0.01);
  assert.equal(link({ ...at, metres: 60, walls: 5 }).rate, 0);
  assert.equal(overlap(1, 6, 20), 0);
  assert.ok(overlap(1, 3, 20) > 0);
  assert.deepEqual(shares([1, 6, 11], 20), [1, 1, 1]);
  assert.ok(shares([1, 3, 6], 20)[1] < shares([1, 1, 6], 20)[1]);
});

test("more stations collide more, and hidden ones much more", () => {
  const go = (n: number, w: number, hidden = false) => { let a = airStart(n, w, 2); for (let i = 0; i < 30000; i++) a = airSlot(a, w, hidden); return a; };
  const lost = (a: { fine: number; clashes: number }) => a.clashes / (a.clashes + a.fine);
  assert.equal(go(1, 16).clashes, 0);
  assert.ok(lost(go(20, 16)) > lost(go(4, 16)));
  assert.ok(lost(go(20, 256)) < lost(go(20, 16)));
  assert.ok(lost(go(2, 16, true)) > 3 * lost(go(2, 16)));
  assert.ok(Math.abs(sameDraw(1, 16) - 1 / 16) < 1e-12);
});

test("the password arithmetic matches the published examples", () => {
  assert.equal(hex(sha1(bytesOf("abc"))), "a9993e364706816aba3e25717850c26c9cd0d89d");
  assert.equal(hex(hmac(bytesOf("Jefe"))(bytesOf("what do ya want for nothing?"))), "effcdf6ae5eb2fa2d27416d5f184df9c259a7c79");
  // IEEE 802.11i, annex H.
  assert.equal(hex(masterKey("password", "IEEE")), "f42c6fc52df0ebef9ebb4b90b38a5f902e83fe1b135a70e23aed762e9710a12e");
  assert.equal(hex(masterKey("ThisIsAPassword", "ThisIsASSID")), "0dc0d6eb90555ed6419756b9a15ec3e3209b63df707dd508d14581f8982721af");
});

test("both sides of the handshake get the same key, and a wrong password a wrong proof", () => {
  const [ma, mb, na, nb] = [[1, 2, 3, 4, 5, 6], [6, 5, 4, 3, 2, 1], Array(32).fill(7), Array(32).fill(9)];
  const k = masterKey("correct horse", "Home");
  const s = sessionKey(k, ma, mb, na, nb);
  assert.deepEqual(s, sessionKey(k, mb, ma, nb, na));
  assert.notDeepEqual(proof(s, [1]), proof(sessionKey(masterKey("correct hose", "Home"), ma, mb, na, nb), [1]));
  assert.equal(s.length, 48);
});

test("SAE: same password, same key; and what was overheard fits every password", () => {
  const prime = (n: number) => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  assert.ok(prime(P) && prime(Q) && P === 2 * Q + 1);
  const e = element("correct horse", "ab");
  assert.equal(power(e, Q), 1);
  const [a, b] = [commit(e, 321, 77), commit(e, 900, 1200)];
  assert.equal(sharedKey(e, 321, b), sharedKey(e, 900, a));
  const w = element("wrong", "ab");
  assert.notEqual(sharedKey(w, 900, a), sharedKey(e, 900, a));
  for (const guess of ["wrong", "12345678", "correct horse"]) assert.notEqual(explains(element(guess, "ab"), a), null);
  assert.equal(explains(e, a), 77);
});

test("two configurations meet, or fail at the right step", () => {
  const ok: Setup = { apName: "Home", myName: "Home", samePass: true, apKey: "WPA-PSK", myKey: "WPA-PSK", apMfp: 1, myMfp: 1, band: "g", only24: false };
  assert.equal(join(ok).stage, 3);
  const stage = (s: Partial<Setup>) => join({ ...ok, ...s }).stage;
  assert.deepEqual([stage({ myName: "home" }), stage({ band: "a", only24: true }), stage({ apKey: "SAE" }), stage({ apMfp: 2, myMfp: 0 }), stage({ samePass: false })], [0, 0, 1, 1, 2]);
  assert.match(join({ ...ok, apKey: "both", myKey: "both" }).why, /with SAE/);
  assert.match(join({ ...ok, apKey: "both", myKey: "both", myMfp: 0 }).why, /with WPA-PSK/);
  assert.equal(stage({ apKey: "SAE", myKey: "SAE", apMfp: 0, myMfp: 0 }), 1);
});

test("every story leaves its trace in the log, and every fault can be told apart", () => {
  for (const [s, word] of [["password", "mismatch"], ["range", "acknowledge"], ["sleep", "inactivity"]] as [Story, string][]) for (const seed of [1, 2, 3]) {
    const { lines, who } = writeLog(s, seed);
    assert.ok(grep(lines, word).length >= 3 && grep(lines, word).every((l) => l.includes(who)), s);
  }
  assert.equal(grep(writeLog("fine", 1).lines, "mismatch").length, 0);
  const all = Object.keys(COMMANDS) as Command[];
  for (const f of Object.keys(FAULTS) as Fault[]) assert.deepEqual(stillPossible(f, all), [f]);
  assert.ok(all.every((c) => run("none", c).ok));
});
