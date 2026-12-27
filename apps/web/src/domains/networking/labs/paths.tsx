"use client";

import { Bench, C, Choice, Slider, Toggle, Trend, Wide, useParams } from "@/labs/kit";
import { cn, fmt } from "@/lib/utils";
import { nameOf } from "../lib/net";
import { AGAIN, askAround, CABLES, CALLS, CERTS, copies, deliver, EDGES, GATES, inspect, judge, knock, longest, NETS, newsTimes, NOTICE, openLine, outage, PACKETS, PEOPLE, readerDay, ruleList, SERVICES, spanningTree, SWITCHES, tripAt, visit, whereTo, type Carrier, type Door, type Lie, type Missing, type Notice, type PacketName } from "../lib/paths";
import { Ladder, Net, NET, type Message } from "./parts";

const RED = "#ff6b6b";
const seconds = (ms: number) => (ms < 1000 ? `${fmt(ms, 0)} ms` : `${fmt(ms / 1000, 1)} s`);

/** One computer, many programs, and a number for each. */
export function Ports() {
  const [p, set] = useParams({ port: "443", proto: "tcp" as string, from: "other" as string, wall: false });
  const r = knock(Number(p.port), p.proto as "tcp" | "udp", p.from as "other" | "same", p.wall);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-2 rounded-lg bg-bench-deep p-4">
          <p className="text-sm text-bench-soft">Programs that listen on the server 203.0.113.80</p>
          <ul className="space-y-2">{SERVICES.map((s) => {
            const hit = r.program === s.program;
            return (
              <li key={s.port} className={cn("grid grid-cols-[4.5rem_1fr] items-center gap-x-3 rounded-md border px-3 py-2 sm:grid-cols-[4.5rem_6rem_1fr]", hit ? "border-goal bg-goal text-bench" : "border-bench-line")}>
                <b className="font-mono">{s.port}</b><span className="font-mono text-sm">{s.program}</span>
                <span className={cn("col-start-2 text-sm sm:col-start-auto", !hit && "text-bench-soft")}>{s.proto.toUpperCase()}, {s.self ? "only for this computer" : "for everybody"}</span>
              </li>
            );
          })}</ul>
        </div>
      }
      readout={[{ label: "What comes back", value: r.says, tone: r.says === "answers" ? "goal" : "neg" }, { label: "Program", value: r.program ?? "none" }, { label: "Destination", value: `${p.from === "same" ? "127.0.0.1" : "203.0.113.80"}:${p.port}` }]}
      say={r.says === "answers" ? `The packet is for port ${p.port}, so the system hands it to ${r.program}.` : r.says === "silence" ? "The firewall drops the packet and says nothing. The other side waits and does not know why." : Number(p.port) === 5432 && p.proto === "tcp" ? "The database is running, but it listens only for programs on the same computer. From outside the port looks closed." : `Nothing listens on ${p.proto.toUpperCase()} port ${p.port}, and the computer says so at once.`}
    >
      <Choice label="Port" value={p.port} options={[["22", "22"], ["53", "53"], ["443", "443"], ["5432", "5432"], ["8080", "8080"]]} onChange={(port) => set({ port })} />
      <Choice label="Protocol" value={p.proto} options={[["tcp", "TCP"], ["udp", "UDP"]]} onChange={(proto) => set({ proto })} />
      <Choice label="Who knocks" value={p.from} options={[["other", "Another computer"], ["same", "The server itself"]]} onChange={(from) => set({ from })} />
      <Toggle label="Firewall lets only TCP 443 in" on={p.wall} onChange={(wall) => set({ wall })} />
    </Bench>
  );
}

