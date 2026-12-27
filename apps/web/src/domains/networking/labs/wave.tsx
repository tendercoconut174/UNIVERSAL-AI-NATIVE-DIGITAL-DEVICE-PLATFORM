"use client";

import { useMemo } from "react";
import { Bench, C, Choice, Dot, Note, Plot, Seg, Slider, Toggle, Wide, useParams } from "@/labs/kit";
import { range } from "@/lib/num";
import { cn, fmt } from "@/lib/utils";
import { airTime, bandSpeed, budget, deliverAll, EXTRA, gainAt, mesh, PARTS, rest, sendSymbols, slowOne, train, twoHidden, twoStreams, type Antenna, type Back, type Rest } from "../lib/wave";
import type { Band } from "../lib/radio";

const RED = "#ff6b6b";
/** Powers from a watt down to millionths of a milliwatt, in units that people can read. */
const power = (mw: number): string => { const units = ["mW", "µW", "nW", "pW"]; let i = 0, v = mw; while (v < 0.95 && i < 3) { v *= 1000; i++; } return `${fmt(v, v < 10 ? 1 : 0)} ${units[i]}`; };
const factor = (f: number): string => (f >= 1 ? `× ${fmt(f, 1)}` : f > 0.001 ? `÷ ${fmt(1 / f, 1)}` : `÷ ${(+(1 / f).toPrecision(2)).toLocaleString("en-US")}`);
const signed = (v: number) => `${v < 0 ? "−" : "+"} ${Math.abs(v)}`;

/** The same way twice: with factors, and with sums. */
export function Decibels() {
  const [p, set] = useParams({ mw: "100", cable: 0, gain: 0, way: 70 });
  const r = budget({ mw: Number(p.mw), cable: p.cable, gain: p.gain, way: p.way });
  const start = 10 * Math.log10(Number(p.mw));
  return (
    <Bench p={p}
      stage={
        <table className="w-full rounded-lg bg-bench-deep text-left text-sm sm:text-base">
          <thead className="text-bench-soft"><tr><th className="p-3 font-normal" /><th className="p-3 font-normal">With factors</th><th className="p-3 text-right font-normal">With decibels</th></tr></thead>
          <tbody>
            <tr className="border-t border-bench-line"><th className="p-3 font-normal">Sender</th><td className="p-3 font-mono">{p.mw} mW</td><td className="p-3 text-right font-mono">{fmt(start, 0)} dBm</td></tr>
            {r.rows.map((x) => <tr key={x.name} className="border-t border-bench-line"><th className="p-3 font-normal">{x.name}</th><td className="p-3 font-mono">{factor(x.factor)}</td><td className="p-3 text-right font-mono">{signed(x.db)} dB</td></tr>)}
            <tr className="border-t-2 border-goal text-goal"><th className="p-3">Arrives</th><td className="p-3 font-mono font-bold">{power(r.mw)}</td><td className="p-3 text-right font-mono font-bold">{fmt(r.dbm, 0)} dBm</td></tr>
          </tbody>
        </table>
      }
      readout={[{ label: "Arrives", value: `${fmt(r.dbm, 0)} dBm`, tone: r.dbm > -70 ? "goal" : "neg" }, { label: "The same in watts", value: power(r.mw) }, { label: "Good enough for", value: r.dbm > -55 ? "everything" : r.dbm > -67 ? "calls and films" : r.dbm > -80 ? "slow pages" : "hardly anything" }]}
      say={`${fmt(start, 0)} ${p.cable ? `− ${p.cable} ` : ""}${p.gain ? `+ ${p.gain} ` : ""}− ${p.way} = ${fmt(r.dbm, 0)}. In the middle column you would have to multiply and divide by numbers with many zeros.`}
    >
      <Choice label="Sender" value={p.mw} options={[["10", "10 mW"], ["100", "100 mW"], ["200", "200 mW"], ["1000", "1 W"]]} onChange={(mw) => set({ mw })} />
      <Slider label="Lost on the way and in walls" min={40} max={110} step={1} value={p.way} show={(v) => `${v} dB`} onChange={(way) => set({ way })} />
      <Slider label="Gain of the antenna" min={0} max={20} step={1} value={p.gain} show={(v) => `${v} dB`} onChange={(gain) => set({ gain })} />
      <Slider label="Lost in the cable" min={0} max={10} step={1} value={p.cable} show={(v) => `${v} dB`} onChange={(cable) => set({ cable })} />
    </Bench>
  );
}

