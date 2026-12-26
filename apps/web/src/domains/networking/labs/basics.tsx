"use client";

import { useState } from "react";
import { Scissors } from "lucide-react";
import { Bench, C, Choice, LabButton, Slider, Toggle, Transport, Trend, Wide, useParams, useReducedMotion, useSim, useTicker } from "@/labs/kit";
import { range } from "@/lib/num";
import { cn, fmt } from "@/lib/utils";
import { broadcastOf, hostsIn, maskOf, networkOf, sameNetwork, toNumber, toText, validIp } from "../lib/ip";
import { cheapest, dhcpDay, DNS_STEPS, dnsHour, megabits, nameOf, NEAR, nextHop, pipe, switching, tcpRound, tcpStart, travel, type Link } from "../lib/net";
import { build, dataFine, headerFine } from "../lib/packet";
import { Bytes, Ladder, TextBox, type Message } from "./parts";

export function Packets() {
  const [p, set] = useParams({ say: "GET /", proto: "tcp" as string, ttl: 64, hurt: -1 });
  const made = build({ say: p.say || " ", proto: p.proto as "tcp" | "udp", port: p.proto === "tcp" ? 80 : 53, ttl: p.ttl, from: "192.168.1.23", to: "203.0.113.80" });
  const size = made.bytes.length;
  const at = Math.min(p.hurt, size - 1);
  const bytes = at < 0 ? made.bytes : made.bytes.map((b, i) => (i === at ? b ^ 1 : b));
  const data = size - made.fields.at(-1)!.at;
  const [head, body] = [headerFine(bytes), dataFine(bytes)];
  return (
    <Bench p={p}
      stage={<Bytes p={{ ...made, bytes }} names={["Ethernet: the next stop", "IP: the final destination", `${p.proto.toUpperCase()}: the program`, "Data"]} hurt={at} />}
      readout={[{ label: "Bytes in total", value: size }, { label: "Bytes of data", value: data }, { label: "Share that is wrapping", value: `${fmt((100 * (size - data)) / size, 0)}%`, tone: "pos" }, { label: "IP check", value: head ? "fine" : "damaged", tone: head ? "goal" : "neg" }, { label: "Data check", value: body ? "fine" : "damaged", tone: body ? "goal" : "neg" }]}
      say={at >= 0 ? `One bit of byte ${at} was flipped on the way. ${!head ? "The next router works out the sum again, sees the damage and throws the packet away." : !body ? "Routers do not notice, because they only check the IP header. The receiver does." : "Neither of these two sums covers the Ethernet header. The check at the end of the frame, which is not shown here, would catch it."}` : "Tap any group of bytes to see what it means."}
    >
      <TextBox wide label="What the program says" value={p.say} max={60} onChange={(say) => set({ say })} />
      <Choice label="Sent with" value={p.proto} options={[["tcp", "TCP"], ["udp", "UDP"]]} onChange={(proto) => set({ proto })} />
      <Slider label="Routers it may still pass" min={1} max={255} step={1} value={p.ttl} onChange={(ttl) => set({ ttl })} />
      <Wide><Slider label="Flip one bit in byte" min={-1} max={size - 1} step={1} value={at} show={(v) => (v < 0 ? "none" : String(v))} onChange={(hurt) => set({ hurt })} /></Wide>
    </Bench>
  );
}