/** A question to everybody, and the one who answers. */
export function Arp() {
  const [p, set] = useParams({ to: "near" as string, known: false, liar: false, guard: false });
  const r = askAround({ far: p.to === "far", known: p.known, liar: p.liar, guard: p.guard });
  const items: Message[] = r.frames.map((f) => ({ from: f.from, to: f.to === "all" ? 3 : f.to, text: f.text, note: f.to === "all" ? "to everybody" : undefined, tone: f.bad ? RED : f.text === "Your packet" ? C.goal : C.neg }));
  const wrong = r.envelope === 3;
  return (
    <Bench p={p}
      stage={<Ladder who={[...PEOPLE]} items={items} label="Messages in the local network" />}
      readout={[{ label: "MAC address on the envelope", value: `the ${PEOPLE[r.envelope].toLowerCase()}'s`, tone: wrong ? "neg" : "goal" }, { label: "Messages before the packet", value: r.calls }, { label: "Can read the packet", value: r.readers.map((i) => PEOPLE[i].toLowerCase()).join(", ") }]}
      say={wrong ? "The later answer replaced the right one. Your packet goes to the stranger, who reads it and passes it on, so nothing seems broken." : p.known ? "The address is still in the table, so there is no question. The packet leaves at once." : p.to === "far" ? "The website is in another network. So you ask for the router, and the envelope carries the router's MAC address." : "You ask everybody and one device answers. The answer is kept for a minute or so."}
    >
      <Choice label="You send to" value={p.to} options={[["near", "The printer"], ["far", "A website"]]} onChange={(to) => set({ to })} />
      <Toggle label="The answer is already in your table" on={p.known} onChange={(known) => set({ known })} />
      <Toggle label="A stranger gives a false answer" on={p.liar} onChange={(liar) => set({ liar })} />
      <Toggle label="The switch checks ARP answers" on={p.guard} onChange={(guard) => set({ guard })} />
    </Bench>
  );
}

const HOOK: Record<string, [number, number]> = { A: [280, 45], B: [130, 120], C: [430, 120], D: [200, 225], E: [360, 225] };
const cableName = (c: [string, string]) => c.join("-");
/** Five switches with circles in the cabling. */
export function Tree() {
  const [p, set] = useParams({ on: true, root: "A" as string, cut: "none" as string });
  const cables = CABLES.filter((c) => cableName(c) !== p.cut);
  const t = spanningTree(cables, p.root);
  const live = p.on ? t.open : cables;
  const n = copies(live, "A", 10);
  const has = (c: [string, string]) => live.some((x) => cableName(x) === cableName(c));
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <svg viewBox="0 0 560 270" role="img" aria-label={`Five switches. Open cables: ${live.map(cableName).join(", ")}`} className="block h-auto w-full rounded-lg bg-bench-deep">
            {CABLES.map((c) => { const [[x1, y1], [x2, y2]] = c.map((s) => HOOK[s]); const gone = cableName(c) === p.cut, on = has(c); return (
              <g key={cableName(c)}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={gone ? RED : on ? C.goal : C.soft} strokeWidth={on ? 5 : 2.5} strokeDasharray={on ? undefined : gone ? "3 10" : "7 6"} />
                {!on && <><rect x={(x1 + x2) / 2 - 31} y={(y1 + y2) / 2 - 11} width={62} height={22} rx={5} fill={C.bench} stroke={gone ? RED : C.soft} /><text x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 4.5} textAnchor="middle" fontSize={12.5} fill={gone ? RED : C.ink}>{gone ? "broken" : "blocked"}</text></>}</g>); })}
            {SWITCHES.map((s) => { const [x, y] = HOOK[s], root = p.on && s === p.root; return <g key={s}><circle cx={x} cy={y} r={21} fill={root ? C.goal : C.raise} stroke={root ? C.goal : C.ink} strokeWidth={2} /><text x={x} y={y + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={root ? C.bench : C.ink}>{s}</text>{root && <text x={x + 30} y={y + 5} fontSize={13} fill={C.goal}>root</text>}</g>; })}
          </svg>
          <Trend series={[{ v: n, color: p.on ? C.goal : RED }]} max={60} label="Copies of one call on the cables, step by step" xName="steps after the call" />
        </div>
      }
      readout={[{ label: "Blocked cables", value: cables.length - live.length }, { label: "Copies after 10 steps", value: n[9], tone: n[9] ? "neg" : "goal" }, { label: "Longest way between two switches", value: `${longest(live)} cables` }]}
      say={!p.on ? "A call to everybody goes round and round, and every fork makes more copies. Ethernet frames have no counter that would stop them." : p.cut !== "none" ? "The tree is worked out again. A cable that was blocked is used now, so all switches can still reach each other." : "Every switch keeps its shortest way to the root. The other cables carry no data and wait."}
    >
      <Toggle label="Spanning tree" on={p.on} onChange={(on) => set({ on })} />
      <Choice label="Root switch" value={p.root} options={SWITCHES.map((s) => [s, s] as const)} onChange={(root) => set({ root })} />
      <Wide><Choice label="Broken cable" value={p.cut} options={[["none", "None"], ...CABLES.map((c) => [cableName(c), cableName(c)] as const)]} onChange={(cut) => set({ cut })} /></Wide>
    </Bench>
  );
}