const SHAPES: Record<Antenna, string> = { ball: "Same in all directions", rod: "Short rod", tall: "Long rod", panel: "Panel", dish: "Dish" };
/** An antenna from the side, with its lobe, and a phone somewhere around it. */
export function Antennas() {
  const [p, set] = useParams({ kind: "rod" as string, angle: 0 });
  const kind = p.kind as Antenna, best = Math.max(...range(181).map((d) => gainAt(kind, d))), here = gainAt(kind, p.angle);
  // From the middle outwards: -20 dBi to 22 dBi.
  const at = (g: number, d: number): [number, number] => { const r = Math.max(4, ((g + 20) / 42) * 145), t = (d * Math.PI) / 180; return [250 + r * Math.cos(t), 165 - r * Math.sin(t)]; };
  const lobe = useMemo(() => range(361).map((d) => at(gainAt(kind, d), d).map((v) => v.toFixed(1)).join(",")).join(" "), [kind]);
  const [x, y] = at(24, p.angle);
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 500 330" role="img" aria-label={`${SHAPES[kind]}, seen from the side. Towards the phone the gain is ${fmt(here, 0)} dBi`} className="block h-auto w-full rounded-lg bg-bench-deep">
          {[0, 10, 20].map((g) => { const r = ((g + 20) / 42) * 145; return <g key={g}><circle cx={250} cy={165} r={r} fill="none" stroke={g ? C.line : C.soft} strokeDasharray={g ? undefined : "4 5"} /><text x={250 + r * Math.cos(-2.2)} y={165 - r * Math.sin(-2.2)} fontSize={12} fill={C.soft} textAnchor="end">{g} dBi</text></g>; })}
          <polygon points={lobe} fill={C.goal} fillOpacity={0.3} stroke={C.goal} strokeWidth={2.5} />
          <line x1={250} y1={165} x2={x} y2={y} stroke={C.pos} strokeWidth={2} strokeDasharray="5 5" />
          <rect x={x - 8} y={y - 13} width={16} height={26} rx={3} fill={C.pos} />
          <circle cx={250} cy={165} r={5} fill={C.ink} />
          <line x1={20} x2={480} y1={322} y2={322} stroke={C.line} strokeWidth={2} />
        </svg>
      }
      readout={[{ label: "Towards the phone", value: `${fmt(here, 0)} dBi`, tone: here >= 0 ? "goal" : "neg" }, { label: "In its best direction", value: `${fmt(best, 0)} dBi` }, { label: "Against sending equally everywhere", value: here >= 0 ? `${fmt(10 ** (here / 10), 1)} times` : `${fmt(10 ** (-here / 10), 0)} times weaker`, tone: here >= 0 ? "goal" : "neg" }]}
      say={kind === "ball" ? "Such an antenna exists only on paper. All others are compared with it, and that is what the i in dBi stands for." : here < -5 ? "The phone is where this antenna hardly sends. It gave that power to another direction." : here > 5 ? "The phone is in the beam. The power that is missing elsewhere arrives here." : "The green shape shows how much goes in each direction. Whatever the shape, the total power is the same."}
    >
      <Wide><Choice label="Antenna" value={p.kind} options={Object.entries(SHAPES)} onChange={(kind) => set({ kind })} /></Wide>
      <Wide><Slider label="Where the phone is" min={0} max={180} step={5} value={p.angle} show={(v) => (v === 0 ? "in front, same floor" : v === 90 ? "straight above" : v === 180 ? "behind" : `${v}°`)} onChange={(angle) => set({ angle })} /></Wide>
    </Bench>
  );
}

