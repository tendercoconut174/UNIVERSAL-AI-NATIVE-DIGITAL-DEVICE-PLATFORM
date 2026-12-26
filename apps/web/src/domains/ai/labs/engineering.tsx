"use client";

import { useMemo, useState } from "react";
import { argmax, clamp, dataset, flatten, lowRank, mean, normal, optInit, predict, range, rng, shuffle, sum, trainEpoch, unflatten, type Mat, type Net, type Vec } from "@/domains/ai/lib/ml";
import { cn, fmt } from "@/lib/utils";
import { useTrained } from "./trained";
import { Bar, Bench, C, Cells, Choice, copyNet, Curve, Dot, Field, LabButton, NetGraph, Note, Odds, Plot, Points, Seg, Slider, Toggle, Transport, Wide, useParams, useTicker } from "./kit";

const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const GB = 1e9;
const size = (bytes: number) => (bytes >= 1e12 ? `${fmt(bytes / 1e12, 1)} TB` : bytes >= GB ? `${fmt(bytes / GB, bytes < 10 * GB ? 1 : 0)} GB` : `${fmt(bytes / 1e6, 0)} MB`);
const seconds = (t: number) => (t >= 90 ? `${fmt(t / 60, 1)} min` : t >= 1 ? `${fmt(t, 1)} s` : t >= 1e-3 ? `${fmt(t * 1e3, t < 0.01 ? 1 : 0)} ms` : `${fmt(t * 1e6, t < 1e-5 ? 1 : 0)} µs`);