const MOMENTS = [0, 30, 60, 70, 80, 90, 100, 150, 200, 210, 220, 240, 300, 1000, 10000, 40000, 40050, 40070, 40090, 60000];
/** The seconds after a link fails. */
export function Ospf() {
  const [p, set] = useParams({ cut: "F-G" as string, notice: "cable" as string, at: 3 });
  const ms = MOMENTS[p.at], notice = p.notice as Notice;
  const know = newsTimes(NET, p.cut, notice), trip = tripAt(NET, p.cut, notice, ms, "A", "G");
  const heard = Object.values(know).filter((t) => t <= ms).length, down = outage(NET, p.cut, notice, "A", "G");
  const ok = trip.end === "arrived";
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Net cut={[p.cut]} path={trip.path} end={trip.end} live onCut={(l) => NET.some((x) => nameOf(x) === l && ["F-G", "D-F", "B-D"].includes(l)) && set({ cut: l })} />
          <ul aria-label="Which routers have a new table" className="flex flex-wrap gap-2 text-sm">{Object.keys(know).sort().map((r) => <li key={r} className={cn("rounded-md px-2.5 py-1", know[r] <= ms ? "bg-goal text-bench" : "bg-bench-raise text-bench-soft")}><b>{r}</b> {know[r] <= ms ? "new" : "old"}</li>)}</ul>
        </div>
      }
      readout={[{ label: "A packet from A to G", value: ok ? "arrives" : trip.end === "too many steps" ? "goes in circles" : "is lost", tone: ok ? "goal" : "neg" }, { label: "Routers with the new map", value: `${heard} of ${Object.keys(know).length}` }, { label: "Packets get lost for", value: `${fmt(down / 1000, 2)} s`, tone: down > 1000 ? "neg" : "goal" }]}
      say={ok ? `The packet takes ${trip.path.join(" → ")}. ${heard < Object.keys(know).length ? "Some tables are still old, but the way is already open." : "All routers have worked out their tables again."}` : trip.end === "too many steps" ? "One router already knows about the broken link and its neighbour does not. They hand the packet back and forth." : `Router ${trip.path.at(-1)} still sends into the link that is gone.`}
    >
      <Choice label="Broken link" value={p.cut} options={[["F-G", "F-G"], ["D-F", "D-F"], ["B-D", "B-D"]]} onChange={(cut) => set({ cut })} />
      <Choice label="The neighbours notice it by" value={p.notice} options={[["cable", "The cable going dark"], ["bfd", "Fast test packets"], ["hello", "Missing hellos"]]} onChange={(v) => set({ notice: v })} />
      <Wide><Slider label="Time after the break" min={0} max={MOMENTS.length - 1} step={1} value={p.at} show={(i) => seconds(MOMENTS[i])} onChange={(at) => set({ at })} /></Wide>
      <Wide><p className="text-sm text-bench-soft">Here the neighbours need {seconds(NOTICE[notice])} to notice the break. The news then takes 20 ms per link.</p></Wide>
    </Bench>
  );
}

