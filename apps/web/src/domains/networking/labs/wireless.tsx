"use client";

import { Bench, C, Choice, Curve, Dot, Plot, Seg, Slider, Toggle, Transport, Wide, useParams, useSim, useTicker } from "@/labs/kit";
import { range } from "@/lib/num";
import { cn, fmt } from "@/lib/utils";
import { airSlot, airStart, FRAME, link, middle, noise, sameDraw, shares, STEPS, type Band } from "../lib/radio";
import { frame, KINDS, REASON, type FrameKind } from "../lib/wifi";
import { Bytes, TextBox } from "./parts";

export function Radio() {
  const [p, set] = useParams({ band: "5" as string, metres: 5, walls: 1, power: 20, mhz: 80 });
  // The 2.4 GHz band is too narrow for channels wider than 40 MHz.
  const mhz = p.band === "2.4" ? Math.min(40, p.mhz) : p.mhz;
  const s = { band: p.band as Band, metres: p.metres, walls: p.walls, power: p.power, mhz };
  const now = link(s);
  const floor = noise(mhz);
  const reach = range(200).map((i) => 0.5 + i * 0.5).filter((m) => link({ ...s, metres: m }).step).at(-1);
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 40]} y={[-110, 0]} label={`Signal in dBm against distance. At ${p.metres} metres it is ${fmt(now.signal, 0)} dBm, the noise is ${fmt(floor, 0)} dBm`} xLabel="metres" yLabel="dBm">
          {STEPS.filter((_, i) => i % 3 === 0).map((x) => <Seg key={x.name} a={[0, floor + x.snr]} b={[40, floor + x.snr]} color={C.line} dash="3 5" />)}
          <Curve f={(m) => link({ ...s, metres: m }).signal} color={C.goal} />
          <Seg a={[0, floor]} b={[40, floor]} color={C.neg} width={2.5} />
          <Seg a={[p.metres, floor]} b={[p.metres, now.signal]} color={now.snr > 0 ? C.pos : "#ff6b6b"} width={3} />
          <Dot x={p.metres} y={now.signal} color={C.pos} r={7} />
        </Plot>
      }
      readout={[{ label: "Signal", value: `${fmt(now.signal, 0)} dBm`, tone: "goal" }, { label: "Noise", value: `${fmt(floor, 0)} dBm`, tone: "neg" }, { label: "Signal above noise", value: `${fmt(now.snr, 0)} dB`, tone: "pos" }, { label: "Link speed", value: `${fmt(now.rate, 0)} Mbit/s` }, { label: "Reaches about", value: reach ? `${reach} m` : "nowhere" }]}
      say={now.step ? <>The gap between <b className="text-goal">signal</b> and <b className="text-neg">noise</b> allows {now.step.name}. The dotted lines show gaps at which faster steps begin.</> : "The signal is too close to the noise. The devices cannot understand each other."}
    >
      <Choice label="Band" value={p.band} options={[["2.4", "2.4 GHz"], ["5", "5 GHz"], ["6", "6 GHz"]]} onChange={(band) => set({ band })} />
      <Choice label="Width of the channel" value={String(mhz)} options={p.band === "2.4" ? [["20", "20"], ["40", "40 MHz"]] : [["20", "20"], ["40", "40"], ["80", "80"], ["160", "160 MHz"]]} onChange={(v) => set({ mhz: Number(v) })} />
      <Slider label="Distance" min={1} max={40} step={1} value={p.metres} show={(v) => `${v} m`} onChange={(metres) => set({ metres })} />
      <Slider label="Brick walls between" min={0} max={5} step={1} value={p.walls} onChange={(walls) => set({ walls })} />
      <Slider label="Power of the sender" min={0} max={30} step={1} value={p.power} show={(v) => `${v} dBm, ${fmt(10 ** (v / 10), 0)} mW`} onChange={(power) => set({ power })} />
    </Bench>
  );
}

const OWNER = ["You", "Neighbour A", "Neighbour B"];
const HUE = [C.goal, C.pos, C.neg];
export function Channels() {
  const [p, set] = useParams({ mine: 3, a: 1, b: 6, mhz: 20 });
  const ch = [p.mine, p.a, p.b];
  const s = shares(ch, p.mhz);
  return (
    <Bench p={p}
      stage={
        <Plot x={[2395, 2490]} y={[0, 1.35]} axes={false} h={280} label={OWNER.map((o, i) => `${o} on channel ${ch[i]}, ${Math.round(s[i] * 100)}% left`).join(". ")}>
          {range(13).map((i) => <Seg key={i} a={[middle(i + 1), 0]} b={[middle(i + 1), 0.05]} color={C.soft} />)}
          {ch.map((c, i) => <Curve key={i} f={(x) => { const d = Math.abs(x - middle(c)) / (p.mhz / 2); return d < 1 ? 1 - 0.12 * i - 0.1 * d ** 6 : 0; }} n={400} color={HUE[i]} width={3.5} />)}
        </Plot>
      }
      readout={[...OWNER.map((o, i) => ({ label: `Left for ${i ? o : "you"}`, value: `${fmt(s[i] * 100, 0)}%`, tone: (["goal", "pos", "neg"] as const)[i] })), { label: "Channels' worth in total", value: fmt(s[0] + s[1] + s[2], 2) }]}
      say={s[0] > 0.99 ? "Nobody covers your channel. You have it to yourself." : p.mine === p.a || p.mine === p.b ? "You share the channel with a neighbour. The networks hear each other and take turns, which is orderly." : "You overlap by a part. The neighbour's signal is only noise to you, so nobody takes turns. This is worse than sharing."}
    >
      <Slider label="Your channel" min={1} max={13} step={1} value={p.mine} onChange={(mine) => set({ mine })} />
      <Choice label="Width of the channels" value={String(p.mhz)} options={[["20", "20 MHz"], ["40", "40 MHz"]]} onChange={(v) => set({ mhz: Number(v) })} />
      <Slider label="Neighbour A" min={1} max={13} step={1} value={p.a} onChange={(a) => set({ a })} />
      <Slider label="Neighbour B" min={1} max={13} step={1} value={p.b} onChange={(b) => set({ b })} />
    </Bench>
  );
}