export function Addresses() {
  const [p, set] = useParams({ ip: "192.168.10.77", prefix: 26, other: 130 });
  const fine = validIp(p.ip);
  const ip = fine ? toNumber(p.ip) : 0;
  const [net, last] = [networkOf(ip, p.prefix), broadcastOf(ip, p.prefix)];
  const other = ((ip & 0xffffff00) | p.other) >>> 0;
  const together = sameNetwork(ip, other, p.prefix);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4 rounded-lg bg-bench-deep p-4">
          {([["Address", ip], ["Mask", maskOf(p.prefix)], ["Network", net]] as const).map(([name, v]) => (
            <div key={name}>
              <p className="mb-1.5 text-sm"><span className="text-bench-soft">{name}</span> <b className="ml-1 font-mono">{toText(v)}</b></p>
              <div className="flex flex-wrap gap-x-2 gap-y-1.5">
                {range(4).map((o) => <span key={o} className="flex gap-px">{range(8).map((b) => { const i = o * 8 + b; const on = (v >>> (31 - i)) & 1; const cls = cn("flex h-8 w-[1.05rem] items-center justify-center rounded-xs font-mono text-xs sm:w-5", i < p.prefix ? (on ? "bg-pos text-bench" : "bg-pos/30") : on ? "bg-neg text-bench" : "bg-neg/25"); return name === "Address" ? <button key={b} type="button" aria-label={`Bit ${i + 1}, now ${on}`} onClick={() => set({ ip: toText((ip ^ (2 ** (31 - i))) >>> 0) })} className={cls}>{on}</button> : <span key={b} className={cls}>{on}</span>; })}</span>)}
              </div>
            </div>
          ))}
        </div>
      }
      readout={[{ label: "First to last", value: <span className="text-base">{toText(net)} – {toText(last)}</span> }, { label: "Room for devices", value: hostsIn(p.prefix).toLocaleString("en"), tone: "neg" }, { label: `Reaches ${toText(other)}`, value: together ? "directly" : "through a router", tone: together ? "goal" : "pos" }]}
      say={!fine ? "An address has four numbers from 0 to 255, with dots between them." : together ? "The orange bits of both addresses are the same. They are neighbours, so the frame goes straight there." : "The orange bits differ. The computer does not even try: it hands the packet to its router."}
    >
      <TextBox label="Address" value={p.ip} max={15} onChange={(v) => set({ ip: v })} />
      <Slider label="Bits that name the network" min={8} max={30} step={1} value={p.prefix} show={(v) => `/${v}`} onChange={(prefix) => set({ prefix })} />
      <Wide><Slider label="Last number of the other device" min={1} max={254} step={1} value={p.other} onChange={(o) => set({ other: o })} /></Wide>
    </Bench>
  );
}

const DEVICE = ["Laptop", "Printer", "TV", "Phone", "Server", "Camera"];
export function Switching() {
  const [p, set] = useParams({ n: 1, seed: 3, hub: false });
  const { sent, table } = switching(6, p.n, p.seed, p.hub);
  const now = sent.at(-1);
  const extra = sent.reduce((s, x) => s + x.ports.length - 1, 0);
  const at = (i: number): [number, number] => [70 + (i % 3) * 210, i < 3 ? 44 : 256];
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 300" role="img" aria-label={now ? `${DEVICE[now.from]} sends to ${DEVICE[now.to]}. The frame leaves through ${now.ports.length} ports.` : "Nothing sent yet"} className="block h-auto w-full rounded-lg bg-bench-deep">
          {range(6).map((i) => { const [x, y] = at(i); const mx = 190 + (i % 3) * 90; const my = i < 3 ? 128 : 172; const from = now?.from === i; const gets = now?.ports.includes(i); return (
            <g key={i}>
              <line x1={x} y1={y} x2={mx} y2={my} stroke={from ? C.goal : gets ? (now!.to === i ? C.pos : C.neg) : C.line} strokeWidth={from || gets ? 4 : 2} strokeDasharray={gets && now!.to !== i ? "6 5" : undefined} />
              <rect x={x - 48} y={y - 18} width={96} height={36} rx={7} fill={from ? C.goal : gets && now!.to === i ? C.pos : C.raise} /><text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={600} fill={from || (gets && now!.to === i) ? C.bench : C.ink}>{DEVICE[i]}</text>
            </g>); })}
          <rect x={160} y={126} width={240} height={48} rx={8} fill={C.raise} stroke={C.soft} /><text x={280} y={155} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.ink}>{p.hub ? "Hub" : "Switch"}</text>
        </svg>
      }
      readout={[{ label: "Frames sent", value: p.n }, { label: "Places it knows", value: p.hub ? 0 : table.length, tone: "goal" }, { label: "Needless copies", value: extra, tone: "neg" }]}
      say={!now ? "Send a frame." : now.known ? `The switch has seen ${DEVICE[now.to]} before, so the frame leaves through one port only.` : p.hub ? "A hub remembers nothing. Everybody gets a copy, every time." : `It does not know yet where ${DEVICE[now.to]} is. It sends the frame to everybody, and notes that ${DEVICE[now.from]} is at port ${now.from + 1}.`}
    >
      <Wide><p className="text-sm"><span className="text-bench-soft">Its table: </span>{!p.hub && table.length ? table.map((i) => `${DEVICE[i]} at port ${i + 1}`).join(", ") : "empty"}</p></Wide>
      <Slider label="Frames so far" min={0} max={30} step={1} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Another conversation" min={1} max={9} step={1} value={p.seed} onChange={(seed) => set({ seed })} />
      <Toggle label="Use an old hub instead" on={p.hub} onChange={(hub) => set({ hub })} />
    </Bench>
  );
}