const SEAT: Record<string, [number, number]> = { T1: [180, 50], T2: [380, 50], P1: [90, 135], P2: [225, 135], P3: [335, 135], P4: [475, 135], You: [90, 225], Liar: [225, 225], Shop: [335, 225] };
const LABEL: Record<string, string> = { You: "You", Liar: "Liar", Shop: "Shop" };
/** Nine networks, and one that claims an address range it does not own. */
export function Bgp() {
  const [p, set] = useParams({ lie: "none" as string, check: "nobody" as string });
  const ways = whereTo(p.lie as Lie, p.check as "nobody" | "big" | "all");
  const mine = ways.You, others = NETS.filter((n) => n !== "Shop" && n !== "Liar");
  const caught = others.filter((n) => ways[n].at(-1) === "Liar").length, wrong = mine.at(-1) === "Liar";
  const on = (a: string, b: string) => mine.some((n, i) => (n === a && mine[i + 1] === b) || (n === b && mine[i + 1] === a));
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 255" role="img" aria-label={`Nine networks. Your packets to the shop go ${mine.join(", ")}`} className="block h-auto w-full rounded-lg bg-bench-deep">
          {EDGES.map(([a, b]) => { const [[x1, y1], [x2, y2]] = [SEAT[a], SEAT[b]], used = on(a, b); return <line key={a + b} x1={x1} y1={y1} x2={x2} y2={y2} stroke={used ? (wrong ? RED : C.goal) : C.soft} strokeWidth={used ? 5 : 2} strokeDasharray={a === "T1" ? "8 6" : undefined} />; })}
          {NETS.map((n) => { const [x, y] = SEAT[n], bad = n === "Liar" ? p.lie !== "none" : ways[n].at(-1) === "Liar"; return <g key={n}><rect x={x - 32} y={y - 18} width={64} height={36} rx={8} fill={C.raise} stroke={bad ? RED : n === "Shop" ? C.goal : C.ink} strokeWidth={bad || n === "Shop" ? 3 : 1.5} /><text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.ink}>{LABEL[n] ?? n}</text></g>; })}
        </svg>
      }
      readout={[{ label: "Your packets reach", value: wrong ? "the liar" : "the shop", tone: wrong ? "neg" : "goal" }, { label: "Networks that are fooled", value: `${caught} of ${others.length}`, tone: caught ? "neg" : "goal" }, { label: "Networks on your way", value: mine.length - 1 }]}
      say={p.lie === "none" ? `Your packets go ${mine.join(" → ")}. Each network only chose its own next step.` : caught === 0 ? "Everybody checks who may announce this range, so the false claim is thrown away at the first network." : p.lie === "exact" && p.check === "nobody" ? "The false range is smaller, so it is more exact, and the more exact entry always wins. The liar gets everything." : wrong ? "T1 hears the liar from its own paying customer P2, and the shop only from T2. It prefers the customer." : "The large networks throw the false claim away. Only the liar's own provider still believes it."}
    >
      <Choice label="The liar announces" value={p.lie} options={[["none", "Nothing false"], ["same", "The shop's range"], ["exact", "A smaller part of it"]]} onChange={(lie) => set({ lie })} />
      <Choice label="Who checks the origin" value={p.check} options={[["nobody", "Nobody"], ["big", "T1 and T2"], ["all", "Everybody"]]} onChange={(check) => set({ check })} />
      <Wide><p className="text-sm text-bench-soft">A line leads up to a provider that is paid. The dashed one joins two networks that exchange traffic for nothing.</p></Wide>
    </Bench>
  );
}