const BANDS: Band[] = ["2.4", "5", "6"];
/** Three bands in the same house. */
export function Bands() {
  const [p, set] = useParams({ metres: 8, walls: 1, networks: 12, mhz: "20", radar: true });
  const all = BANDS.map((b) => ({ b, ...bandSpeed(b, { metres: p.metres, walls: p.walls, networks: p.networks, mhz: Number(p.mhz), radar: p.radar }) }));
  const top = Math.max(...all.map((x) => x.left)), win = all.find((x) => x.left === top)!;
  return (
    <Bench p={p}
      stage={
        <ul className="space-y-3 rounded-lg bg-bench-deep p-4">{all.map((x) => (
          <li key={x.b}>
            <div className="flex justify-between gap-3"><b className={x === win && top > 0 ? "text-goal" : ""}>{x.b} GHz</b><span className="font-mono">{fmt(x.left, 0)} Mbit/s</span></div>
            <div className="mt-1 h-3 rounded-sm bg-bench-raise"><div className={cn("h-3 rounded-sm", x === win ? "bg-goal" : "bg-neg")} style={{ width: `${top ? (100 * x.left) / top : 0}%` }} /></div>
            <p className="mt-1 text-sm text-bench-soft">{x.channels ? `${x.channels} ${x.channels === 1 ? "channel" : "channels"}, ${x.sharing > 1 ? `${fmt(x.sharing, 1)} networks on each` : "one for you alone"}. Link ${fmt(x.rate, 0)}.` : "no channel of this width"}</p>
          </li>))}</ul>
      }
      readout={[{ label: "Best band here", value: top ? `${win.b} GHz` : "none", tone: "goal" }, ...all.map((x) => ({ label: `${x.b} GHz`, value: fmt(x.left, 0) }))]}
      say={top === 0 ? "Too far, or no room for such a wide channel. No band helps here." : win.b === "2.4" ? "Far away and behind walls, the low band is the only one that still gets through well." : `In 2.4 GHz everybody has to squeeze into ${all[0].channels || "no"} ${all[0].channels === 1 ? "channel" : "channels"}. Higher up there is room.`}
    >
      <Slider label="Distance" min={1} max={20} step={1} value={p.metres} show={(v) => `${v} m`} onChange={(metres) => set({ metres })} />
      <Slider label="Walls between" min={0} max={4} step={1} value={p.walls} onChange={(walls) => set({ walls })} />
      <Slider label="Networks that you can hear, with yours" min={1} max={40} step={1} value={p.networks} onChange={(networks) => set({ networks })} />
      <Choice label="Width" value={p.mhz} options={[["20", "20 MHz"], ["40", "40"], ["80", "80"], ["160", "160"]]} onChange={(mhz) => set({ mhz })} />
      <Wide><Toggle label="Use the 5 GHz channels that are shared with radar" on={p.radar} onChange={(radar) => set({ radar })} /></Wide>
    </Bench>
  );
}

/** Symbols that arrive with noise on them. */
export function Qam() {
  const [p, set] = useParams({ bits: "4", snr: 25, seed: 1 });
  const s = useMemo(() => sendSymbols(Number(p.bits), p.snr, 1500, p.seed), [p.bits, p.snr, p.seed]);
  const gap = Math.sqrt(6 / (s.side ** 2 - 1)), lines = range(s.side - 1).map((i) => (i + 1 - s.side / 2) * gap);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-1.6, 1.6]} y={[-1.6, 1.6]} w={420} h={420} axes={false} label={`${s.side ** 2} possible points. ${fmt(100 * s.wrong, 1)} percent of the symbols are read wrongly`}>
          {lines.map((v) => <g key={v}><Seg a={[v, -1.6]} b={[v, 1.6]} color={C.line} width={1} /><Seg a={[-1.6, v]} b={[1.6, v]} color={C.line} width={1} /></g>)}
          {s.points.map((q, i) => <Dot key={i} x={q.x} y={q.y} r={q.bad ? 3 : 2} color={q.bad ? RED : C.goal} opacity={0.85} />)}
        </Plot>
      }
      readout={[{ label: "Bits per symbol", value: p.bits }, { label: "Read wrongly", value: `${fmt(100 * s.wrong, 1)}%`, tone: s.wrong > 0.02 ? "neg" : "goal" }, { label: "Right bits per symbol", value: fmt(s.good, 1), tone: "goal" }]}
      say={s.wrong > 0.3 ? "The fields are smaller than the noise. Most symbols land in a neighbour's field, and nothing can be read any more." : s.wrong > 0.01 ? "Some dots land in the wrong field, shown in red. A few of them can be repaired with extra bits, many cannot." : "Every dot lands in its own field. There may be room for a finer pattern."}
    >
      <Choice label="Pattern" value={p.bits} options={[["2", "4 points"], ["4", "16"], ["6", "64"], ["8", "256"], ["10", "1024"]]} onChange={(bits) => set({ bits })} />
      <Slider label="Signal above the noise" min={5} max={45} step={1} value={p.snr} show={(v) => `${v} dB`} onChange={(snr) => set({ snr })} />
      <Slider label="Other noise" min={1} max={9} step={1} value={p.seed} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

