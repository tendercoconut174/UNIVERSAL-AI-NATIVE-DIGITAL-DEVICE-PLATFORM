"use client";

import { Bench, C, Choice, Curve, Dot, Note, Odds, Plot, Seg, Slider, Toggle, useParams } from "@/labs/kit";
import { fmt } from "@/lib/utils";
import { afterTheft, GENS, now, PAUSE, speed, twin, walk, weak, type Entry, type Gen, type Method } from "../lib/air";
import { Ladder, type Message } from "./parts";

const rate = (v: number) => (v >= 1000 ? `${fmt(v / 1000, 1)} Gb/s` : `${fmt(v, 0)} Mb/s`);
/** Four factors make the number on the box. */
export function Generations() {
  const [p, set] = useParams({ gen: "6" as string, mhz: 80, streams: 2, snr: 38 });
  const gen = p.gen as Gen;
  const s = speed(gen, p);
  const all = (Object.keys(GENS) as Gen[]).map((g) => ({ g, ...speed(g, p) }));
  const top = Math.max(1, ...all.map((x) => x.rate));
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4 rounded-lg bg-bench-deep p-4">
          <Odds items={all.map((x) => ({ name: GENS[x.g].name, p: x.rate / top, color: x.g === gen ? C.goal : C.line, note: rate(x.rate) }))} />
          <p className="font-mono text-sm [overflow-wrap:anywhere]">{s.level ? `${s.tones} tones × ${s.level.bits} bits × ${fmt(s.level.code)} × ${s.streams} streams ÷ ${s.time} µs = ${fmt(s.rate, 0)} Mb/s` : "The signal is too weak for any of them."}</p>
        </div>
      }
      readout={[{ label: "Link speed", value: rate(s.rate), tone: "goal" }, { label: "Modulation", value: s.level?.name ?? "none", tone: "pos" }, { label: "Width used", value: `${s.mhz} MHz` }, { label: "Streams used", value: s.streams }]}
      say={s.mhz < p.mhz || s.streams < p.streams ? `${GENS[gen].name} cannot use all of that: it ends at ${GENS[gen].mhz} MHz and ${GENS[gen].streams} streams.` : s.level && s.level.bits < GENS[gen].bits ? "The signal does not allow the finest modulation of this generation. A newer device would hardly be faster here." : "Everything this generation has is in use. That needs a device close to the access point."}
    >
      <Choice label="Generation" value={p.gen} options={(Object.keys(GENS) as Gen[]).map((g) => [g, `Wi-Fi ${g}`] as const)} onChange={(g) => set({ gen: g })} />
      <Choice label="Width of the channel" value={String(p.mhz)} options={["20", "40", "80", "160", "320"].map((v) => [v, v === "320" ? "320 MHz" : v] as const)} onChange={(v) => set({ mhz: Number(v) })} />
      <Slider label="Streams (antennas on both sides)" min={1} max={16} step={1} value={p.streams} onChange={(streams) => set({ streams })} />
      <Slider label="Signal above noise" min={3} max={50} step={1} value={p.snr} show={(v) => `${v} dB`} onChange={(snr) => set({ snr })} />
    </Bench>
  );
}

/** A phone call on the way from one access point to the next. */
export function Roaming() {
  const [p, set] = useParams({ search: -70, margin: 8, entry: "eap" as string, apart: 60, power: 17, seed: 2 });
  const w = walk(p);
  const line = now(w);
  const n = w.changes.length;
  const gap = n * PAUSE[p.entry as Entry];
  const bad = weak(w);
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, p.apart]} y={[-95, -25]} h={300} label={`Signal of two access points during a walk of ${p.apart} metres. The device changes ${n} times`} xLabel="metres walked" yLabel="dBm">
          <Seg a={[0, p.search]} b={[p.apart, p.search]} color={C.soft} dash="4 5" /><Note x={0.5} y={p.search} dy={-6} color={C.soft} size={12}>starts to look around</Note>
          <Curve pts={w.at.map((x, i) => [x, w.a[i]])} color={C.pos} width={1.5} /><Curve pts={w.at.map((x, i) => [x, w.b[i]])} color={C.neg} width={1.5} />
          <Curve pts={w.at.map((x, i) => [x, line[i]])} color={C.goal} width={4} opacity={0.75} />
          {w.changes.map((i) => <Dot key={i} x={w.at[i]} y={line[i]} r={7} color={C.ink} />)}
        </Plot>
      }
      readout={[{ label: "Changes", value: n, tone: "pos" }, { label: "Weakest signal", value: `${fmt(Math.min(...line), 0)} dBm`, tone: "neg" }, { label: "Seconds with a poor signal", value: fmt(bad, 1), tone: "neg" }, { label: "Silence in the call", value: `${gap} ms`, tone: gap > 150 ? "neg" : "goal" }]}
      say={n === 0 ? "The phone holds on to the first access point to the end, although it now stands next to the second. Such a device is called sticky." : n > 2 ? "The phone jumps back and forth, because both signals are about equal and it changes for every small gain." : "One change, some way behind the middle. The phone waits until the other one is clearly better."}
    >
      <Slider label="Looks around below" min={-90} max={-50} step={1} value={p.search} show={(v) => `${v} dBm`} onChange={(search) => set({ search })} />
      <Slider label="The new one must be better by" min={0} max={20} step={1} value={p.margin} show={(v) => `${v} dB`} onChange={(margin) => set({ margin })} />
      <Choice label="Getting in again" value={p.entry} options={[["eap", "Full login at work"], ["psk", "Shared password"], ["ft", "Prepared (802.11r)"]]} onChange={(entry) => set({ entry })} />
      <Slider label="Between the access points" min={20} max={100} step={5} value={p.apart} show={(v) => `${v} m`} onChange={(apart) => set({ apart })} />
      <Slider label="Power of the access points" min={5} max={23} step={1} value={p.power} show={(v) => `${v} dBm`} onChange={(power) => set({ power })} />
      <Slider label="Another walk" min={1} max={12} step={1} value={p.seed} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