/** Three messages before the first byte. */
export function Opening() {
  const [p, set] = useParams({ door: "open" as string, lost: "none" as string, rtt: 80 });
  const r = openLine(p.door as Door, p.lost as Missing, p.rtt);
  const good = r.says === "connected";
  return (
    <Bench p={p}
      stage={<Ladder who={["Your computer", "Server"]} items={r.steps.map((s) => ({ from: s.from, to: 1 - s.from, text: s.text, note: `at ${seconds(s.at)}`, lost: s.lost, tone: s.text === "RST" ? RED : s.from ? C.neg : C.goal }))} label="Opening a connection" />}
      readout={[{ label: "Your program sees", value: r.says, tone: good ? "goal" : "neg" }, { label: "After", value: `${fmt(r.wait / 1000, 2)} s` }, { label: "Messages", value: r.steps.length }]}
      say={r.says === "timed out" ? "Nothing comes back, so your computer tries again after 1, 2, 4, 8 seconds and so on. A firewall that drops packets looks like this." : r.says === "connection refused" ? "The computer is there, but no program listens on this port. It says so at once." : p.lost === "ack" ? "The lost ACK does no harm. The first data carries the same ACK once more." : p.lost !== "none" ? "Your computer cannot know which message was lost. It waits a full second and sends the SYN again." : "One round trip, and both sides know the other's starting number. The data can leave together with the third message."}
    >
      <Choice label="The port on the server" value={p.door} options={[["open", "Open"], ["closed", "Closed"], ["silent", "Behind a silent firewall"]]} onChange={(door) => set({ door })} />
      <Choice label="Lost on the way" value={p.lost} options={[["none", "Nothing"], ["syn", "SYN"], ["synack", "SYN-ACK"], ["ack", "ACK"]]} onChange={(lost) => set({ lost })} />
      <Wide><Slider label="Round trip" min={10} max={300} step={10} value={p.rtt} show={(v) => `${v} ms`} onChange={(rtt) => set({ rtt })} /></Wide>
    </Bench>
  );
}

/** A receiver that says how much room is left. */
export function Window() {
  const [p, set] = useParams({ reads: 200, room: 256, pause: 0 });
  const r = readerDay({ line: 100, reads: p.reads, room: p.room, pause: p.pause });
  const limit = p.room * 8 / 1000 / 0.04;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Trend series={[{ v: r.window, color: C.goal, name: "room that is left" }]} max={p.room * 1.2} label="Room that the receiver reports, over 5 seconds" xName="room left, over 5 seconds" h={150} />
          <Trend series={[{ v: r.fill, color: C.pos, name: "waiting to be read" }]} max={p.room * 1.2} label="Data that waits to be read, over 5 seconds" xName="data that waits to be read" h={110} />
        </div>
      }
      readout={[{ label: "Speed", value: `${fmt(r.speed, 0)} Mbit/s`, tone: "goal" }, { label: "No room at all for", value: `${fmt(r.stopped, 1)} s`, tone: r.stopped > 0.05 ? "neg" : "goal" }, { label: "Most this room allows", value: `${fmt(limit, 0)} Mbit/s` }]}
      say={r.stopped > 0.05 ? "The program stopped reading, the room filled up, and the receiver reported a window of zero. Nothing was lost. The sender simply waited." : p.reads < Math.min(100, limit) ? "The program reads more slowly than the line could deliver, so the sender is held back to the speed of the reader." : limit < 100 ? "The program keeps up, but the room is too small for this distance. The sender must wait for a report after every filling." : "There is room for a full round trip and more, so only the line sets the speed."}
    >
      <Slider label="The program reads" min={10} max={200} step={10} value={p.reads} show={(v) => `${v} Mbit/s`} onChange={(reads) => set({ reads })} />
      <Choice label="Room at the receiver" value={String(p.room)} options={[["64", "64 kB"], ["256", "256 kB"], ["1024", "1 MB"], ["2048", "2 MB"]]} onChange={(v) => set({ room: Number(v) })} />
      <Wide><Slider label="The program stops reading for" min={0} max={3} step={0.5} value={p.pause} show={(v) => `${v} s`} onChange={(pause) => set({ pause })} /></Wide>
      <Wide><p className="text-sm text-bench-soft">The line carries 100 Mbit/s and the round trip takes 40 ms.</p></Wide>
    </Bench>
  );
}