/** Two streams through one room, and how they are pulled apart. */
export function Mimo() {
  const [p, set] = useParams({ streams: "2", angle: 70, snr: 40 });
  const n = Number(p.streams), r = twoStreams({ snr: p.snr, angle: p.angle, streams: n }), one = twoStreams({ snr: p.snr, angle: p.angle, streams: 1 });
  const t = (p.angle * Math.PI) / 180;
  return (
    <Bench p={p}
      stage={
        <Plot x={[-1.75, 1.75]} y={[-1.2, 1.2]} w={560} h={384} label={`Two ways through the room, ${p.angle} degrees apart`} xLabel="what antenna 1 hears" yLabel="antenna 2">
          <Seg a={[0, 0]} b={[1, 0]} color={C.goal} width={5} arrow /><Note x={1} y={0} dx={6} dy={-10} color={C.goal}>stream 1</Note>
          {n === 2 && <><Seg a={[0, 0]} b={[Math.cos(t), Math.sin(t)]} color={C.pos} width={5} arrow /><Note x={Math.cos(t)} y={Math.sin(t)} dx={8} dy={-4} color={C.pos}>stream 2</Note>
            <Seg a={[1, 0]} b={r.heard} color={C.soft} dash="5 5" /><Dot x={r.heard[0]} y={r.heard[1]} r={7} color={C.ink} /><Note x={r.heard[0]} y={r.heard[1]} dx={12} dy={14}>heard: the mixture</Note></>}
        </Plot>
      }
      readout={[{ label: "Speed", value: `${fmt(r.rate, 0)} Mbit/s`, tone: "goal" }, { label: "With one stream", value: `${fmt(one.rate, 0)} Mbit/s` }, { label: "Signal above noise, per stream", value: `${fmt(r.each, 0)} dB`, tone: r.each < 10 ? "neg" : "ink" }]}
      say={n === 1 ? "Both antennas send and hear the same data. That makes one strong stream." : r.rate < one.rate ? "The two ways are too much alike, or the signal is too weak. Pulling them apart lifts the noise so much that one stream would be better." : `Stream 1 sent 1, stream 2 sent −1. The antennas heard ${fmt(r.heard[0], 2)} and ${fmt(r.heard[1], 2)}. Two equations with two unknowns give back 1 and −1.`}
    >
      <Choice label="Streams" value={p.streams} options={[["1", "one"], ["2", "two"]]} onChange={(streams) => set({ streams })} />
      <Slider label="How different the two ways are" min={5} max={90} step={5} value={p.angle} show={(v) => (v < 25 ? `${v}°, open field` : v < 60 ? `${v}°` : `${v}°, many echoes`)} onChange={(angle) => set({ angle })} />
      <Wide><Slider label="Signal above the noise" min={10} max={45} step={1} value={p.snr} show={(v) => `${v} dB`} onChange={(snr) => set({ snr })} /></Wide>
    </Bench>
  );
}