/* --------------------------------------------------------- gpu computation */
/** Rounded figures for 32-bit arithmetic: operations per second and bytes per second from memory. */
const CHIPS = {
  phone: { name: "Phone", ops: 2e12, band: 60e9 },
  laptop: { name: "Laptop processor", ops: 1e12, band: 100e9 },
  gpu: { name: "Data-centre GPU", ops: 60e12, band: 3.3e12 },
} as const;
const JOBS = {
  matmul: { name: "Multiply two n × n matrices", ops: (n: number) => 2 * n ** 3, bytes: (n: number) => 12 * n * n },
  matvec: { name: "Matrix times one vector", ops: (n: number) => 2 * n * n, bytes: (n: number) => 4 * n * n + 8 * n },
  add: { name: "Add two n × n matrices", ops: (n: number) => n * n, bytes: (n: number) => 12 * n * n },
} as const;
const SIDE = 512;
/** The same half a billion operations in two loop orders. Only the walk through memory differs. */
function race() {
  const r = rng(1);
  const [a, b] = [0, 1].map(() => Float32Array.from({ length: SIDE * SIDE }, () => r()));
  const time = (across: boolean) => {
    const c = new Float32Array(SIDE * SIDE);
    const t = performance.now();
    if (across) {
      for (let i = 0; i < SIDE; i++) for (let k = 0; k < SIDE; k++) { const v = a[i * SIDE + k]; for (let j = 0; j < SIDE; j++) c[i * SIDE + j] += v * b[k * SIDE + j]; }
    } else {
      for (let i = 0; i < SIDE; i++) for (let j = 0; j < SIDE; j++) { let s = 0; for (let k = 0; k < SIDE; k++) s += a[i * SIDE + k] * b[k * SIDE + j]; c[i * SIDE + j] = s; }
    }
    return (performance.now() - t) / 1000;
  };
  return { down: time(false), across: time(true) };
}
export function GpuTime() {
  const [p, set] = useParams({ chip: "gpu" as string, job: "matmul" as string, log: 3 });
  const [timed, setTimed] = useState<{ down: number; across: number } | "running" | null>(null);
  const chip = CHIPS[p.chip as keyof typeof CHIPS];
  const job = JOBS[p.job as keyof typeof JOBS];
  const n = Math.round(10 ** p.log);
  const [ops, bytes] = [job.ops(n), job.bytes(n)];
  const work = ops / bytes;
  const [tCompute, tMemory] = [ops / chip.ops, bytes / chip.band];
  const waiting = tMemory > tCompute;
  const reach = Math.min(chip.ops, work * chip.band);
  const roof = (x: number) => Math.log10(Math.min(chip.ops, 10 ** x * chip.band));
  const go = () => { setTimed("running"); setTimeout(() => setTimed(race()), 30); };
  return (
    <Bench p={p}
      stage={
        <>
          <Plot x={[-1.5, 4]} y={[9, 15]} h={300} axes={false} label="Speed that can be reached against operations per byte, both on log scales">
            {range(5).map((i) => <Seg key={i} a={[-1.5, 10 + i]} b={[4, 10 + i]} color={C.line} width={0.6} />)}
            {["10 billion", "100 billion", "1 trillion", "10 trillion", "100 trillion"].map((t, i) => <Note key={t} x={-1.45} y={10 + i} dy={-4} size={11} color={C.soft}>{t}</Note>)}
            <Note x={-1.45} y={15} dy={16} size={12}>operations per second</Note>
            <Note x={3.95} y={9} dy={-8} size={12} anchor="end">operations per byte fetched →</Note>
            {Object.values(CHIPS).map((c) => <Curve key={c.name} f={(x) => Math.log10(Math.min(c.ops, 10 ** x * c.band))} color={c === chip ? C.goal : C.line} width={c === chip ? 3 : 1.5} />)}
            <Seg a={[Math.log10(work), 9]} b={[Math.log10(work), roof(Math.log10(work))]} color={waiting ? C.neg : C.pos} dash="4 4" />
            <Dot x={Math.log10(work)} y={roof(Math.log10(work))} r={8} color={waiting ? C.neg : C.pos} />
            <Note x={-0.1} y={roof(-0.1)} dx={10} dy={16} color={C.neg}>waiting for memory</Note>
            <Note x={3.95} y={Math.log10(chip.ops)} dy={-10} anchor="end" color={C.pos}>computing at full speed</Note>
          </Plot>
          <Odds items={[{ name: "Computing", p: tCompute, color: C.pos, note: seconds(tCompute) }, { name: "Fetching", p: tMemory, color: C.neg, note: seconds(tMemory) }]} max={Math.max(tCompute, tMemory)} />
        </>
      }
      readout={[{ label: "Operations per byte", value: fmt(work, work < 10 ? 2 : 0) }, { label: "Share of the chip in use", value: `${fmt((reach / chip.ops) * 100, reach < 0.1 * chip.ops ? 1 : 0)}%`, tone: waiting ? "neg" : "pos" }, { label: "Time at best", value: seconds(Math.max(tCompute, tMemory)), tone: "goal" }]}
      say={waiting ? "The arithmetic units are mostly idle. They are waiting for numbers to arrive from memory. A faster processor would not help." : "Each number that is fetched gets used many times, so memory keeps up and the chip is busy. This is why everything in AI is turned into large matrix products."}
    >
      <Wide><Choice label="Job" value={p.job} options={Object.entries(JOBS).map(([k, j]) => [k, j.name] as const)} onChange={(v) => set({ job: v })} /></Wide>
      <Choice label="Chip" value={p.chip} options={Object.entries(CHIPS).map(([k, c]) => [k, c.name] as const)} onChange={(v) => set({ chip: v })} />
      <Slider label="Matrix size n" min={1} max={4.5} step={0.1} value={p.log} show={() => n.toLocaleString("en")} onChange={(log) => set({ log })} />
      <Wide>
        <div className="space-y-3 rounded-lg bg-bench-raise p-4">
          <p className="text-sm">Test it on your own device: multiply two {SIDE} × {SIDE} matrices twice. The sums are the same. Only the order in which memory is read differs.</p>
          <LabButton onClick={go} disabled={timed === "running"}>{timed === "running" ? "Measuring…" : "Measure this device"}</LabButton>
          {timed && timed !== "running" && (
            <div aria-live="polite">
              <Odds items={[{ name: "Jumping", p: timed.down, color: C.neg, note: seconds(timed.down) }, { name: "In a row", p: timed.across, color: C.goal, note: seconds(timed.across) }]} max={Math.max(timed.down, timed.across)} />
              <p className="mt-2 text-sm text-bench-soft">{timed.down > timed.across * 1.15 ? `Reading memory in a row is ${fmt(timed.down / timed.across, 1)} times as fast here, for exactly the same arithmetic.` : "Your device hides the difference well: its caches are large enough for this size."}</p>
            </div>
          )}
        </div>
      </Wide>
    </Bench>
  );
}