/** A call of two seconds, sent three ways. */
export function Udp() {
  const [p, set] = useParams({ how: "tcp" as string, loss: 5, wait: 100, seed: 2 });
  const d = deliver(p.how as Carrier, p.loss / 100, p.seed);
  const never = d.filter((v) => v === null).length, late = d.filter((v) => v !== null && v > p.wait).length;
  const worst = Math.max(...d.map((v) => v ?? 0));
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3 rounded-lg bg-bench-deep p-4">
          <div role="img" aria-label={`${CALLS} packets: ${CALLS - never - late} in time, ${late} too late, ${never} missing`} className="grid grid-cols-10 gap-1.5 sm:[grid-template-columns:repeat(20,minmax(0,1fr))]">
            {d.map((v, i) => <span key={i} className={cn("flex h-7 items-center justify-center rounded-sm text-xs font-bold text-bench", v === null ? "border border-[#ff6b6b] bg-transparent text-[#ff6b6b]" : v > p.wait ? "bg-pos" : "bg-goal")}>{v === null ? "×" : v > p.wait ? "+" : ""}</span>)}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">{[["bg-goal", "in time"], ["bg-pos", "+ too late"], ["border border-[#ff6b6b]", "× never came"]].map(([c, t]) => <li key={t} className="flex items-center gap-2"><span className={cn("size-3 rounded-sm", c)} />{t}</li>)}</ul>
        </div>
      }
      readout={[{ label: "Usable in the call", value: `${CALLS - never - late} of ${CALLS}`, tone: "goal" }, { label: "Too late", value: late, tone: late ? "neg" : "goal" }, { label: "Never came", value: never, tone: never ? "neg" : "goal" }, { label: "Slowest", value: `${worst} ms` }]}
      say={p.loss === 0 ? "Without loss all three do the same." : p.how === "udp" ? "A lost packet is simply missing. The packets after it are not held up, and that is right for a call." : p.how === "tcp" ? "One lost packet holds back all that follow, because TCP hands over the data only in order." : "Four streams share the connection. A gap holds back only the packets of its own stream."}
    >
      <Choice label="Sent with" value={p.how} options={[["tcp", "TCP"], ["udp", "UDP"], ["quic", "QUIC, 4 streams"]]} onChange={(how) => set({ how })} />
      <Slider label="Lost on the way" min={0} max={15} step={1} value={p.loss} show={(v) => `${v}%`} onChange={(loss) => set({ loss })} />
      <Slider label="The program waits at most" min={60} max={200} step={10} value={p.wait} show={(v) => `${v} ms`} onChange={(wait) => set({ wait })} />
      <Slider label="Another call" min={1} max={9} step={1} value={p.seed} onChange={(seed) => set({ seed })} />
      <Wide><p className="text-sm text-bench-soft">One way takes 50 ms. Sending again costs {AGAIN} ms more.</p></Wide>
    </Bench>
  );
}