const NET: Link[] = ([["A", "B", 2], ["A", "C", 4], ["B", "D", 3], ["C", "D", 2], ["B", "E", 7], ["C", "F", 7], ["D", "E", 3], ["D", "F", 3], ["E", "G", 2], ["F", "G", 1]] as const).map(([a, b, cost]) => ({ a, b, cost }));
const PLACE: Record<string, [number, number]> = { A: [50, 150], B: [170, 60], C: [170, 240], D: [280, 150], E: [400, 60], F: [400, 240], G: [510, 150] };
const TOLD = { all: () => true, ends: (r: string, cut: Link) => cut.a === r || cut.b === r, none: () => false } as const;

function Net({ cut, path, end, onCut, live }: { cut: string[]; path: string[]; end: string; onCut: (l: string) => void; live?: boolean }) {
  const calm = useReducedMotion();
  const steps = path.slice(1).map((b, i) => [path[i], b]);
  const used = (l: Link) => steps.some(([a, b]) => (a === l.a && b === l.b) || (a === l.b && b === l.a));
  const way = "M" + path.slice(0, 14).map((r) => PLACE[r].join(" ")).join("L");
  return (
    <svg viewBox="0 0 560 300" role="group" aria-label={`Seven routers. The packet goes ${path.join(", ")}`} className="block h-auto w-full rounded-lg bg-bench-deep">
      {NET.map((l) => { const [[x1, y1], [x2, y2]] = [PLACE[l.a], PLACE[l.b]]; const off = cut.includes(nameOf(l)); const on = !off && used(l); const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2]; return (
        <g key={nameOf(l)} role="button" tabIndex={0} aria-pressed={off} aria-label={`Link ${l.a} to ${l.b}, cost ${l.cost}${off ? ", cut" : ""}`} onClick={() => onCut(nameOf(l))} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onCut(nameOf(l)); } }} className="cursor-pointer">
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={26} />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={off ? "#ff6b6b" : on ? C.goal : C.soft} strokeWidth={on ? 5 : 2.5} strokeDasharray={off ? "3 9" : undefined} />
          <circle cx={mx} cy={my} r={12} fill={C.bench} stroke={off ? "#ff6b6b" : on ? C.goal : C.line} /><text x={mx} y={my + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={off ? "#ff6b6b" : C.ink}>{off ? "×" : l.cost}</text>
        </g>); })}
      {Object.entries(PLACE).map(([r, [x, y]]) => <g key={r}><circle cx={x} cy={y} r={19} fill={r === path[0] || r === path.at(-1) ? C.goal : path.includes(r) ? C.ink : C.raise} stroke={C.bench} strokeWidth={3} /><text x={x} y={y + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={path.includes(r) ? C.bench : C.ink}>{r}</text></g>)}
      {live && !calm && path.length > 1 && <circle key={way + end} r={8} fill={C.pos} stroke={C.bench} strokeWidth={2}><animateMotion dur={`${Math.min(7, path.length * 0.55)}s`} repeatCount="indefinite" path={way} /></circle>}
    </svg>
  );
}
const listed = (s: string) => s.split(",").filter(Boolean);
const flip = (cut: string[], l: string) => (cut.includes(l) ? cut.filter((x) => x !== l) : [...cut, l]).join(",");
export function Routes() {
  const [p, set] = useParams({ cut: "", told: "all" as string, to: "G" as string });
  const cut = listed(p.cut);
  const real = NET.filter((l) => !cut.includes(nameOf(l)));
  const believes = (r: string) => NET.filter((l) => !cut.includes(nameOf(l)) || !TOLD[p.told as keyof typeof TOLD](r, l));
  const trip = travel(real, believes, "A", p.to);
  const cost = trip.end === "arrived" ? trip.path.slice(1).reduce((s, b, i) => s + real.find((l) => (l.a === trip.path[i] && l.b === b) || (l.b === trip.path[i] && l.a === b))!.cost, 0) : null;
  const best = cheapest(real, "A").get(p.to)?.cost;
  return (
    <Bench p={p}
      stage={<Net cut={cut} path={trip.path} end={trip.end} live onCut={(l) => set({ cut: flip(cut, l) })} />}
      readout={[{ label: "The packet", value: trip.end === "arrived" ? "arrives" : trip.end === "too many steps" ? "goes in circles" : "is lost", tone: trip.end === "arrived" ? "goal" : "neg" }, { label: "Cost of its way", value: cost ?? "–" }, { label: "Cheapest way there is", value: best ?? "none", tone: "goal" }, { label: "Routers passed", value: trip.path.length - 1 }]}
      say={trip.end === "arrived" ? `It takes ${trip.path.join(" → ")}. No router knows this whole way. Each one only knows the next step.` : trip.end === "too many steps" ? "Two routers each think that the other one is closer. Only the packet's time to live ends the game." : trip.end === "link down" ? `Router ${trip.path.at(-1)} still believes in a link that is gone.` : "There is no way left."}
    >
      <Wide><p className="text-sm"><span className="text-bench-soft">Table of router A: </span><span className="font-mono">{["B", "C", "D", "E", "F", "G"].map((t) => `${t}→${nextHop(believes("A"), "A", t) ?? "–"}`).join("  ")}</span></p></Wide>
      <Choice label="Who has heard about the cuts" value={p.told} options={[["all", "All routers"], ["ends", "Only the two next to it"], ["none", "Nobody yet"]]} onChange={(told) => set({ told })} />
      <Choice label="From A to" value={p.to} options={[["D", "D"], ["E", "E"], ["F", "F"], ["G", "G"]]} onChange={(to) => set({ to })} />
      <Wide><div className="flex flex-wrap items-center gap-3"><span className="text-sm text-bench-soft">Tap a link to cut it.</span>{cut.length > 0 && <LabButton onClick={() => set({ cut: "" })}><Scissors /> Repair all links</LabButton>}</div></Wide>
    </Bench>
  );
}
/** On the front page of the domain. */
export function CutTheNet() {
  const [cut, setCut] = useState<string[]>([]);
  const real = NET.filter((l) => !cut.includes(nameOf(l)));
  const trip = travel(real, () => real, "A", "G");
  return (
    <div className="space-y-4">
      <Net cut={cut} path={trip.path} end={trip.end} live onCut={(l) => setCut(listed(flip(cut, l)))} />
      <div className="flex flex-wrap items-center gap-4"><p className="min-h-6 flex-1" aria-live="polite">{trip.end === "arrived" ? <>It goes {trip.path.join(" → ")}, at a cost of <b className="text-goal">{cheapest(real, "A").get("G")!.cost}</b>.</> : "You did it: there is no way left from A to G."}</p>{cut.length > 0 && <LabButton onClick={() => setCut([])}>Repair all</LabButton>}</div>
    </div>
  );
}