/** Two stations in the corners and the access point between them. */
export function HiddenStation() {
  const [p, set] = useParams({ hidden: true, ask: false, frame: 120, seed: 1 });
  const r = useMemo(() => twoHidden({ hidden: p.hidden, ask: p.ask, frame: p.frame, seed: p.seed }), [p.hidden, p.ask, p.frame, p.seed]);
  const N = 700, row = (s: string[], y: number, color: string) => {
    const out: React.ReactNode[] = [];
    for (let i = 0; i < N; ) { let j = i; while (j < N && s[j] === s[i]) j++; if (s[i] !== ".") out.push(<rect key={i} x={70 + (i / N) * 480} y={y} width={Math.max(1.5, ((j - i) / N) * 480)} height={30} fill={s[i] === "?" ? C.ink : color} />); i = j; }
    return out;
  };
  const both = range(N).filter((i) => r.a[i] !== "." && r.b[i] !== ".");
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 160" role="img" aria-label={`Two stations over ${N} moments. ${r.lost} sendings lost in the whole run`} className="block h-auto w-full rounded-lg bg-bench-deep">
          <text x={10} y={39} fontSize={14} fontWeight={700} fill={C.goal}>Anna</text><text x={10} y={84} fontSize={14} fontWeight={700} fill={C.neg}>Ben</text><text x={10} y={128} fontSize={13} fill={RED}>clash</text>
          {row(r.a, 20, C.goal)}{row(r.b, 64, C.neg)}
          {both.map((i) => <rect key={i} x={70 + (i / N) * 480} y={112} width={1.2} height={22} fill={RED} />)}
          <text x={548} y={152} textAnchor="end" fontSize={11.5} fill={C.soft}>the first {fmt((N * 9) / 1000, 1)} ms</text>
        </svg>
      }
      readout={[{ label: "Time used well", value: `${fmt(100 * r.used, 0)}%`, tone: "goal" }, { label: p.ask ? "Questions lost" : "Messages lost", value: `${fmt((100 * r.lost) / (r.ok + r.lost), 0)}%`, tone: "neg" }, { label: "Messages that arrived", value: r.ok }]}
      say={!p.hidden ? "They hear each other and take turns. A clash happens only if both drew the same number." : p.ask ? "The white marks are short questions. If two of them clash, little is lost. After an answer the other one keeps quiet, although it never heard the question." : "Each listens, hears nothing and begins, in the middle of the other's message. At the access point both are lost."}
    >
      <Toggle label="A wall between them: they cannot hear each other" on={p.hidden} onChange={(hidden) => set({ hidden })} />
      <Toggle label="Ask first (RTS and CTS)" on={p.ask} onChange={(ask) => set({ ask })} />
      <Slider label="Length of a message" min={10} max={160} step={10} value={p.frame} show={(v) => `${fmt((v * 9) / 1000, 2)} ms`} onChange={(frame) => set({ frame })} />
      <Slider label="Another run" min={1} max={9} step={1} value={p.seed} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

/** One round of the air, divided among fast devices and a slow one. */
export function Airtime() {
  const [p, set] = useParams({ fast: 4, slow: "6", fair: false });
  const r = slowOne({ fast: p.fast, quick: 600, slow: Number(p.slow), fair: p.fair }), alone = slowOne({ fast: p.fast, quick: 600, slow: 600, fair: false });
  const share = (1 - r.slowShare) / p.fast;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3 rounded-lg bg-bench-deep p-4">
          <p className="text-sm text-bench-soft">Who has the air, in one round</p>
          <div role="img" aria-label={`The slow device has the air ${fmt(100 * r.slowShare, 0)} percent of the time`} className="flex h-16 gap-0.5 overflow-hidden rounded-md text-sm font-bold text-bench">
            {range(p.fast).map((i) => <span key={i} className="flex items-center justify-center bg-goal" style={{ width: `${100 * share}%` }} />)}
            <span className="flex items-center justify-center bg-pos" style={{ width: `${100 * r.slowShare}%` }}>slow</span>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm"><li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-goal" />each of the {p.fast} fast ones: {fmt(r.quick, 0)} Mbit/s</li><li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-pos" />the slow one: {fmt(r.slow, 1)} Mbit/s</li></ul>
        </div>
      }
      readout={[{ label: "Each fast device gets", value: `${fmt(r.quick, 0)} Mbit/s`, tone: "goal" }, { label: "Air for the slow one", value: `${fmt(100 * r.slowShare, 0)}%`, tone: "neg" }, { label: "All together", value: `${fmt(r.total, 0)} Mbit/s` }]}
      say={p.slow === "600" ? "All are equally fast, so all get the same." : p.fair ? "Everybody gets the same time. The slow one delivers little in it, and the fast ones no longer pay for it." : `Everybody gets the same number of turns, but a turn of the slow one lasts far longer. Without it, each fast one would have about ${fmt((alone.total) / p.fast, 0)} Mbit/s.`}
    >
      <Slider label="Fast devices, each with 600 Mbit/s" min={1} max={12} step={1} value={p.fast} onChange={(fast) => set({ fast })} />
      <Choice label="Link of the last device" value={p.slow} options={[["600", "600"], ["72", "72"], ["24", "24"], ["6", "6 Mbit/s"]]} onChange={(slow) => set({ slow })} />
      <Wide><Toggle label="Same time for everybody, instead of the same number of turns" on={p.fair} onChange={(fair) => set({ fair })} /></Wide>
    </Bench>
  );
}