const TURN = [C.pos, C.neg, C.goal, "#e79bff", "#ffd84d", "#7fe3c4"];
export function SharedAir() {
  const [p, set] = useParams({ n: 5, window: 16, hidden: false, playing: false });
  const [a, step, restart] = useSim([p.n, p.window, p.hidden].join("|"), () => airStart(p.n, p.window, 2));
  const go = (n: number) => step((x) => { let y = x; for (let i = 0; i < n; i++) y = airSlot(y, p.window, p.hidden); return y; });
  const over = a.slot >= 20000;
  useTicker(p.playing && !over, () => go(80), 25);
  const sent = a.fine + a.clashes;
  return (
    <Bench p={p} steps={a.slot}
      stage={
        <div className="space-y-4 rounded-lg bg-bench-deep p-4">
          <div role="img" aria-label="The last 280 time slots" className="grid gap-y-1.5" style={{ gridTemplateColumns: "repeat(70, minmax(0, 1fr))" }}>
            {range(280).map((i) => { const m = a.strip[i]; return <span key={i} className={cn("h-7", !m || m === "." ? "bg-bench-raise" : m === "x" && "bg-[#ff6b6b]")} style={m && m !== "." && m !== "x" ? { background: TURN[Number(m) % 6] } : undefined} />; })}
          </div>
          <ul className="flex flex-wrap gap-2 font-mono text-xs">{a.stations.map((s, i) => <li key={i} className="rounded-md border border-bench-line px-2 py-1"><span style={{ color: TURN[i % 6] }}>■</span> {s.left ? "sends" : `waits ${s.wait}`} <span className="text-bench-soft">of {s.window}</span></li>)}</ul>
        </div>
      }
      readout={[{ label: "Frames lost", value: sent ? `${fmt((100 * a.clashes) / sent, 1)}%` : "–", tone: "neg" }, { label: "Air used well", value: a.slot ? `${fmt((100 * a.fine * FRAME) / a.slot, 0)}%` : "–", tone: "goal" }, { label: "Frames through, each", value: fmt(a.fine / p.n, 0) }, { label: "Chance of the same first draw", value: `${fmt(100 * sameDraw(p.n - 1, p.window), 0)}%` }]}
      say={p.hidden ? "Half of the stations cannot hear the other half. They count down although somebody is already sending, and meet at the access point." : "Each colour is a station that has the air to itself. Dark is waiting. Red is two at once, and both frames are lost."}
    >
      <Wide><Transport playing={p.playing && !over} disabled={over} onPlay={(playing) => set({ playing })} onStep={() => go(10)} onReset={() => { restart(); set({ playing: false }); }} /></Wide>
      <Slider label="Stations with something to send" min={1} max={40} step={1} value={p.n} onChange={(n) => set({ n })} />
      <Choice label="They first draw from" value={String(p.window)} options={[["4", "4"], ["16", "16"], ["128", "128"], ["512", "512"]]} onChange={(v) => set({ window: Number(v) })} />
      <Toggle label="Two groups that cannot hear each other" on={p.hidden} onChange={(hidden) => set({ hidden })} />
    </Bench>
  );
}

export function Frames() {
  const [p, set] = useParams({ kind: "beacon" as string, ssid: "Mango Cafe", retry: false, reason: 4 });
  const kind = p.kind as FrameKind;
  const f = frame(kind, p);
  const named = kind === "beacon" || kind === "probe" || kind === "assoc";
  const addresses = f.fields.filter((x) => x.name.startsWith("Address")).length;
  return (
    <Bench p={p}
      stage={<Bytes key={kind} p={f} names={["Control", "Addresses", "Contents", kind === "up" || kind === "down" ? "Encrypted data and check" : "Check"]} />}
      readout={[{ label: "Bytes", value: f.bytes.length }, { label: "Addresses", value: addresses, tone: "pos" }, { label: "First byte", value: f.bytes[0].toString(16).padStart(2, "0"), tone: "neg" }, { label: "Readable by strangers", value: kind === "up" || kind === "down" ? "all but the data" : "everything" }]}
      say={kind === "deauth" ? "A short note that ends the connection. Without protected management frames, nothing in it proves who wrote it." : addresses === 3 && (kind === "up" || kind === "down") ? "Three addresses: the sender on the air, the receiver on the air, and the device behind the access point." : "Tap a group of bytes to see what it means."}
    >
      <Wide><Choice label="Kind of frame" value={p.kind} options={(Object.keys(KINDS) as FrameKind[]).map((k) => [k, KINDS[k].name] as const)} onChange={(k) => set({ kind: k })} /></Wide>
      {named && <TextBox label="Name of the network" value={p.ssid} max={32} onChange={(ssid) => set({ ssid })} />}
      {kind === "deauth" && <Choice label="Reason" value={String(p.reason)} options={Object.keys(REASON).map((r) => [r, r] as const)} onChange={(r) => set({ reason: Number(r) })} />}
      <Toggle label="Sent a second time" on={p.retry} onChange={(retry) => set({ retry })} />
    </Bench>
  );
}