export function Tcp() {
  const [p, set] = useParams({ rtt: 40, band: 100, loss: 0, room: 1000, queue: 50, playing: false });
  const s = { rtt: p.rtt, band: p.band, loss: p.loss / 100, room: p.room, queue: p.queue };
  const [o, step, restart] = useSim([p.rtt, p.band, p.loss, p.room, p.queue].join("|"), () => tcpStart(1));
  const go = (n: number) => step((t) => { let x = t; for (let i = 0; i < n; i++) x = tcpRound(x, s); return x; });
  const full = o.t > 60;
  useTicker(p.playing && !full, () => go(1), 14);
  const last = o.log.at(-1);
  const speed = megabits(o);
  const items: Message[] = last ? [{ from: 0, to: 1, text: `${last.sent} segments`, tone: C.pos, note: last.lost ? `${last.lost} of them lost` : "all arrive" }, { from: 1, to: 0, text: last.lost ? "some are missing" : "all received", note: last.lost ? "the sender halves its window" : "the sender may send more" }] : [{ from: 0, to: 1, text: "10 segments to begin with", tone: C.pos }];
  return (
    <Bench p={p} steps={o.log.length}
      stage={<div className="grid gap-4 lg:grid-cols-2"><Ladder who={["Sender", "Receiver"]} items={items} label="The latest round trip" /><Trend series={[{ v: o.log.map((x) => x.cwnd), color: C.goal, name: "segments per round trip" }, { v: o.log.map(() => pipe(s)), color: C.neg, name: "what the line holds" }]} label="Size of the window over time" h={240} w={420} xName="round trips" /></div>}
      readout={[{ label: "Megabits per second", value: o.t ? fmt(speed, 1) : "–", tone: "goal" }, { label: "Share of the line used", value: o.t ? `${fmt((100 * speed) / p.band, 0)}%` : "–" }, { label: "Sent again", value: o.again, tone: "pos" }, { label: "Seconds", value: fmt(o.t, 1) }]}
      say={!last ? "Press Send and watch the window grow." : p.room < pipe(s) * 0.6 && p.loss === 0 ? "The receiver has too little room. The sender waits for permission most of the time, however fast the line is." : p.loss > 0 ? "Each loss looks like a traffic jam to the sender, so it halves its speed. Then it climbs slowly, by one segment per round trip." : "Doubling at first, then one more per round trip, until the queue overflows. TCP finds the limit by running into it."}
    >
      <Wide><Transport play="Send" playing={p.playing && !full} onPlay={(playing) => set({ playing })} onStep={() => go(1)} onReset={() => { restart(); set({ playing: false }); }} disabled={full} /></Wide>
      <Slider label="Round trip" min={5} max={300} step={5} value={p.rtt} show={(v) => `${v} ms`} onChange={(rtt) => set({ rtt })} />
      <Slider label="Speed of the line" min={10} max={1000} step={10} value={p.band} show={(v) => `${v} Mbit/s`} onChange={(band) => set({ band })} />
      <Slider label="Lost by chance" min={0} max={3} step={0.1} value={p.loss} show={(v) => `${fmt(v, 1)}%`} onChange={(loss) => set({ loss })} />
      <Slider label="Room at the receiver" min={44} max={4000} step={44} value={p.room} show={(v) => `${v} segments`} onChange={(room) => set({ room })} />
      <Slider label="Queue at the slowest place" min={0} max={600} step={10} value={p.queue} show={(v) => `${v} segments`} onChange={(queue) => set({ queue })} />
    </Bench>
  );
}