/* ----------------------------------------------------- distributed training */
const ROWS = (() => { const r = rng(12); return range(64).map(() => { const x = r() * 2 - 1; return { x, y: 1.4 * x + normal(r, 0, 0.5) }; }); })();
const slopeGrad = (rows: typeof ROWS) => mean(rows.map((q) => 2 * (0 * q.x - q.y) * q.x));
const LINKS = { home: { name: "Home network", v: 0.125e9 }, centre: { name: "Data centre", v: 50e9 }, box: { name: "Inside one server", v: 400e9 } } as const;
const PLANS = { copy: "Copy the model", shard: "Shard the state", pipe: "Split by layers" } as const;
const CARD = 80 * GB;
const TOKENS = 16384;
const CHUNKS = 8;
export function Distributed() {
  const [p, set] = useParams({ log: 2, billions: 7, plan: "copy" as string, link: "centre" as string });
  const n = 2 ** p.log;
  const link = LINKS[p.link as keyof typeof LINKS].v;
  const params = p.billions * 1e9;
  const alone = (6 * params * TOKENS) / 20e12;
  const cost = (k: number) => {
    if (k === 1) return { work: alone, talk: 0 };
    if (p.plan === "pipe") return { work: (alone / k) * ((CHUNKS + k - 1) / CHUNKS), talk: (2 * (k - 1) * TOKENS * 4096 * 2) / k / link };
    return { work: alone / k, talk: ((p.plan === "shard" ? 3 : 2) * ((k - 1) / k) * params * 2) / link };
  };
  const speed = (k: number) => { const c = cost(k); return alone / (c.work + c.talk); };
  const now = cost(n);
  const memory = p.plan === "copy" ? params * 16 : (params * 16) / n;
  const fits = memory <= CARD;
  const workers = range(n).map((i) => slopeGrad(ROWS.filter((_, j) => j % n === i)));
  const top = Math.max(...workers.map(Math.abs));
  return (
    <Bench p={p}
      stage={
        <>
          <Plot x={[0, 6]} y={[-6, 6.2]} h={290} axes={false} label="Speed-up against number of GPUs, both on log scales">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i}><Seg a={[i, -6]} b={[i, 6.2]} color={C.line} width={0.5} /><Note x={i} y={-6} dy={-6} dx={i === 6 ? -4 : 4} anchor={i === 6 ? "end" : "start"} size={11} color={C.soft}>{`${2 ** i}`}</Note></g>)}
            <Seg a={[0, 0]} b={[6, 0]} color={C.soft} width={1} /><Note x={0} y={0} dx={6} dy={14} size={11} color={C.soft}>as fast as one GPU</Note>
            <Seg a={[0, 0]} b={[6, 6]} color={C.soft} dash="5 5" /><Note x={4.2} y={4.2} dx={-8} dy={-8} anchor="end" color={C.soft}>perfect</Note>
            <Curve f={(x) => Math.log2(speed(2 ** x))} color={C.goal} width={3} />
            <Dot x={p.log} y={Math.log2(speed(n))} r={8} color={C.goal} />
          </Plot>
          <Odds items={[{ name: "Computing", p: now.work, color: C.pos, note: seconds(now.work) }, { name: "Talking", p: now.talk, color: C.neg, note: seconds(now.talk) }]} max={Math.max(now.work, now.talk)} />
          <div className="rounded-lg bg-bench-deep p-4">
            <p className="mb-2 text-sm text-bench-soft">A real check with 64 data points, dealt out to {n} {n === 1 ? "worker" : "workers"}. Each bar is the slope one worker computes from its own share.</p>
            <div className="flex h-16 items-end gap-0.5">{workers.map((g, i) => <span key={i} className="flex-1 rounded-t-sm" style={{ height: `${(Math.abs(g) / top) * 100}%`, background: g < 0 ? C.neg : C.pos }} />)}</div>
            <p className="mt-2 text-sm">Average of the workers: <b className="text-goal tabular-nums">{fmt(mean(workers), 4)}</b>. One worker with all the data: <b className="tabular-nums">{fmt(slopeGrad(ROWS), 4)}</b>.</p>
          </div>
        </>
      }
      readout={[{ label: "Faster than one GPU", value: `× ${fmt(speed(n), speed(n) < 10 ? 2 : 0)}`, tone: "goal" }, { label: "Efficiency", value: pct(speed(n) / n) }, { label: "Memory per 80 GB GPU", value: size(memory), tone: fits ? "ink" : "pos" }]}
      say={!fits ? "This does not fit into one GPU's 80 GB, so it could not even start. The state has to be spread out." : now.talk > now.work ? "They spend more time talking than computing. More GPUs barely help now, or even make it slower." : p.plan === "pipe" && n > 8 ? "Little to say to each other, but the GPUs at the end wait for the first ones to pass work along." : "Each GPU works on its own share of the data. Then they average their gradients, and the result is the same as if one had done it all."}
    >
      <Choice label="How to divide the work" value={p.plan} options={Object.entries(PLANS)} onChange={(plan) => set({ plan })} />
      <Choice label="Connection" value={p.link} options={Object.entries(LINKS).map(([k, l]) => [k, l.name] as const)} onChange={(v) => set({ link: v })} />
      <Slider label="GPUs" min={0} max={6} step={1} value={p.log} show={() => String(n)} onChange={(log) => set({ log })} />
      <Slider label="Model size, billions of weights" min={1} max={70} step={1} value={p.billions} onChange={(billions) => set({ billions })} />
    </Bench>
  );
}

