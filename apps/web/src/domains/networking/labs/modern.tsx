"use client";

import { Bench, C, Choice, LabButton, Slider, Toggle, Wide, useParams } from "@/labs/kit";
import { cn, fmt } from "@/lib/utils";
import { arrives, both, checks, fromMac, half, hears, inFull, kind6, parse6, PUBLIC, shorten, storm, table, trips, way, type Caller, type Fault, type Lan, type Tls } from "../lib/modern";
import { Ladder, TextBox, type Message } from "./parts";

const MAC = [0xa4, 0x83, 0xe7, 0x2b, 0x10, 0x5c];
const LUCK = [0x5d1c, 0x90e3, 0x7ab4, 0x26f8];
/** Eight groups, and which of them name the network. */
export function Ipv6() {
  const [p, set] = useParams({ text: "2001:0db8:0000:0042:0000:0000:0000:0017", prefix: 56, half: "typed" as string });
  const typed = parse6(p.text);
  const g = typed && (p.half === "typed" ? typed : [...typed.slice(0, 4), ...(p.half === "mac" ? fromMac(MAC) : LUCK)]);
  const short = g ? shorten(g) : "";
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4 rounded-lg bg-bench-deep p-4">
          {g ? <>
            <ol aria-label="The eight groups" className="grid grid-cols-4 gap-2 sm:grid-cols-8">{inFull(g).map((x, i) => <li key={i} className={cn("rounded-md py-3 text-center font-mono text-base", i * 16 < p.prefix ? "bg-goal text-bench" : i < 4 ? "bg-pos text-bench" : "bg-neg text-bench")}>{x}</li>)}</ol>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">{[["bg-goal", `from the provider, /${p.prefix}`], ...(p.prefix < 64 ? [["bg-pos", "yours to number networks"]] : []), ["bg-neg", "the device"]].map(([c, t]) => <li key={t} className="flex items-center gap-2"><span className={cn("size-3 rounded-sm", c)} />{t}</li>)}</ul>
            <p className="font-mono text-lg [overflow-wrap:anywhere]">{short}</p>
          </> : <p className="py-6 text-[#ff6b6b]">This is not an IPv6 address. It needs eight groups of up to four hex digits. “::” may stand once for a run of zeros.</p>}
        </div>
      }
      readout={[{ label: "Characters, short form", value: g ? short.length : "–", tone: "goal" }, { label: "Kind", value: g ? kind6(g) : "–" }, { label: "Networks for you", value: 2 ** (64 - p.prefix), tone: "pos" }]}
      say={p.half === "mac" ? "The MAC address a4:83:e7:2b:10:5c is easy to see in the second half. Every website could recognise this device in any network." : p.half === "random" ? "Phones and laptops draw a new random half from time to time, so that nobody can follow them." : "Leading zeros are left out, and the longest run of zero groups becomes “::”."}
    >
      <Wide><TextBox label="Address" value={p.text} max={45} wide onChange={(text) => set({ text, half: "typed" })} /></Wide>
      <Choice label="The provider gives you" value={String(p.prefix)} options={[["48", "/48"], ["56", "/56"], ["60", "/60"], ["64", "/64"]]} onChange={(v) => set({ prefix: Number(v) })} />
      <Choice label="The second half is" value={p.half} options={[["typed", "as typed"], ["mac", "made from the MAC"], ["random", "random"]]} onChange={(v) => set({ half: v })} />
      <Wide><div className="flex flex-wrap gap-2">{["::1", "fe80::1", "ff02::1", "fd12:3456::8", "2001:db8:0:0:1:0:0:1"].map((t) => <LabButton key={t} onClick={() => set({ text: t, half: "typed" })}><code className="text-xs">{t}</code></LabButton>)}</div></Wide>
    </Bench>
  );
}