/** One turn on the air: what is overhead, and what is data. */
export function Trains() {
  const [p, set] = useParams({ rate: "600", packets: 1, broken: 0, own: true });
  const r = train({ rate: Number(p.rate), packets: p.packets, broken: p.broken / 100, own: p.own }), data = r.time - EXTRA;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3 rounded-lg bg-bench-deep p-4">
          <div role="img" aria-label={`${fmt(EXTRA, 0)} microseconds of overhead and ${fmt(data, 0)} of data`} className="flex h-16 overflow-hidden rounded-md">
            <span className="bg-neg" style={{ width: `${(100 * EXTRA) / r.time}%` }} />
            {range(p.packets).map((i) => <span key={i} className="border-l border-bench bg-goal" style={{ width: `${(100 * data) / r.time / p.packets}%` }} />)}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm"><li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-neg" />waiting, announcing, confirming: {EXTRA} µs</li><li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-goal" />data: {fmt(data, 0)} µs</li></ul>
        </div>
      }
      readout={[{ label: "You really get", value: `${fmt(r.speed, 0)} Mbit/s`, tone: "goal" }, { label: "Time for data", value: `${fmt(100 * r.useful, 0)}%` }, { label: "One turn lasts", value: `${fmt(airTime(Number(p.rate), p.packets) / 1000, 2)} ms` }]}
      say={p.broken > 0 && !p.own ? "One check covers the whole train. If a single packet is broken, all of them have to be sent again." : r.useful < 0.2 ? `The link says ${p.rate} Mbit/s, but most of the time goes into starting and confirming.` : p.broken > 0 ? "Every packet has a check of its own, so only the broken ones are sent again." : "The waiting is paid once for the whole train."}
    >
      <Choice label="Link speed in Mbit/s" value={p.rate} options={[["54", "54"], ["600", "600"], ["1200", "1,200"], ["2400", "2,400"]]} onChange={(rate) => set({ rate })} />
      <Slider label="Packets in one go" min={1} max={64} step={1} value={p.packets} onChange={(packets) => set({ packets })} />
      <Slider label="Packets that break" min={0} max={20} step={1} value={p.broken} show={(v) => `${v}%`} onChange={(broken) => set({ broken })} />
      <Toggle label="A check for each packet" on={p.own} onChange={(own) => set({ own })} />
    </Bench>
  );
}