const GETS = { none: "nothing", password: "a hash of the password", guess: "material for guessing", joins: "a visitor", safe: "nothing" };
/** One password for all, or one login for each. */
export function Enterprise() {
  const [p, set] = useParams({ method: "peap" as string, check: true, evil: false, devices: 60 });
  const m = p.method as Method;
  const got = p.evil ? twin(m, p.check) : "none";
  const stop = p.evil && got === "safe";
  const ap = p.evil ? "False AP" : "Access point";
  const items: Message[] = m === "psk"
    ? [{ from: 1, to: 0, text: "message 1", note: "a random number" }, { from: 0, to: 1, text: "message 2", note: "made with the shared password", tone: C.pos }, ...(p.evil ? [] : [{ from: 1, to: 0, text: "messages 3 and 4", tone: C.goal }])]
    : [
      { from: 1, to: 0, text: "Who are you?" }, { from: 0, to: 2, text: "somebody@firm.example", note: "the access point passes it on" },
      { from: 2, to: 0, text: "Here is my certificate", tone: C.pos },
      ...(stop ? [{ from: 0, to: 2, text: "I do not know you", lost: true }] : [
        { from: 0, to: 2, text: m === "tls" ? "Here is my certificate" : "In the tunnel: proof of my password", tone: C.pos },
        { from: 2, to: 1, text: p.evil ? "Let it in" : "Yes: network 10, key", tone: C.goal },
        { from: 1, to: 0, text: "the four messages follow", tone: C.goal }]),
    ];
  return (
    <Bench p={p}
      stage={<Ladder who={m === "psk" ? ["Laptop", ap] : ["Laptop", ap, p.evil ? "False server" : "Login server"]} items={items} label="How a laptop gets in" />}
      readout={[{ label: "To change after one theft", value: afterTheft(m, p.devices), tone: m === "psk" ? "neg" : "goal" }, { label: "The false one gets", value: GETS[got], tone: got === "none" || got === "safe" ? "goal" : "neg" }, { label: "The laptop is", value: stop || (p.evil && m === "psk") ? "not connected" : p.evil ? "in the wrong network" : "in" }]}
      say={!p.evil ? (m === "psk" ? "Everybody has the same password. If one laptop is stolen or one person leaves, all devices need a new one." : "Each person has a login of their own. The access point only passes messages on. The server decides, and also says into which VLAN the device goes.") : stop ? "The laptop asks for the certificate of the login server and sees that it is a false one. It stops before it has said anything of value." : got === "password" ? "The laptop did not look at the certificate. It proved its password to a stranger, who can now try out passwords at home." : got === "joins" ? "A certificate cannot be stolen this way. But the laptop is now in the attacker's network, and its traffic goes through there." : "A false access point does not know the password. But message 2 is enough to try out millions of them later."}
    >
      <Choice label="How to get in" value={p.method} options={[["psk", "One password for all"], ["peap", "Name and password"], ["tls", "A certificate for each device"]]} onChange={(method) => set({ method })} />
      <Slider label="Devices in the firm" min={5} max={500} step={5} value={p.devices} onChange={(devices) => set({ devices })} />
      <Toggle label="Check the server's certificate" on={p.check} onChange={(check) => set({ check })} />
      <Toggle label="A false access point with the same name" on={p.evil} onChange={(evil) => set({ evil })} />
    </Bench>
  );
}