const DEVICES = ["Office 1", "Camera 1", "Guest", "Office 2", "Camera 2", "Server"];
const TINT: Record<number, string> = { 10: C.goal, 20: C.pos, 30: C.neg };
const place = (i: number): [number, number] => [i < 3 ? 60 + i * 85 : 330 + (i - 3) * 85, 205];
/** Two switches, three separate networks on the same cables. */
export function Vlans() {
  const [p, set] = useParams({ vlans: "10,20,30,10,20,10", trunk: "10,20,30", router: false, from: 0, to: 3, cables: 1, tree: true });
  const net: Lan = { vlan: p.vlans.split(",").map(Number), trunk: p.trunk ? p.trunk.split(",").map(Number) : [], router: p.router };
  const heard = hears(net, p.from);
  const w = way(net, p.from, p.to);
  const times = storm(p.cables, p.tree, 20);
  const next = (i: number) => set({ vlans: net.vlan.map((v, j) => (j === i ? (v % 30) + 10 : v)).join(",") });
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 262" role="group" aria-label={`Two switches. ${DEVICES.map((d, i) => `${d} in VLAN ${net.vlan[i]}`).join(", ")}`} className="block h-auto w-full rounded-lg bg-bench-deep">
          {[0, 1].slice(0, p.cables).map((i) => <line key={i} x1={210} x2={350} y1={88 + i * 24} y2={88 + i * 24} stroke={i && p.tree ? C.line : C.ink} strokeWidth={5} strokeDasharray={i && p.tree ? "6 6" : undefined} />)}
          <text x={280} y={72} textAnchor="middle" fontSize={12} fill={C.soft}>{net.trunk.length ? `carries ${net.trunk.join(", ")}` : "carries nothing"}</text>
          {p.router && <><line x1={145} x2={145} y1={40} y2={84} stroke={C.ink} strokeWidth={3} /><rect x={100} y={12} width={90} height={30} rx={6} fill={C.raise} stroke={C.ink} /><text x={145} y={32} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>Router</text></>}
          {DEVICES.map((_, i) => <line key={i} x1={i < 3 ? 145 : 415} y1={112} x2={place(i)[0]} y2={182} stroke={TINT[net.vlan[i]]} strokeWidth={3} opacity={heard.includes(i) || i === p.from ? 1 : 0.35} />)}
          {[145, 415].map((x, i) => <g key={x}><rect x={x - 65} y={80} width={130} height={38} rx={6} fill={C.raise} stroke={C.ink} /><text x={x} y={104} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>Switch {i + 1}</text></g>)}
          {DEVICES.map((d, i) => { const [x, y] = place(i); return (
            <g key={d} role="button" tabIndex={0} aria-label={`${d}, VLAN ${net.vlan[i]}. Change it`} className="cursor-pointer" onClick={() => next(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); next(i); } }}>
              <rect x={x - 39} y={y - 24} width={78} height={48} rx={6} fill={C.bench} stroke={i === p.from ? C.ink : TINT[net.vlan[i]]} strokeWidth={i === p.from ? 4 : 2} />
              <text x={x} y={y - 4} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.ink}>{d}</text><text x={x} y={y + 14} textAnchor="middle" fontSize={12} fill={TINT[net.vlan[i]]}>VLAN {net.vlan[i]}</text>
              {heard.includes(i) && <circle cx={x + 34} cy={y - 20} r={6} fill={C.goal} />}
            </g>); })}
          <text x={10} y={252} fontSize={12} fill={C.soft}>Tap a device to move it to another VLAN. A green dot hears the call.</text>
        </svg>
      }
      readout={[{ label: "Hear a call to everybody", value: heard.length, tone: "goal" }, { label: `${DEVICES[p.from]} to ${DEVICES[p.to]}`, value: p.from === p.to ? "itself" : w === "direct" ? "direct" : w === "router" ? "through the router" : "no way", tone: w === "none" ? "neg" : "pos" }, { label: "One call reaches switch 2, times in 20 steps", value: times, tone: times > 1 ? "neg" : "goal" }]}
      say={times > 1 ? "Two cables make a circle. A call to everybody goes round and round, because an Ethernet frame has no counter that would stop it. Real networks break down within seconds." : w === "none" && net.vlan[p.from] === net.vlan[p.to] ? "Both are in the same VLAN, but the cable between the switches does not carry it. This is the most common mistake." : w === "router" ? "The router has a foot in both networks. It can also decide who may pass, and that is where the rules belong." : "Each VLAN behaves like a switch of its own, although all of them use the same cables."}
    >
      <Choice label="Who calls" value={String(p.from)} options={DEVICES.map((d, i) => [String(i), d] as const)} onChange={(v) => set({ from: Number(v) })} />
      <Choice label="Who is wanted" value={String(p.to)} options={DEVICES.map((d, i) => [String(i), d] as const)} onChange={(v) => set({ to: Number(v) })} />
      <Choice label="The cable between the switches carries" value={p.trunk} options={[["10,20,30", "10, 20 and 30"], ["10,20", "10 and 20"], ["10", "only 10"]]} onChange={(trunk) => set({ trunk })} />
      <Toggle label="A router between the VLANs" on={p.router} onChange={(router) => set({ router })} />
      <Choice label="Cables between the switches" value={String(p.cables)} options={[["1", "one"], ["2", "two"]]} onChange={(v) => set({ cables: Number(v) })} />
      <Toggle label="Spanning tree" on={p.tree} onChange={(tree) => set({ tree })} />
    </Bench>
  );
}