export function Dhcp() {
  const [p, set] = useParams({ pool: 50, perHour: 20, lease: 24, stay: 0.5 });
  const d = dhcpDay(p);
  return (
    <Bench p={p}
      stage={<div className="grid gap-4 lg:grid-cols-2">
        <Ladder who={["Guest", "Router"]} label="How a guest gets an address" items={[{ from: 0, to: 1, text: "Discover", note: "to everybody: is there a server?", tone: C.pos }, { from: 1, to: 0, text: "Offer", note: "you could have 10.0.0.23" }, { from: 0, to: 1, text: "Request", note: "I take 10.0.0.23", tone: C.pos }, { from: 1, to: 0, text: "Acknowledge", note: `yours for ${p.lease} h, router and DNS are 10.0.0.1` }]} />
        <Trend series={[{ v: d.inUse, color: C.goal, name: "addresses taken" }, { v: d.inUse.map(() => p.pool), color: C.neg, name: "all there are" }]} label="Addresses in use from 8 in the morning until midnight" h={300} w={420} xName="8:00 to 24:00" />
      </div>}
      readout={[{ label: "Guests by 20:00", value: d.guests }, { label: "Sent away", value: d.refused, tone: "neg" }, { label: "Most addresses taken", value: `${d.most} of ${p.pool}`, tone: "goal" }]}
      say={d.refused ? `The café is not full, but its list is. Each address stays reserved for ${p.lease} hours, although its guest left after ${fmt(p.stay, 1)}.` : "Everybody gets an address. The rest of the reserved time is the price for guests who leave without a word."}
    >
      <Slider label="Addresses to give away" min={10} max={250} step={10} value={p.pool} onChange={(pool) => set({ pool })} />
      <Slider label="Guests per hour" min={5} max={60} step={5} value={p.perHour} onChange={(perHour) => set({ perHour })} />
      <Choice label="An address is lent for" value={String(p.lease)} options={[["1", "1 h"], ["2", "2 h"], ["8", "8 h"], ["24", "24 h"]]} onChange={(v) => set({ lease: Number(v) })} />
      <Slider label="Guests stay for" min={0.5} max={4} step={0.5} value={p.stay} show={(v) => `${v} h`} onChange={(stay) => set({ stay })} />
    </Bench>
  );
}