/* ------------------------------------------------------------------- lora */
const D = 24;
const BASES = { "8": { name: "8 billion", n: 8e9, perRank: 2 * 4096 * 4 * 32 }, "70": { name: "70 billion", n: 70e9, perRank: 2 * 8192 * 4 * 80 } } as const;
export function Lora() {
  const [p, set] = useParams({ r: 2, ideas: 3, base: "8" as string });
  const target = useMemo<Mat>(() => {
    const r = rng(40);
    const wave = (k: number) => range(D).map((i) => Math.sin((i * (k + 1)) / 5 + k * 2) + normal(r, 0, 0.25));
    const parts = range(p.ideas).map((k) => ({ a: wave(k), b: wave(k + 3), s: 1 / (1 + k * 0.35) }));
    return range(D).map((i) => range(D).map((j) => sum(parts.map((q) => q.s * q.a[i] * q.b[j])) + normal(r, 0, 0.12)));
  }, [p.ideas]);
  const power = (m: Mat) => sum(m.flat().map((v) => v * v));
  const fits = useMemo(() => range(D + 1).map((r) => (r === 0 ? target.map((row) => row.map(() => 0)) : r === D ? target : lowRank(target, r))), [target]);
  const left = useMemo(() => fits.map((f) => power(target.map((row, i) => row.map((v, j) => v - f[i][j]))) / power(target)), [fits, target]);
  const got = 1 - left[p.r];
  const b = BASES[p.base as keyof typeof BASES];
  const adapter = b.perRank * p.r;
  const plans = [["Full fine-tuning", b.n * 16, C.pos], ["LoRA", b.n * 2 + adapter * 16, C.neg], ["QLoRA, base in 4 bits", b.n * 0.5 + adapter * 16, C.goal]] as const;
  const show = (m: Mat, label: string) => <Cells m={m} max={3} size={14} show={false} label={label} />;
  return (
    <Bench p={p}
      stage={
        <>
          <div className="grid grid-cols-3 gap-3 rounded-lg bg-bench-deep p-3 text-sm sm:gap-5 sm:p-4">
            <div><p className="mb-2 min-h-10 font-semibold">The change we want</p>{show(target, "Wanted change to the weights")}</div>
            <div><p className="mb-2 min-h-10 font-semibold text-goal">What rank {p.r} can do</p>{show(fits[p.r], "Low-rank version of the change")}</div>
            <div><p className="mb-2 min-h-10 font-semibold text-bench-soft">Still missing</p>{show(target.map((row, i) => row.map((v, j) => v - fits[p.r][i][j])), "Difference")}</div>
          </div>
          <Plot x={[0, D]} y={[0, 1.3]} h={180} label="Share of the change captured at each rank" yLabel="share of the change captured" xLabel="rank">
            <Curve pts={left.map((v, i) => [i, 1 - v])} color={C.goal} />
            <Dot x={p.r} y={got} r={7} color={C.goal} />
          </Plot>
          <div><p className="mb-2 text-sm text-bench-soft">Memory to tune a real model with this rank</p><Odds items={plans.map(([name, m, color]) => ({ name, p: m, color, note: size(m) }))} max={plans[0][1]} /></div>
        </>
      }
      readout={[{ label: "Change captured", value: pct(got), tone: "goal" }, { label: "Numbers to train here", value: `${2 * D * p.r} of ${D * D}` }, { label: `Trained in the ${b.name} model`, value: `${fmt((adapter / b.n) * 100, 2)}%`, tone: "neg" }]}
      say={2 * D * p.r >= D * D ? "At this rank the two thin matrices hold as many numbers as the full one, or more. Nothing is saved." : got > 0.95 ? "Two thin matrices are enough to describe nearly all of the change. The rest is noise that you would not want to learn anyway." : "The change contains more independent directions than this rank can hold. Raise the rank until the third picture goes grey."}
    >
      <Slider label="Rank" min={1} max={D} step={1} value={p.r} onChange={(r) => set({ r })} />
      <Slider label="Independent directions in the wanted change" min={1} max={12} step={1} value={p.ideas} onChange={(ideas) => set({ ideas })} />
      <Wide><Choice label="Model to tune" value={p.base} options={Object.entries(BASES).map(([k, x]) => [k, `${x.name} weights`] as const)} onChange={(base) => set({ base })} /></Wide>
    </Bench>
  );
}