/** Many devices behind one address. */
export function Nat() {
  const [p, set] = useParams({ devices: 2, idle: 0, limit: 5, from: "server" as string, strict: true, forward: false });
  const t = table(p.devices, p.idle, p.limit);
  const r = arrives(t, p.from as Caller, p.strict, p.forward);
  const target = p.from === "web" ? `${PUBLIC}:443` : `${PUBLIC}:50000`;
  const items: Message[] = [
    { from: 0, to: 1, text: "192.168.1.10:50000 asks", tone: C.pos },
    { from: 1, to: 2, text: `${PUBLIC}:50000 asks`, note: "now with the router's address", tone: C.pos },
    { from: 2, to: 1, text: `to ${target}`, note: { server: "from the server that was asked", stranger: "from a stranger", web: "for your website" }[p.from], tone: C.neg },
    r.to ? { from: 1, to: 0, text: `to ${r.to}`, tone: C.goal } : { from: 1, to: 0, text: "dropped", lost: true },
  ];
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <Ladder who={["Home", "Router", "Internet"]} items={items} label="A question goes out and a packet comes back" />
          <div className="overflow-x-auto rounded-lg bg-bench-deep p-3"><table className="w-full text-left font-mono text-sm"><caption className="mb-2 text-left font-sans text-sm text-bench-soft">What the router remembers</caption><thead><tr className="text-bench-soft"><th className="pr-4 font-normal">inside</th><th className="pr-4 font-normal">outside port</th><th className="font-normal">quiet for</th></tr></thead><tbody>
            {t.slice(0, 5).map((e) => <tr key={e.inside}><td className="pr-4">{e.inside}:{e.port}</td><td className="pr-4 text-goal">{e.outside}</td><td>{e.age} min</td></tr>)}{!t.length && <tr><td colSpan={3} className="text-[#ff6b6b]">empty</td></tr>}</tbody></table>{t.length > 5 && <p className="mt-1 text-sm text-bench-soft">and {t.length - 5} more</p>}</div>
        </div>
      }
      readout={[{ label: "Entries in the table", value: t.length, tone: "pos" }, { label: "Addresses seen outside", value: 1 }, { label: "The packet from outside", value: r.to ? "gets in" : "is dropped", tone: r.to ? "goal" : "neg" }]}
      say={r.why}
    >
      <Choice label="What comes from outside" value={p.from} options={[["server", "The answer"], ["stranger", "A stranger, same port"], ["web", "A visitor, port 443"]]} onChange={(from) => set({ from })} />
      <Slider label="Devices at home that ask" min={1} max={20} step={1} value={p.devices} onChange={(devices) => set({ devices })} />
      <Slider label="Minutes without a packet" min={0} max={30} step={1} value={p.idle} onChange={(idle) => set({ idle })} />
      <Slider label="The router forgets after" min={1} max={30} step={1} value={p.limit} show={(v) => `${v} min`} onChange={(limit) => set({ limit })} />
      <Toggle label="Only the one who was asked may answer" on={p.strict} onChange={(strict) => set({ strict })} />
      <Toggle label="Rule: port 443 goes to 192.168.1.50" on={p.forward} onChange={(forward) => set({ forward })} />
    </Bench>
  );
}