/** Five gates between a visitor and a server at home. */
export function Forward() {
  const [p, set] = useParams({ rule: true, fixed: true, wall: true, runs: true, shared: false });
  const v = visit(p), open = [!p.shared, p.rule, p.fixed, p.wall, p.runs];
  return (
    <Bench p={p}
      stage={
        <ol className="space-y-2 rounded-lg bg-bench-deep p-4">{GATES.map((g, i) => {
          const passed = v.gate < 0 || i < v.gate, here = i === v.gate;
          return <li key={g} className={cn("flex items-center justify-between gap-3 rounded-md border px-3 py-2.5", here ? "border-[#ff6b6b] text-[#ff6b6b]" : passed ? "border-goal" : "border-bench-line text-bench-soft")}><span>{i + 1}. {g}</span><b className="text-sm">{here ? "stops here" : passed ? "passes" : open[i] ? "not reached" : "shut too"}</b></li>;
        })}</ol>
      }
      readout={[{ label: "The visitor sees", value: v.sees, tone: v.gate < 0 ? "goal" : "neg" }, { label: "Gates passed", value: `${v.gate < 0 ? 5 : v.gate} of 5` }, { label: "Shut in total", value: open.filter((x) => !x).length }]}
      say={v.gate < 0 ? "Port 443 of your public address leads to port 443 of the server, and the answer goes back the same way." : ["Your router has no public address of its own. A rule in it changes nothing, because the visitor's packet ends at the provider.", "The router has no entry for this port, so it does not know which device is meant.", "DHCP gave the server a new address. The rule still points to the old one, and nobody answers there.", "The packet reaches the server, and the server's own firewall drops it.", "The packet reaches the server, but no program listens on the port. The server says so."][v.gate]}
    >
      <Toggle label="Rule in the router for port 443" on={p.rule} onChange={(rule) => set({ rule })} />
      <Toggle label="The server keeps its address" on={p.fixed} onChange={(fixed) => set({ fixed })} />
      <Toggle label="The server's firewall allows 443" on={p.wall} onChange={(wall) => set({ wall })} />
      <Toggle label="The program is running" on={p.runs} onChange={(runs) => set({ runs })} />
      <Wide><Toggle label="The provider shares one address between customers" on={p.shared} onChange={(shared) => set({ shared })} /></Wide>
    </Bench>
  );
}

/** Six packets meet one list of rules. */
export function Firewall() {
  const [p, set] = useParams({ rest: "drop" as string, answers: true, order: "late" as string });
  const rules = ruleList(p.answers, p.order === "early"), rest = p.rest === "accept";
  const all = (Object.keys(PACKETS) as PacketName[]).map((k) => ({ k, ...judge(rules, rest, k), ...PACKETS[k] }));
  const bad = all.filter((x) => x.allow && !x.wish), cut = all.filter((x) => !x.allow && x.wish);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4 rounded-lg bg-bench-deep p-4">
          <ol className="space-y-1 font-mono text-sm">{[...rules.map((r) => r.say), `everything else: ${p.rest}`].map((s, i) => <li key={s} className="flex gap-3"><span className="w-5 text-right text-bench-soft">{i + 1}</span><span className={/drop$/.test(s) ? "text-pos" : ""}>{s}</span></li>)}</ol>
          <ul className="space-y-1.5">{all.map((x) => <li key={x.k} className={cn("grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-md border px-3 py-2 text-sm", x.allow === x.wish ? "border-bench-line" : "border-[#ff6b6b]")}><span>{x.say}</span><span className="text-right"><b className={x.allow ? "text-goal" : "text-pos"}>{x.allow ? "accept" : "drop"}</b> <span className="text-bench-soft">line {x.rule < 0 ? rules.length + 1 : x.rule + 1}</span>{x.allow !== x.wish && <b className="text-[#ff6b6b]"> wrong</b>}</span></li>)}</ul>
        </div>
      }
      readout={[{ label: "Decided as you want", value: `${all.length - bad.length - cut.length} of ${all.length}`, tone: "goal" }, { label: "Let in by mistake", value: bad.length, tone: bad.length ? "neg" : "goal" }, { label: "Blocked by mistake", value: cut.length, tone: cut.length ? "neg" : "goal" }]}
      say={rest && bad.length ? "Everything that no rule mentions may pass, and that includes the stranger. A list can never name all bad things." : cut.some((x) => x.k === "answer") ? "Your request goes out, but the answer is dropped on its way back. No website opens." : bad.some((x) => x.k === "camera") ? "The rule for the camera is there, but it stands below a rule that already lets the camera out. It is never reached." : "Every packet is decided as you want it."}
    >
      <Choice label="Everything else" value={p.rest} options={[["drop", "Drop"], ["accept", "Accept"]]} onChange={(v) => set({ rest: v })} />
      <Choice label="The rule for the camera stands" value={p.order} options={[["late", "Below home"], ["early", "Above home"]]} onChange={(order) => set({ order })} />
      <Wide><Toggle label="Accept answers to open connections" on={p.answers} onChange={(answers) => set({ answers })} /></Wide>
    </Bench>
  );
}