/** A channel as an area: time to the right, tones upwards. */
export function Ofdma() {
  const [p, set] = useParams({ devices: "4", bytes: "300", together: false });
  const n = Number(p.devices), s = { devices: n, bytes: Number(p.bytes) }, r = deliverAll({ ...s, together: p.together }), alone = deliverAll({ ...s, together: false }), all = deliverAll({ ...s, together: true });
  const W = 540 / Math.max(alone.time, all.time), H = 190;
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 240" role="img" aria-label={`${n} messages in ${fmt(r.time, 0)} microseconds`} className="block h-auto w-full rounded-lg bg-bench-deep">
          {p.together
            ? <><rect x={10} y={10} width={EXTRA * W} height={H} fill={C.raise} />{range(n).map((i) => <rect key={i} x={10 + EXTRA * W} y={10 + (i * H) / n} width={Math.max(3, r.each * W)} height={H / n - 1.5} fill={i % 2 ? C.pos : C.goal} />)}</>
            : range(n).map((i) => { const x = 10 + i * (EXTRA + r.each) * W; return <g key={i}><rect x={x} y={10} width={EXTRA * W} height={H} fill={C.raise} /><rect x={x + EXTRA * W} y={10} width={Math.max(3, r.each * W)} height={H} fill={i % 2 ? C.pos : C.goal} /></g>; })}
          <text x={10} y={226} fontSize={13} fill={C.soft}>time →  grey: waiting, announcing, confirming</text>
        </svg>
      }
      readout={[{ label: "All messages delivered after", value: `${fmt(r.time / 1000, 2)} ms`, tone: "goal" }, { label: "Time without data", value: `${fmt(100 * r.waste, 0)}%`, tone: "neg" }, { label: "Tones for each device", value: p.together ? PARTS[n] : 980 }]}
      say={p.together ? `The access point cuts the channel into ${n} parts. Each message takes longer on its narrow part, but the waiting is paid only once.` : "Each message gets the whole channel for a tiny moment, and each pays for its own waiting."}
    >
      <Choice label="Devices with a message" value={p.devices} options={[["1", "1"], ["2", "2"], ["4", "4"], ["8", "8"], ["16", "16"]]} onChange={(devices) => set({ devices })} />
      <Choice label="Size of a message" value={p.bytes} options={[["100", "100 bytes"], ["300", "300"], ["1500", "1,500"], ["12000", "12,000"]]} onChange={(bytes) => set({ bytes })} />
      <Wide><Toggle label="All at once (OFDMA)" on={p.together} onChange={(together) => set({ together })} /></Wide>
    </Bench>
  );
}

const span = (ms: number) => (ms < 1000 ? `${fmt(ms, 0)} ms` : ms < 60000 ? `${fmt(ms / 1000, 1)} s` : `${fmt(ms / 60000, 0)} min`);
/** A small device that wants to save its battery. */
export function Sleep() {
  const [p, set] = useParams({ how: "beacon" as string, beacons: 1, minutes: 10 });
  const r = rest(p.how as Rest, p.beacons, p.minutes), gap = r.worst, shown = p.how === "date" ? 4 * gap : 2000;
  const wakes = p.how === "awake" ? [] : range(Math.floor(shown / gap) + 1).map((i) => i * gap);
  const came = [0.13, 0.41, 0.52, 0.86].map((f) => f * shown), x = (t: number) => 20 + (t / shown) * 520;
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 170" role="img" aria-label={`Messages wait up to ${span(r.worst)}`} className="block h-auto w-full rounded-lg bg-bench-deep">
          <text x={20} y={24} fontSize={13} fill={C.pos}>a message comes to the access point</text>
          <rect x={20} y={90} width={520} height={26} fill={p.how === "awake" ? C.goal : C.raise} />
          {wakes.map((t) => <rect key={t} x={x(t)} y={90} width={3} height={26} fill={C.goal} />)}
          {came.map((t) => { const got = p.how === "awake" ? t : Math.ceil(t / gap) * gap; return <g key={t}><circle cx={x(t)} cy={48} r={6} fill={C.pos} /><path d={`M${x(t)} 56L${Math.min(540, x(got))} 86`} stroke={C.pos} strokeWidth={2} fill="none" /></g>; })}
          <text x={20} y={136} fontSize={13} fill={C.goal}>{p.how === "awake" ? "listens all the time" : "green: the device listens"}</text><text x={540} y={158} textAnchor="end" fontSize={12} fill={C.soft}>{span(shown)}</text>
        </svg>
      }
      readout={[{ label: "Asleep", value: r.asleep > 0.9999 ? "nearly always" : `${fmt(100 * r.asleep, r.asleep > 0.99 ? 2 : 0)}%`, tone: "goal" }, { label: "Longest wait", value: p.how === "awake" ? "none" : span(r.worst), tone: r.worst > 1000 ? "neg" : "ink" }, { label: "Battery lasts", value: `${fmt(r.days, r.days < 10 ? 1 : 0)} days`, tone: "goal" }]}
      say={p.how === "awake" ? "It hears every message at once, and the battery is empty tomorrow." : p.how === "beacon" ? `It wakes up for every ${p.beacons === 1 ? "beacon" : `${p.beacons} beacons`}, reads whether something waits for it, and sleeps again. The access point keeps the messages until then.` : "Both agreed on fixed moments. In between, the device need not even listen to beacons. Good for a sensor, useless for a phone call."}
    >
      <Choice label="The device" value={p.how} options={[["awake", "never sleeps"], ["beacon", "wakes for beacons"], ["date", "has fixed dates (TWT)"]]} onChange={(how) => set({ how })} />
      {p.how === "beacon" && <Slider label="It listens to every … beacon" min={1} max={10} step={1} value={p.beacons} onChange={(beacons) => set({ beacons })} />}
      {p.how === "date" && <Slider label="Time between two dates" min={1} max={60} step={1} value={p.minutes} show={(v) => `${v} min`} onChange={(minutes) => set({ minutes })} />}
    </Bench>
  );
}