const SAY: Record<Fault, string> = {
  none: "All four checks pass. Only now does the browser send anything that matters.",
  expired: "The certificate ran out. The site may be perfectly honest, and somebody forgot to renew it. This is the most common reason for a warning.",
  name: "The certificate is real, but made out to another name. Perhaps you reached the wrong server.",
  self: "Anybody can make a certificate with any name on it. Without a signature from somebody you trust, it proves nothing.",
  middle: "Somebody sits in between, and has made a certificate for your shop. Nobody trusted has signed it, so the attack is noticed.",
};
/** Keys for a secret talk, and the proof of who is on the other side. */
export function TlsBench() {
  const [p, set] = useParams({ version: "1.3" as string, again: false, rtt: 80, mine: 321, theirs: 1044, fault: "none" as string, ignore: false });
  const t = trips(p.version as Tls, p.again), n = t.line + t.keys + t.ask;
  const list = checks(p.fault as Fault), ok = list.every((c) => c.ok);
  const [a, b] = [half(p.mine), half(p.theirs)];
  const old = p.version === "1.2";
  const items: Message[] = [
    ...(t.line ? [{ from: 0, to: 1, text: "SYN" }, { from: 1, to: 0, text: "SYN-ACK", note: "the TCP line is open" }] : []),
    ...(t.keys === 2 ? [{ from: 0, to: 1, text: "Hello", tone: C.pos }, { from: 1, to: 0, text: "Hello, certificate", tone: C.pos }] : []),
    ...(t.keys ? [{ from: 0, to: 1, text: `my half: ${a}`, note: old ? undefined : "together with the hello", tone: C.pos }, { from: 1, to: 0, text: old ? "Finished" : `my half: ${b}, certificate`, note: "from here on, everything is encrypted", tone: C.pos }] : []),
    { from: 0, to: 1, text: t.keys ? "GET /" : "GET /, with a key from last time", tone: C.neg }, { from: 1, to: 0, text: "the page", tone: C.neg },
  ];
  const stopped = !ok && !p.ignore;
  return (
    <Bench p={p}
      stage={
        <div className="grid items-start gap-4 md:grid-cols-2">
          <Ladder who={["Browser", p.fault === "middle" ? "Somebody" : "Server"]} items={stopped && !p.again ? items.slice(0, -2) : items} label="Messages until the page arrives" />
          <div className="space-y-3 rounded-lg bg-bench-deep p-4">
            <p className="text-sm text-bench-soft">What the browser checks</p>
            <ul className="space-y-2 text-sm">{list.map((c) => <li key={c.what} className="flex gap-2"><b className={c.ok ? "text-goal" : "text-[#ff6b6b]"}>{c.ok ? "yes" : "no"}</b>{c.what}</li>)}</ul>
            <p className="border-t border-bench-line pt-3 text-sm text-bench-soft">What a listener on the way sees</p>
            <p className="font-mono text-sm">4, 2579, {a}, {b}</p>
          </div>
        </div>
      }
      readout={[{ label: "Round trips", value: n }, { label: "Wait for the page", value: `${n * p.rtt} ms`, tone: "pos" }, { label: "Key of the browser", value: both(b, p.mine), tone: "goal" }, { label: "Key of the other side", value: both(a, p.theirs), tone: "goal" }, { label: "Connection", value: ok ? "safe" : p.ignore ? "open to a stranger" : "stopped", tone: ok ? "goal" : "neg" }]}
      say={!ok && p.ignore ? (p.fault === "middle" ? "The keys are the same on both sides, and the line is encrypted. But the other side is the attacker, who reads everything and passes it on." : "The line is encrypted, but nobody has shown who is at the other end.") : SAY[p.fault as Fault]}
    >
      <Choice label="Version" value={p.version} options={[["1.2", "TLS 1.2"], ["1.3", "TLS 1.3"], ["quic", "TLS 1.3 in QUIC"]]} onChange={(version) => set({ version })} />
      <Toggle label="They have met before" on={p.again} onChange={(again) => set({ again })} />
      <Slider label="Round trip" min={5} max={300} step={5} value={p.rtt} show={(v) => `${v} ms`} onChange={(rtt) => set({ rtt })} />
      <Choice label="The certificate" value={p.fault} options={[["none", "is fine"], ["expired", "has run out"], ["name", "has another name"], ["self", "is home-made"], ["middle", "comes from an attacker"]]} onChange={(fault) => set({ fault })} />
      <Slider label="Secret number of the browser" min={2} max={1288} step={1} value={p.mine} onChange={(mine) => set({ mine })} />
      <Slider label="Secret number of the other side" min={2} max={1288} step={1} value={p.theirs} onChange={(theirs) => set({ theirs })} />
      <Toggle label="Click the warning away" on={p.ignore} onChange={(ignore) => set({ ignore })} />
      <p className="self-center text-sm text-bench-soft">{fmt(t.line, 0)} for the line, {t.keys} for the keys, 1 for the question</p>
    </Bench>
  );
}