const CHAIN = ["Root certificate, already in your device", "Middle certificate, from the certificate authority", "Certificate of the server"];
/** What the browser checks before it shows a page. */
export function Certificate() {
  const [p, set] = useParams({ cert: "one" as string, name: "shop.example" as string, middle: true, day: 10, life: "90" as string, renew: false });
  const r = inspect({ cert: p.cert as keyof typeof CERTS, name: p.name, middle: p.middle, day: p.day, life: Number(p.life), renew: p.renew });
  const good = r.fault === "none";
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4 rounded-lg bg-bench-deep p-4">
          <ol className="space-y-1.5">{CHAIN.map((c, i) => <li key={c} style={{ marginLeft: i * 16 }} className={cn("rounded-md border px-3 py-2 text-sm", i === 1 && !p.middle ? "border-dashed border-[#ff6b6b] text-[#ff6b6b]" : "border-goal")}>{c}{i === 1 && !p.middle ? ": not sent" : ""}{i === 2 && <span className="block font-mono text-bench-soft">{CERTS[p.cert as keyof typeof CERTS].join(", ")}</span>}</li>)}</ol>
          <ul className="grid gap-2 text-sm sm:grid-cols-3">{([["chain", "Leads to a known root"], ["date", "Still valid today"], ["name", "Has the name in the address bar"]] as const).map(([k, t]) => {
            const order = ["chain", "date", "name"], at = good ? 3 : order.indexOf(r.fault), i = order.indexOf(k);
            return <li key={k} className={i < at ? "text-goal" : i === at ? "text-[#ff6b6b]" : "text-bench-soft"}>{i < at ? "✓" : i === at ? "×" : "·"} {t}</li>;
          })}</ul>
        </div>
      }
      readout={[{ label: "The browser", value: good ? "opens the page" : "shows a warning", tone: good ? "goal" : "neg" }, { label: "Reason", value: { none: "none", chain: "chain is broken", date: "expired", name: "wrong name" }[r.fault] }, { label: "Days left", value: r.left, tone: r.left > 0 ? "goal" : "neg" }]}
      say={r.fault === "chain" ? "The server's certificate was signed by a middle one that the browser has not got. Without it there is no way to the root." : r.fault === "date" ? "Nobody renewed it. The encryption would still work, but the browser no longer trusts the statement." : r.fault === "name" ? `${CERTS[p.cert as keyof typeof CERTS].join(" and ")} does not cover ${p.name}. A star stands for exactly one part of a name.` : p.renew ? "A program fetches a new certificate when a third of the time is left, so the date never runs out." : "All three checks pass. This says who the server is, not whether the shop is honest."}
    >
      <Choice label="Name in the address bar" value={p.name} options={[["shop.example", "shop.example"], ["www.shop.example", "www.shop.example"], ["eu.www.shop.example", "eu.www.shop.example"]]} onChange={(name) => set({ name })} />
      <Choice label="Names in the certificate" value={p.cert} options={[["one", "shop.example"], ["star", "*.shop.example"], ["both", "Both"]]} onChange={(cert) => set({ cert })} />
      <Slider label="Days since it was issued" min={0} max={120} step={1} value={p.day} onChange={(day) => set({ day })} />
      <Choice label="Valid for" value={p.life} options={[["47", "47 days"], ["90", "90 days"]]} onChange={(life) => set({ life })} />
      <Toggle label="The server sends the middle certificate" on={p.middle} onChange={(middle) => set({ middle })} />
      <Toggle label="Renewed by a program" on={p.renew} onChange={(renew) => set({ renew })} />
    </Bench>
  );
}