/** A long flat, and boxes that pass the data on. */
export function Mesh() {
  const [p, set] = useParams({ boxes: 1, metres: 15, back: "same" as string });
  const r = mesh({ boxes: p.boxes, metres: p.metres, back: p.back as Back });
  const x = (m: number) => 40 + (m / p.metres) * 470;
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 170" role="img" aria-label={`${p.boxes} boxes over ${p.metres} metres. The laptop gets ${fmt(r.speed, 0)} megabits per second`} className="block h-auto w-full rounded-lg bg-bench-deep">
          {range(Math.floor((p.metres - 0.1) / 6)).map((i) => <rect key={i} x={x((i + 1) * 6) - 3} y={14} width={6} height={136} fill={C.line} />)}
          {range(p.boxes).map((i) => { const last = i === p.boxes - 1, rate = last ? r.last : r.hops[i], cable = !last && p.back === "cable", a = x(i * r.apart), b = x((i + 1) * r.apart); return (
            <g key={i}><line x1={a + 14} y1={90} x2={b - 14} y2={90} stroke={rate || cable ? (cable ? C.ink : last ? C.goal : C.pos) : RED} strokeWidth={cable ? 5 : 3} strokeDasharray={cable ? undefined : "7 6"} />
              <text x={(a + b) / 2} y={118} textAnchor="middle" fontSize={13} fill={C.ink}>{cable ? "cable" : rate ? fmt(rate, 0) : "–"}</text>
              <rect x={a - 13} y={76} width={26} height={28} rx={5} fill={i ? C.goal : C.ink} /><text x={a} y={64} textAnchor="middle" fontSize={12.5} fill={C.ink}>{i ? `Box ${i + 1}` : "Router"}</text></g>); })}
          <rect x={x(p.metres) - 12} y={80} width={24} height={18} rx={2} fill={C.neg} /><text x={x(p.metres)} y={64} textAnchor="middle" fontSize={12.5} fill={C.ink}>Laptop</text>
        </svg>
      }
      readout={[{ label: "The laptop gets", value: `${fmt(r.speed, 0)} Mbit/s`, tone: r.speed > 25 ? "goal" : "neg" }, { label: "Between two boxes", value: `${fmt(r.apart, 1)} m` }, { label: "Steps through the air", value: p.back === "cable" ? 1 : p.boxes }]}
      say={r.speed === 0 ? "The signal does not reach that far. Without another box in between, there is no link." : p.boxes === 1 ? "One router, one long way through the walls." : p.back === "same" ? "All steps share one channel, so only one box can send at a time. Each step takes its part of the time." : p.back === "own" ? "The boxes talk to each other on a radio of their own. Now only the slowest step counts." : "The cable carries the data to the last box. Only the last step goes through the air."}
    >
      <Slider label="Boxes, with the router" min={1} max={4} step={1} value={p.boxes} onChange={(boxes) => set({ boxes })} />
      <Slider label="Way to the laptop" min={6} max={36} step={1} value={p.metres} show={(v) => `${v} m`} onChange={(metres) => set({ metres })} />
      <Wide><Choice label="The boxes are joined by" value={p.back} options={[["same", "the same radio"], ["own", "a radio of their own"], ["cable", "a cable"]]} onChange={(back) => set({ back })} /></Wide>
      <Wide><p className="text-sm text-bench-soft">A wall every 6 metres, 5 GHz, 80 MHz. The numbers in the picture are link speeds. About 60% of them is left for data.</p></Wide>
    </Bench>
  );
}