/* ----------------------------------------------------------- compression */
const EXAM = dataset("circle", 300, 0.08, 5);
const PRACTICE = dataset("circle", 100, 0.06, 31).map((q) => ({ x: [q.x, q.y], y: q.c }));
const accuracy = (net: Net) => mean(EXAM.map((q) => +(predict(net, [q.x, q.y]) >= 0.5 === !!q.c)));
/** Which weights stay: the largest ones, or a random selection. Biases are always kept. */
function keepMask(net: Net, cut: number, random: number | null): boolean[] {
  const w = net.W.flat(2);
  const order = random === null ? range(w.length).sort((a, b) => Math.abs(w[a]) - Math.abs(w[b])) : shuffle(range(w.length), rng(random));
  const gone = new Set(order.slice(0, Math.round(cut * w.length)));
  return flatten(net).map((_, i) => !gone.has(i));
}
function masked(net: Net, keep: boolean[]): Net {
  const out = copyNet(net);
  unflatten(out, flatten(out).map((v, i) => (keep[i] ? v : 0)));
  return out;
}
function retrain(net: Net, keep: boolean[]): Net {
  let out = masked(net, keep);
  const o = optInit(keep.length);
  const r = rng(9);
  for (let i = 0; i < 60; i++) { trainEpoch(out, o, PRACTICE, { opt: "adam", lr: 0.02 }, r); out = masked(out, keep); }
  return out;
}
const CUTS = range(20).map((i) => i * 0.05);
export function Pruning() {
  const [p, set] = useParams({ cut: 0.3, how: "small" as string, again: false });
  const full = useTrained("circle", 10, 120);
  const curves = useMemo(() => ({
    small: CUTS.map((c) => accuracy(masked(full, keepMask(full, c, null)))),
    random: CUTS.map((c) => mean(range(8).map((s) => accuracy(masked(full, keepMask(full, c, s + 1)))))),
  }), [full]);
  const net = useMemo(() => {
    const keep = keepMask(full, p.cut, p.how === "random" ? 3 : null);
    return p.again ? retrain(full, keep) : masked(full, keep);
  }, [full, p.cut, p.how, p.again]);
  const total = full.W.flat(2).length;
  const left = net.W.flat(2).filter(Boolean).length;
  const acc = accuracy(net);
  return (
    <Bench p={p}
      stage={
        <>
          <NetGraph net={net} h={270} />
          <div className="grid gap-3 sm:grid-cols-2">
            <figure><Plot x={[-1.15, 1.15]} y={[-1.15, 1.15]} axes={false} w={280} h={200} label="Decisions of the pruned network"><Field f={(x, y) => 2 * predict(net, [x, y]) - 1} n={36} /><Points pts={EXAM.slice(0, 90)} r={3} faint /></Plot><figcaption className="mt-1 text-xs text-bench-soft">What the pruned network decides</figcaption></figure>
            <figure>
              <Plot x={[0, 1]} y={[0.4, 1.02]} w={280} h={200} label="Accuracy against share of weights removed">
                <Curve pts={CUTS.map((c, i) => [c, curves.small[i]])} color={C.goal} />
                <Curve pts={CUTS.map((c, i) => [c, curves.random[i]])} color={C.soft} dash="5 4" />
                <Dot x={p.cut} y={acc} r={6} color={p.again ? C.pos : C.ink} />
              </Plot>
              <figcaption className="mt-1 text-xs text-bench-soft">Accuracy by share removed. <span className="text-goal">Smallest first</span>, dashed: at random (average of 8). The dot is your network.</figcaption>
            </figure>
          </div>
        </>
      }
      readout={[{ label: "Weights left", value: `${left} of ${total}` }, { label: "Accuracy on new points", value: pct(acc), tone: "goal" }, { label: "Before pruning", value: pct(accuracy(full)) }]}
      say={p.again ? "After cutting, the remaining weights were trained a little more. They take over the work of those that are gone." : p.how === "random" ? "Random cuts hit important connections as often as useless ones." : "The weakest connections go first. Many of them never mattered much."}
    >
      <Slider label="Share of weights removed" min={0} max={0.95} step={0.05} value={p.cut} show={pct} onChange={(cut) => set({ cut })} />
      <Choice label="Which go first" value={p.how} options={[["small", "The smallest"], ["random", "Random ones"]] as const} onChange={(how) => set({ how })} />
      <Toggle label="Train a little more after cutting" on={p.again} onChange={(again) => set({ again })} />
    </Bench>
  );
}