export function Dns() {
  const [p, set] = useParams({ ttl: 300, gap: 30, moves: 1000, now: 0 });
  const d = dnsHour(p.ttl, p.gap, p.moves);
  const i = Math.min(p.now, d.asks.length - 1);
  const a = d.asks[i];
  const ask: Message[] = a.hit ? [{ from: 0, to: 1, text: "www.example.org?", tone: C.pos }, { from: 1, to: 0, text: a.old ? "the old address" : "203.0.113.80", note: "from memory", tone: a.old ? "#ff6b6b" : undefined }]
    : [{ from: 0, to: 1, text: "www.example.org?", tone: C.pos }, ...DNS_STEPS.map(([who, q, ms], k): Message => ({ from: 1, to: 2, text: q, note: `${who} server, ${ms} ms${k < 2 ? ": ask the next one" : ""}`, tone: C.neg })), { from: 1, to: 0, text: "203.0.113.80", note: `kept for ${p.ttl} s` }];
  return (
    <Bench p={p}
      stage={<div className="space-y-4"><Ladder who={["You", "Resolver", "Name servers"]} items={ask} label={`Question ${i + 1}`} />
        <div role="img" aria-label={`${d.asks.length} questions in an hour. ${Math.round(d.hits * 100)}% are answered from memory.`} className="flex h-9 gap-px rounded-lg bg-bench-deep p-1.5">{d.asks.map((x, k) => <span key={k} className={cn("flex-1 rounded-[1px]", x.old ? "bg-[#ff6b6b]" : x.hit ? "bg-goal" : "bg-neg", k === i && "outline-2 outline-bench-ink")} />)}</div></div>}
      readout={[{ label: "Answered from memory", value: `${fmt(d.hits * 100, 0)}%`, tone: "goal" }, { label: "Average wait", value: `${fmt(d.ms, 1)} ms` }, { label: "Old address given out for", value: `${d.wrongFor} s`, tone: "neg" }]}
      say={<>One stripe per question in an hour. <b className="text-goal">Lime</b>: from memory, {NEAR} ms. <b className="text-neg">Blue</b>: asked all the way, 71 ms. <b className="text-[#ff6b6b]">Red</b>: the site has moved, but the resolver does not know yet.</>}
    >
      <Choice label="An answer may be kept for" value={String(p.ttl)} options={[["30", "30 s"], ["300", "5 min"], ["1800", "30 min"], ["3600", "1 h"]]} onChange={(v) => set({ ttl: Number(v) })} />
      <Slider label="Somebody asks every" min={10} max={600} step={10} value={p.gap} show={(v) => `${v} s`} onChange={(gap) => set({ gap })} />
      <Slider label="The site moves after" min={0} max={3500} step={50} value={p.moves} show={(v) => `${fmt(v / 60, 0)} min`} onChange={(moves) => set({ moves })} />
      <Slider label="Look at question" min={0} max={d.asks.length - 1} step={1} value={i} show={(v) => String(v + 1)} onChange={(now) => set({ now })} />
    </Bench>
  );
}