/* ------------------------------------------------------------- inference */
const SAID = ["The", "cat", "sat", "on", "the", "mat", "and", "fell", "fast", "asleep"];
const PROMPT_LEN = 4;
const HW = { band: 3.3e12, ops: 300e12, ram: 80 * GB };
const M8 = { n: 8e9, kv: 2 * 32 * 1024 * 2 };
export function Inference() {
  const [p, set] = useParams({ cache: true, batch: 8, context: 2000, small: false, at: 6, playing: false });
  const last = SAID.length - PROMPT_LEN;
  useTicker(p.playing && p.at < last, () => set({ at: p.at + 1 }), 2);
  const weights = M8.n * (p.small ? 0.5 : 2);
  const at = (batch: number) => {
    const reads = weights + batch * M8.kv * p.context;
    const tokens = batch * (p.cache ? 1 : p.context);
    const time = Math.max((p.cache ? reads : weights) / HW.band, (2 * M8.n * tokens) / HW.ops);
    return { time, memory: weights + (p.cache ? batch * M8.kv * p.context : 0) };
  };
  const now = at(p.batch);
  const fits = now.memory <= HW.ram;
  const fit = range(9).filter((i) => at(2 ** i).memory <= HW.ram);
  const best = Math.max(...range(9).map((i) => 2 ** i / at(2 ** i).time));
  const work = sum(range(p.at).map((i) => (p.cache && i ? 1 : PROMPT_LEN + i)));
  return (
    <Bench p={p}
      stage={
        <>
          <div className="rounded-lg bg-bench-deep p-4">
            <p className="mb-3 text-sm text-bench-soft">Each row is one step. <b className="text-pos">Orange</b> words are worked out in that step, <b className="text-neg">blue</b> ones come from the cache, and the green one is written.</p>
            <div className="space-y-1 overflow-x-auto">
              {range(last).map((i) => (
                <div key={i} className={cn("flex gap-1 transition-opacity", i >= p.at && "opacity-10")}>
                  {SAID.slice(0, PROMPT_LEN + i + 1).map((w, j) => {
                    const fresh = j === PROMPT_LEN + i;
                    const cached = p.cache && i > 0 && j < PROMPT_LEN + i - 1;
                    return <span key={j} className="w-9 shrink-0 rounded-sm py-1 text-center text-[11px] font-semibold text-bench sm:w-12 sm:text-xs" style={{ background: fresh ? C.goal : cached ? C.neg : C.pos, opacity: cached ? 0.55 : 1 }}>{w}</span>;
                  })}
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm">Words processed for these {p.at} steps: <b className="tabular-nums">{work}</b></p>
          </div>
          <Plot x={[0, 8]} y={[0, best * 1.15]} h={210} axes={false} label="Total tokens per second against batch size">
            {range(9).map((i) => <Bar key={i} x={i * 0.88 + 0.5} width={0.6} y={2 ** i / at(2 ** i).time} color={2 ** i === p.batch ? C.goal : fit.includes(i) ? C.neg : C.line} opacity={2 ** i === p.batch ? 1 : 0.6} />)}
            {range(9).map((i) => <Note key={i} x={i * 0.88 + 0.5} y={0} dy={-6} anchor="middle" size={11}>{2 ** i}</Note>)}
            <Note x={0} y={best * 1.15} dx={12} dy={20} color={C.soft}>total tokens per second, by number of users served together</Note>
            {fit.length < 9 && <Note x={0} y={best * 1.15} dx={12} dy={38} color={C.soft} size={12}>dark bars do not fit into 80 GB</Note>}
          </Plot>
        </>
      }
      readout={[{ label: "Each user gets", value: fits ? `${fmt(1 / now.time, 1)} tokens/s` : "does not fit", tone: "goal" }, { label: "All users together", value: fits ? `${fmt(p.batch / now.time, 0)} tokens/s` : "does not fit", tone: "neg" }, { label: "Memory", value: size(now.memory), tone: fits ? "ink" : "pos" }]}
      say={!fits ? "The caches of all these conversations do not fit next to the model. Serve fewer users, shorten the texts, or shrink the weights." : !p.cache ? "Without a cache, every new word means reading the whole conversation again from the start." : p.batch < 4 ? "With so few users, the GPU mostly fetches the same weights again and again for a single word each time." : "The weights are fetched once per step, whoever is waiting. The more people share a step, the cheaper each word gets."}
    >
      <Wide><Transport play="Write" playing={p.playing && p.at < last} onPlay={(playing) => set({ playing, at: p.at >= last ? 0 : p.at })} onStep={() => set({ at: Math.min(last, p.at + 1) })} onReset={() => set({ at: 0, playing: false })} /></Wide>
      <Toggle label="Keep keys and values in a cache" on={p.cache} onChange={(cache) => set({ cache })} />
      <Toggle label="Store the weights in 4 bits instead of 16" on={p.small} onChange={(small) => set({ small })} />
      <Slider label="Users served together" min={0} max={8} step={1} value={Math.log2(p.batch)} show={() => String(p.batch)} onChange={(v) => set({ batch: 2 ** v })} />
      <Slider label="Tokens in each conversation" min={500} max={32000} step={500} value={p.context} onChange={(context) => set({ context })} />
    </Bench>
  );
}

/* --------------------------------------------------------------- edge ai */
/** Memory left for a model and rough memory speed, in GB and GB/s. */
const DEVICES = {
  board: { name: "Raspberry Pi 5, 8 GB", ram: 6, band: 15 },
  phone: { name: "Recent phone, 12 GB", ram: 6, band: 60 },
  laptop: { name: "Laptop, 32 GB", ram: 24, band: 120 },
  desktop: { name: "Gaming PC, 24 GB card", ram: 22, band: 1000 },
} as const;
const SIZES = [0.5, 1, 3, 8, 14, 32, 70];
const OVERHEAD = 0.7;
/** Reads 64 MB several times and reports bytes per second: a lower limit, since it uses one thread. */
function readSpeed(): number {
  const a = new Float64Array(8e6).fill(1);
  let s = 0;
  const t = performance.now();
  for (let k = 0; k < 6; k++) for (let i = 0; i < a.length; i += 4) s += a[i] + a[i + 1] + a[i + 2] + a[i + 3];
  return s ? (6 * a.byteLength) / ((performance.now() - t) / 1000) : 0;
}
export function EdgeAi() {
  const [p, set] = useParams({ device: "phone" as string, bits: 4, model: 2 });
  const [mine, setMine] = useState<number | null>(null);
  const d = DEVICES[p.device as keyof typeof DEVICES];
  const need = (b: number) => (b * p.bits) / 8 + OVERHEAD;
  const rate = (b: number) => d.band / ((b * p.bits) / 8);
  const chosen = SIZES[p.model];
  const fits = need(chosen) <= d.ram;
  return (
    <Bench p={p}
      stage={
        <>
          <ul className="space-y-1.5 rounded-lg bg-bench-deep p-4">
            {SIZES.map((b, i) => {
              const ok = need(b) <= d.ram;
              return (
                <li key={b}>
                  <button type="button" aria-pressed={i === p.model} onClick={() => set({ model: i })} className={cn("grid w-full grid-cols-[4.2rem_1fr_6.2rem] items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm", i === p.model ? "bg-bench-line" : "hover:bg-bench-raise")}>
                    <b>{b} billion</b>
                    <span className="relative h-4 overflow-hidden rounded-sm bg-bench-raise"><span className="block h-full" style={{ width: pct(clamp(need(b) / (d.ram * 1.5), 0, 1)), background: ok ? C.goal : C.pos }} /><span className="absolute inset-y-0 border-l-2 border-bench-ink" style={{ left: pct(1 / 1.5) }} /></span>
                    <span className="text-right tabular-nums">{ok ? `${fmt(rate(b), rate(b) < 10 ? 1 : 0)} tokens/s` : "too big"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-bench-soft">Bars: memory needed, including {fmt(OVERHEAD, 1)} GB of working space. White line: memory free for a model ({d.ram} GB). Speeds are upper limits from memory speed alone.</p>
        </>
      }
      readout={[{ label: "Memory needed", value: `${fmt(need(chosen), 1)} of ${d.ram} GB`, tone: fits ? "ink" : "pos" }, { label: "At most", value: fits ? `${fmt(rate(chosen), 1)} tokens/s` : "will not run", tone: "goal" }, { label: "Comfortable reading", value: "about 5 tokens/s" }]}
      say={!fits ? "It does not fit. Use fewer bits, a smaller model or a larger device." : rate(chosen) < 5 ? "It runs, but slower than most people read." : "It fits and writes faster than you read. For each token, all the weights have to pass from memory to the processor, so memory speed sets the limit."}
    >
      <Wide><Choice label="Device" value={p.device} options={Object.entries(DEVICES).map(([k, x]) => [k, x.name] as const)} onChange={(device) => set({ device })} /></Wide>
      <Choice label="Bits per weight" value={String(p.bits)} options={[["16", "16"], ["8", "8"], ["4", "4"], ["2", "2"]] as const} onChange={(v) => set({ bits: Number(v) })} />
      <div>
        <LabButton onClick={() => setMine(readSpeed())}>Measure this device</LabButton>
        {mine !== null && <p className="mt-2 text-sm text-bench-soft" aria-live="polite">One browser thread reads <b className="text-bench-ink">{fmt(mine / GB, 1)} GB/s</b> here. That alone would allow about {fmt(mine / GB / ((chosen * p.bits) / 8), 1)} tokens/s with the chosen model. A real app uses all cores and does several times better.</p>}
      </div>
    </Bench>
  );
}

/* ------------------------------------------------------------ deployment */
const SERVE = 0.25;
const COUNT = 3000;
/** First come, first served: random arrivals, random working times, several servers. */
function queue(rate: number, servers: number, burst: boolean) {
  const r = rng(77);
  let t = 0;
  const free: Vec = range(servers).map(() => 0);
  return range(COUNT).map((i) => {
    const busy = burst && i > COUNT * 0.4 && i < COUNT * 0.6;
    t += -Math.log(1 - r()) / (rate * (busy ? 2 : 1));
    const work = SERVE * Math.exp(normal(r, -0.18, 0.6));
    const k = argmax(free.map((v) => -v));
    const start = Math.max(t, free[k]);
    free[k] = start + work;
    return { t, wait: start - t, total: free[k] - t };
  });
}
const quantile = (v: Vec, q: number) => [...v].sort((a, b) => a - b)[Math.floor(q * (v.length - 1))];
export function Deployment() {
  const [p, set] = useParams({ rate: 10, servers: 4, burst: false });
  const run = useMemo(() => queue(p.rate, p.servers, p.burst), [p.rate, p.servers, p.burst]);
  const all = run.map((q) => q.total);
  const [mid, slow] = [quantile(all, 0.5), quantile(all, 0.95)];
  const load = (p.rate * SERVE) / p.servers;
  const top = Math.max(1, quantile(all, 0.99) * 1.2);
  const end = run[COUNT - 1].t;
  const bins = range(28).map((i) => all.filter((v) => Math.min(27, Math.floor((v / top) * 28)) === i).length / COUNT);
  return (
    <Bench p={p}
      stage={
        <>
          <Plot x={[0, end]} y={[0, top]} h={240} label="Waiting plus working time of each request" xLabel="time, seconds" yLabel="seconds until the answer">
            {run.filter((_, i) => i % 3 === 0).map((q, i) => <Dot key={i} x={q.t} y={Math.min(q.total, top)} r={2} color={q.wait > 0.02 ? C.pos : C.neg} opacity={0.65} />)}
            <Seg a={[0, slow]} b={[end, slow]} color={C.goal} width={2} /><Note x={end} y={slow} dx={-6} dy={-6} anchor="end" color={C.goal}>95% are faster than this</Note>
          </Plot>
          <Plot x={[0, top]} y={[0, Math.max(...bins) * 1.1]} h={150} axes={false} label="How the times are spread">
            {bins.map((v, i) => <Bar key={i} x={((i + 0.5) / 28) * top} width={(top / 28) * 0.85} y={v} color={(i / 28) * top > slow ? C.goal : C.soft} />)}
            <Seg a={[mid, 0]} b={[mid, 1]} color={C.ink} dash="4 4" /><Note x={mid} y={Math.max(...bins) * 1.1} dx={6} dy={16}>half are faster</Note>
          </Plot>
        </>
      }
      readout={[{ label: "Typical (median)", value: seconds(mid) }, { label: "Slowest 5% take over", value: seconds(slow), tone: "goal" }, { label: "Servers busy", value: load >= 1 ? "overloaded" : pct(load), tone: load > 0.8 ? "pos" : "neg" }, { label: "Cost of 1,000 requests at $2 an hour each", value: `$${fmt((p.servers * 2) / (p.rate * 3.6), 2)}` }]}
      say={load >= 1 ? "More work arrives than can be done. The queue grows without end, and so does the wait." : load > 0.8 ? "Nearly full. Requests arrive at random moments, so small crowds form, and with no slack they take long to clear." : p.burst ? "For a while in the middle, twice as many requests arrive. Watch how long the queue takes to recover." : "Blue requests were served at once, orange ones had to wait. Each takes about a quarter of a second of real work."}
    >
      <Slider label="Requests per second" min={2} max={40} step={1} value={p.rate} onChange={(rate) => set({ rate })} />
      <Slider label="Servers" min={1} max={16} step={1} value={p.servers} onChange={(servers) => set({ servers })} />
      <Toggle label="A rush in the middle: twice the traffic" on={p.burst} onChange={(burst) => set({ burst })} />
    </Bench>
  );
}
