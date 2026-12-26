"use client";

import { useMemo, useState } from "react";
import { clamp, convolve, mean, pool, range, scan, sigmoid, softmax, topEigen, transpose, type Mat } from "@/lib/ml";
import { cn, fmt } from "@/lib/utils";
import { closest, corpus, embed } from "@/lib/words";
import { Bench, C, Cells, Choice, diverge, LabButton, Odds, Pixels, Plot, Slider, Toggle, Transport, Trend, Wide, useFrame, useParams, useTicker } from "./kit";

/* --------------------------------------------------------------------- CNN */
const N = 28;
const blank = (): Mat => range(N).map(() => range(N).map(() => 0));
const stroke = (img: Mat, pts: [number, number][]) => {
  for (let s = 1; s < pts.length; s++) for (let t = 0; t <= 40; t++) {
    const [x, y] = [0, 1].map((k) => pts[s - 1][k] + ((pts[s][k] - pts[s - 1][k]) * t) / 40);
    dab(img, x, y);
  }
  return img;
};
function dab(img: Mat, x: number, y: number) {
  for (let i = Math.floor(y) - 2; i <= y + 2; i++) for (let j = Math.floor(x) - 2; j <= x + 2; j++)
    if (img[i]?.[j] !== undefined) img[i][j] = Math.max(img[i][j], clamp(1.9 - Math.hypot(i - y, j - x), 0, 1));
}
const PICTURES: Record<string, { name: string; make: () => Mat }> = {
  seven: { name: "7", make: () => stroke(blank(), [[6, 6], [21, 6], [12, 22]]) },
  ring: { name: "Ring", make: () => stroke(blank(), range(25).map((i) => [14 + 8 * Math.cos((i * Math.PI) / 12), 14 + 8 * Math.sin((i * Math.PI) / 12)] as [number, number])) },
  house: { name: "House", make: () => stroke(stroke(blank(), [[6, 13], [14, 5], [22, 13]]), [[8, 13], [8, 23], [20, 23], [20, 13]]) },
  fade: { name: "Fade", make: () => range(N).map(() => range(N).map((j) => j / (N - 1))) },
};
const KERNELS: Record<string, { name: string; k: number[] }> = {
  vertical: { name: "Upright edges", k: [-1, 0, 1, -2, 0, 2, -1, 0, 1] },
  horizontal: { name: "Flat edges", k: [-1, -2, -1, 0, 0, 0, 1, 2, 1] },
  outline: { name: "Outlines", k: [-1, -1, -1, -1, 8, -1, -1, -1, -1] },
  blur: { name: "Blur", k: [1, 1, 1, 1, 1, 1, 1, 1, 1].map((v) => v / 9) },
  same: { name: "Copy", k: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
};
export function Convolution() {
  const [p, set] = useParams({ pic: "seven" as string, kernel: "vertical" as string, stride: 1, size: 2, how: "max" as string, pos: 9999, playing: false });
  const [own, setOwn] = useState<Mat | null>(null);
  const [edit, setEdit] = useState<{ of: string; k: number[] } | null>(null);
  const img = useMemo(() => (p.pic === "own" && own ? own : (PICTURES[p.pic] ?? PICTURES.seven).make()), [p.pic, own]);
  const flat = edit?.of === p.kernel ? edit.k : KERNELS[p.kernel].k;
  const K = range(3).map((i) => flat.slice(i * 3, i * 3 + 3));
  const out = convolve(img, K, p.stride);
  const cells = out.length * out[0].length;
  const pos = Math.min(p.pos, cells - 1);
  const [i, j] = [Math.floor(pos / out[0].length), pos % out[0].length];
  const top = Math.max(0.5, Math.max(...flat.map(Math.abs)) * (p.kernel === "blur" ? 1 : 1.6));
  const relu = out.map((r) => r.map((v) => Math.max(0, v)));
  const pooled = pool(relu, p.size, p.how as "max" | "mean");
  const shown = p.pos >= cells ? out : out.map((r, a) => r.map((v, b) => (a * r.length + b <= pos ? v : NaN)));
  useTicker(p.playing, () => (pos >= cells - 1 && p.pos < 9999 ? set({ playing: false, pos: 9999 }) : set({ pos: p.pos >= 9999 ? 0 : p.pos + (p.stride === 1 ? 3 : 1) })), 30);
  const paint = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const next = (p.pic === "own" && own ? own : blank()).map((r) => [...r]);
    dab(next, ((e.clientX - b.left) / b.width) * N - 0.5, ((e.clientY - b.top) / b.height) * N - 0.5);
    setOwn(next);
    if (p.pic !== "own") set({ pic: "own", pos: 9999, playing: false });
  };
  const upload = async (file?: File) => {
    if (!file) return;
    const bmp = await createImageBitmap(file).catch(() => null);
    if (!bmp) return;
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d")!;
    const s = Math.min(bmp.width, bmp.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data;
    setOwn(range(N).map((a) => range(N).map((b) => { const q = (a * N + b) * 4; return (0.299 * d[q] + 0.587 * d[q + 1] + 0.114 * d[q + 2]) / 255; })));
    set({ pic: "own", pos: 9999, playing: false });
  };
  const win = { left: `${(j * p.stride / N) * 100}%`, top: `${(i * p.stride / N) * 100}%`, width: `${300 / N}%`, height: `${300 / N}%` };
  const patch = range(3).map((a) => range(3).map((b) => img[i * p.stride + a][j * p.stride + b]));
  return (
    <Bench
      stage={
        <>
          <div className="grid grid-cols-3 gap-3 text-xs text-bench-soft">
            <figure>
              <div className="relative cursor-crosshair touch-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); paint(e); }} onPointerMove={(e) => e.buttons > 0 && paint(e)}>
                <Pixels m={img} label="The picture, 28 by 28 pixels. You can draw on it." />
                <span className="pointer-events-none absolute border-2 border-goal" style={win} />
              </div>
              <figcaption className="mt-1.5">Picture, {N}×{N}. Draw on it.</figcaption>
            </figure>
            <figure><Pixels m={shown} signed top={top} label="The feature map" /><figcaption className="mt-1.5">Feature map, {out.length}×{out[0].length}</figcaption></figure>
            <figure><Pixels m={pooled} top={Math.max(0.01, ...pooled.flat())} label="After ReLU and pooling" /><figcaption className="mt-1.5">ReLU and pooling, {pooled.length}×{pooled[0].length}</figcaption></figure>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <div className="w-28 shrink-0"><Cells label="Pixels under the window" m={patch} max={1} size={36} color={(v) => { const g = 12 + v * 235; return `rgb(${g},${g},${g})`; }} /></div>
            <span aria-hidden>×</span>
            <div className="w-28 shrink-0"><Cells label="The filter. Tap a number to raise it" m={K} max={Math.max(1, ...flat.map(Math.abs))} size={36} onCell={(a, b) => setEdit({ of: p.kernel, k: flat.map((v, q) => (q === a * 3 + b ? (v >= 3 ? -3 : Math.round(v) + 1) : v)) })} /></div>
            <span>added up = <b className="text-lg tabular-nums" style={{ color: out[i][j] >= 0 ? C.pos : C.neg }}>{fmt(out[i][j])}</b></span>
          </div>
        </>
      }
      say="The lime window slides over the picture. At every stop, nine pixels are multiplied by the nine numbers of the filter and added up. That sum becomes one pixel of the feature map. Tap a number in the filter to change it."
    >
      <Wide>
        <div className="flex flex-wrap gap-2">
          <Transport play="Slide the filter" playing={p.playing} onPlay={(playing) => set({ playing })} onStep={() => set({ pos: p.pos >= cells - 1 ? 0 : p.pos + 1 })} />
          <label className="inline-flex min-h-10 cursor-pointer items-center rounded-md bg-bench-raise px-4 text-sm font-semibold focus-within:outline-2 hover:bg-bench-line">Use your own photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} /></label>
          <LabButton onClick={() => { setOwn(blank()); set({ pic: "own", pos: 9999 }); }}>Clear</LabButton>
        </div>
      </Wide>
      <Choice label="Picture" value={p.pic} options={Object.entries(PICTURES).map(([k, v]) => [k, v.name] as const)} onChange={(pic) => set({ pic, pos: 9999 })} />
      <Choice label="Filter" value={p.kernel} options={Object.entries(KERNELS).map(([k, v]) => [k, v.name] as const)} onChange={(kernel) => { setEdit(null); set({ kernel }); }} />
      <Slider label="Stride: pixels moved per step" min={1} max={3} step={1} value={p.stride} onChange={(stride) => set({ stride, pos: 9999 })} />
      <div className="flex flex-wrap items-end gap-4"><div className="flex-1"><Slider label="Pooling block" min={1} max={4} step={1} value={p.size} onChange={(size) => set({ size })} show={(v) => `${v}×${v}`} /></div><Choice label="Keep the" value={p.how} options={[["max", "Largest"], ["mean", "Average"]]} onChange={(how) => set({ how })} /></div>
    </Bench>
  );
}

/* --------------------------------------------------------------------- RNN */
const T = 14;
const bit = (mask: number, t: number) => (mask >> t) & 1;
export function Recurrent() {
  const [p, set] = useParams({ w: 0.8, u: 1, taps: 1, act: "tanh" as string, t: T, playing: false });
  const f = p.act === "tanh" ? Math.tanh : (z: number) => z;
  const h = [0];
  range(T).forEach((t) => h.push(f(p.w * h[t] + p.u * bit(p.taps, t))));
  const g = range(T).map(() => 1);
  for (let t = T - 2; t >= 0; t--) g[t] = g[t + 1] * p.w * (p.act === "tanh" ? 1 - h[t + 2] ** 2 : 1);
  useTicker(p.playing, () => (p.t >= T ? set({ playing: false }) : set({ t: p.t + 1 })), 4);
  const X = (t: number) => 26 + t * 39.2;
  const last = h[T];
  return (
    <Bench
      stage={
        <>
          <svg viewBox="0 0 560 178" role="group" aria-label="One small network repeated over fourteen moments" className="w-full rounded-lg bg-bench-deep select-none">
            {range(T).map((t) => {
              const seen = t < p.t;
              return (
                <g key={t}>
                  {t > 0 && <path d={`M${X(t - 1) + 14} 62H${X(t) - 15}`} stroke={seen ? diverge(clamp(h[t] * 1.4, -1, 1)) : C.line} strokeWidth={5} />}
                  <path d={`M${X(t)} 122V80`} stroke={bit(p.taps, t) && seen ? C.pos : C.line} strokeWidth={3} />
                  <circle cx={X(t)} cy={62} r={16} fill={seen ? diverge(clamp(h[t + 1], -1, 1)) : C.raise} stroke={t === p.t - 1 ? C.goal : C.soft} strokeWidth={t === p.t - 1 ? 3 : 1} />
                  <text x={X(t)} y={66} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={seen && Math.abs(h[t + 1]) > 0.62 ? C.bench : C.ink}>{seen ? (Math.abs(h[t + 1]) >= 100 ? "big" : fmt(h[t + 1], Math.abs(h[t + 1]) >= 10 ? 0 : 2)) : ""}</text>
                  <g role="checkbox" aria-checked={!!bit(p.taps, t)} aria-label={`Sound at moment ${t + 1}`} tabIndex={0} className="cursor-pointer" onClick={() => set({ taps: p.taps ^ (1 << t) })} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); set({ taps: p.taps ^ (1 << t) }); } }}>
                    <rect x={X(t) - 16} y={122} width={32} height={32} rx={6} fill={bit(p.taps, t) ? C.pos : C.raise} stroke={C.line} />
                    <text x={X(t)} y={143} textAnchor="middle" fontSize={13} fontWeight={700} fill={bit(p.taps, t) ? C.bench : C.soft}>{bit(p.taps, t)}</text>
                  </g>
                </g>
              );
            })}
            <text x={10} y={28} fontSize={12} fill={C.soft}>memory, passed along from left to right</text><text x={10} y={171} fontSize={12} fill={C.soft}>input at each moment (tap to change)</text>
          </svg>
          <Trend h={110} series={[{ v: g.map((v) => Math.min(5, Math.abs(v))), color: C.neg }]} max={Math.min(5, Math.max(1, ...g.map(Math.abs)))} label="How strongly the end depends on each moment" xName="how much the final memory still depends on each moment" />
        </>
      }
      readout={[{ label: "Memory at the end", value: Math.abs(last) > 999 ? last.toExponential(1) : fmt(last, 3), tone: "pos" }, { label: "Influence of moment 1 on the end", value: Math.abs(g[0]) < 0.001 && g[0] !== 0 ? g[0].toExponential(0) : fmt(g[0], 3), tone: "neg" }]}
      say={p.act === "linear" && Math.abs(p.w) > 1 ? "Without the squashing, anything above 1 grows with every step. Fifty more steps and the number no longer fits in the computer." : Math.abs(p.w) < 0.95 ? "Each step keeps only part of the memory. A few steps later the first sound is nearly forgotten, and training gets no hint that it mattered." : "Close to 1, the memory lasts longest. But it is a knife edge, and tanh still wears it down."}
    >
      <Wide><Transport play="Play through time" playing={p.playing} onPlay={(playing) => set(playing && p.t >= T ? { playing, t: 0 } : { playing })} onStep={() => set({ t: p.t >= T ? 1 : p.t + 1 })} onReset={() => set({ taps: 1, t: T, playing: false })} /></Wide>
      <Slider label="How much memory is kept (recurrent weight)" min={-1.5} max={1.5} step={0.05} value={p.w} onChange={(w) => set({ w })} />
      <Slider label="How loud the input is" min={0} max={2} step={0.1} value={p.u} onChange={(u) => set({ u })} />
      <Choice label="Squash the memory?" value={p.act} options={[["tanh", "With tanh"], ["linear", "Not at all"]]} onChange={(act) => set({ act })} />
    </Bench>
  );
}

/* ---------------------------------------------------------- LSTM and GRU */
const VALUES = [0.9, -0.4, 0.3, -0.8, 0.5, 0.2, -0.6, 0.7, -0.2, 0.4, -0.9, 0.1, 0.6, -0.3];
export function Gates() {
  const [p, set] = useParams({ keep: 5, write: 10, flags: 1, kind: "lstm" as string });
  const flag = range(T).map((t) => bit(p.flags, t));
  const inp = flag.map((m) => sigmoid(p.write * (m - 0.5)));
  const fgt = flag.map((m, t) => (p.kind === "gru" ? 1 - inp[t] : sigmoid(p.keep - (p.keep + 5) * m * (p.write / 10))));
  const cell = scan(VALUES, 0, (c, v, t) => fgt[t] * c + inp[t] * v);
  const rnn = scan(VALUES, 0, (c, v, t) => Math.tanh(0.8 * c + 0.6 * v * flag[t]));
  const lastFlag = flag.lastIndexOf(1);
  const target = lastFlag < 0 ? 0 : VALUES[lastFlag];
  const rows = ["value", "remember!", ...(p.kind === "gru" ? ["update gate"] : ["input gate", "forget gate"]), "gated memory", "plain RNN"];
  const M = [VALUES, flag, inp, ...(p.kind === "gru" ? [] : [fgt]), cell, rnn];
  return (
    <Bench
      stage={
        <>
          <Cells label="Gates and memory over fourteen moments. Tap the second row to say which values matter" m={M} max={1} rows={rows} cols={range(T).map((t) => String(t + 1))} size={33} digits={1} onCell={(i, t) => i === 1 && set({ flags: p.flags ^ (1 << t) })} mark={(i, t) => i === 1 && t === lastFlag} />
          <Trend h={130} min={-1} max={1} series={[{ v: range(T).map(() => target), color: C.goal, name: "what it should remember" }, { v: cell, color: C.pos, name: p.kind === "gru" ? "GRU" : "LSTM" }, { v: rnn, color: C.neg, name: "plain RNN" }]} label="Memory over time" />
        </>
      }
      readout={[{ label: "Should remember", value: fmt(target), tone: "goal" }, { label: `${p.kind === "gru" ? "GRU" : "LSTM"} at the end`, value: fmt(cell[T - 1]), tone: "pos" }, { label: "Plain RNN at the end", value: fmt(rnn[T - 1]), tone: "neg" }]}
      say="Tap the “remember!” row to mark a value that matters. A gate near 1 is open, near 0 is shut. When the input gate is shut and the forget gate is open, the memory passes through untouched."
    >
      <Slider label="How decisively the gates open and shut" min={0} max={12} step={0.5} value={p.write} onChange={(write) => set({ write })} />
      {p.kind === "lstm" && <Slider label="Forget gate bias (higher keeps longer)" min={-1} max={8} step={0.5} value={p.keep} onChange={(keep) => set({ keep })} />}
      <Choice label="Cell" value={p.kind} options={[["lstm", "LSTM"], ["gru", "GRU"]]} onChange={(kind) => set({ kind })} />
      <LabButton onClick={() => set({ flags: 0 })}>Clear the marks</LabButton>
    </Bench>
  );
}

/* -------------------------------------------------------------- embeddings */
const SHOWN = "king queen man woman prince princess boy girl cat dog horse cow mouse rice bread mango apple tea milk paris rome delhi tokyo train bus palace castle garden field".split(" ");
function Words({ pts, on, near, onPick }: { pts: { word: string; x: number; y: number }[]; on: string; near: Set<string>; onPick: (w: string) => void }) {
  const { sx, sy } = useFrame();
  const spots = pts.map((q) => ({ word: q.word, px: sx(q.x), py: sy(q.y) }));
  // Push overlapping labels apart. Only the drawing moves, never the vectors.
  for (let k = 0; k < 120; k++) for (const a of spots) for (const b of spots) {
    const [dx, dy] = [b.px - a.px, b.py - a.py];
    if (a === b || Math.abs(dx) > 74 || Math.abs(dy) > 17) continue;
    const s = (17 - Math.abs(dy)) * 0.25 * (dy > 0 || (dy === 0 && a.word < b.word) ? 1 : -1);
    a.py = clamp(a.py - s, 12, 368); b.py = clamp(b.py + s, 12, 368);
    a.px = clamp(a.px - Math.sign(dx) * 0.6, 8, 490); b.px = clamp(b.px + Math.sign(dx) * 0.6, 8, 490);
  }
  return spots.map((q) => {
    const c = q.word === on ? C.goal : near.has(q.word) ? C.pos : C.soft;
    return <g key={q.word} className="cursor-pointer" onPointerDown={() => onPick(q.word)}><circle cx={q.px} cy={q.py} r={q.word === on ? 6 : 4} fill={c} /><text x={q.px + 7} y={q.py + 4} fontSize={13} fontWeight={600} fill={c} stroke={C.bench} strokeWidth={3} paintOrder="stroke">{q.word}</text></g>;
  });
}
export function Embeddings() {
  const [p, set] = useParams({ n: 600, word: "cat" as string, a: "king" as string, minus: "man" as string, plus: "woman" as string });
  const text = useMemo(() => corpus(p.n), [p.n]);
  const e = useMemo(() => embed(text, 8), [text]);
  const v = (w: string) => e.vec[e.words.indexOf(w)];
  const have = SHOWN.filter((w) => e.words.includes(w));
  const pts = useMemo(() => {
    const seen = SHOWN.filter((w) => e.words.includes(w));
    const V = seen.map((w) => { const q = e.vec[e.words.indexOf(w)]; const n = Math.hypot(...q) || 1; return q.map((x) => x / n); });
    const mu = transpose(V).map(mean);
    const Z = V.map((r) => r.map((x, j) => x - mu[j]));
    const cov = transpose(Z).map((a) => transpose(Z).map((b) => a.reduce((s, x, k) => s + x * b[k], 0)));
    const ax = topEigen(cov, 2).map((q) => q.vector);
    return seen.map((word, i) => ({ word, x: Z[i].reduce((s, z, k) => s + z * ax[0][k], 0), y: Z[i].reduce((s, z, k) => s + z * ax[1][k], 0) }));
  }, [e]);
  const on = have.includes(p.word) ? p.word : have[0];
  const near = closest(e, v(on), [on]).filter((x) => SHOWN.includes(x.word)).slice(0, 5);
  const known = [p.a, p.minus, p.plus].every((w) => e.words.includes(w));
  const sum = known ? closest(e, v(p.a).map((x, i) => x - v(p.minus)[i] + v(p.plus)[i]), [p.a, p.minus, p.plus]).filter((x) => SHOWN.includes(x.word)).slice(0, 3) : [];
  const spanX = Math.max(...pts.map((q) => Math.abs(q.x))) * 1.2;
  const spanY = Math.max(...pts.map((q) => Math.abs(q.y))) * 1.15;
  const select = (label: string, key: "a" | "minus" | "plus") => (
    <select aria-label={label} value={p[key]} onChange={(x) => set({ [key]: x.target.value })} className="min-h-9 rounded-md bg-bench-raise px-2 text-sm font-semibold">
      {SHOWN.map((w) => <option key={w}>{w}</option>)}
    </select>
  );
  return (
    <Bench
      stage={
        <>
          <Plot x={[-spanX, spanX]} y={[-spanY, spanY]} axes={false} h={380} label="Words placed by the company they keep"><Words pts={pts} on={on} near={new Set(near.map((x) => x.word))} onPick={(word) => set({ word })} /></Plot>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="mb-2 text-sm text-bench-soft">Closest to <b className="text-goal">{on}</b></p><Odds items={near.map((x) => ({ name: x.word, p: Math.max(0, x.sim), note: fmt(x.sim) }))} /></div>
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-1.5 text-sm">{select("Start from", "a")} − {select("Take away", "minus")} + {select("Add", "plus")} ≈</div>
              {known ? <Odds items={sum.map((x, i) => ({ name: x.word, p: Math.max(0, x.sim), note: fmt(x.sim), color: i ? C.soft : C.goal }))} /> : <p className="text-sm text-bench-soft">One of these words never came up in so few sentences.</p>}
            </div>
          </div>
        </>
      }
      say={<>Built in your browser, just now, from {p.n} simple sentences such as “{text[5]?.join(" ")}”. The program only counted which words occur together. Tap a word to see its neighbours. Dots are nudged apart a little so you can read them.</>}
    >
      <Slider label="Sentences read" min={30} max={900} step={15} value={p.n} onChange={(n) => set({ n })} />
    </Bench>
  );
}

/* --------------------------------------------------------------- attention */
const FEATS = ["alive", "a thing", "can be tired", "can be wide", "action"];
const KEYS: Record<string, number[]> = { animal: [2, 0, 2, 0.3, 0], street: [0, 2, 0, 2, 0], cross: [0, 0, 0, 0, 2], did: [0, 0, 0, 0, 0.8], not: [0, 0, 0, 0, 0.2] };
const SENT = "the animal did not cross the street because it was too".split(" ");
export function SoftLookup() {
  const [p, set] = useParams({ q0: 1, q1: 0.5, q2: 2, q3: 0, q4: 0, end: "tired" as string, sharp: 1, hard: false });
  const Q = [p.q0, p.q1, p.q2, p.q3, p.q4];
  const words = [...SENT, p.end];
  const keys = words.map((w) => KEYS[w] ?? [0, 0, 0, 0, 0]);
  const score = keys.map((k) => (k.reduce((s, v, i) => s + v * Q[i], 0) * p.sharp) / Math.sqrt(5));
  const weight = p.hard ? score.map((s, i) => +(i === score.indexOf(Math.max(...score)))) : softmax(score);
  const out = FEATS.map((_, f) => keys.reduce((s, k, i) => s + k[f] * weight[i], 0));
  const top = weight.indexOf(Math.max(...weight));
  return (
    <Bench
      stage={
        <>
          <div className="rounded-lg bg-bench-deep p-4">
            <p className="flex flex-wrap items-end gap-x-2 gap-y-3 text-lg">
              {words.map((w, i) => (
                <span key={i} className={cn("inline-flex flex-col items-center rounded px-1.5 py-1", w === "it" && "outline-2 outline-goal")} style={{ background: `color-mix(in srgb, ${C.pos} ${Math.round(weight[i] * 100)}%, transparent)`, color: weight[i] > 0.55 ? C.bench : undefined }}>
                  <span className="text-[0.7rem] tabular-nums opacity-80">{Math.round(weight[i] * 100)}%</span>{w}
                </span>
              ))}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Cells label="Keys: what each word offers" m={["animal", "street", "cross"].map((w) => KEYS[w])} rows={["animal", "street", "cross"]} cols={FEATS} size={38} max={2} />
            <div><p className="mb-2 text-sm text-bench-soft">What <b className="text-goal">it</b> now knows about itself</p><Odds max={2} items={FEATS.map((name, i) => ({ name, p: out[i], note: fmt(out[i]) }))} /></div>
          </div>
        </>
      }
      readout={[{ label: "“it” mostly looks at", value: words[top], tone: "goal" }]}
      say={p.sharp < 0.3 ? "With blunt scores, every word gets about the same share. The answer is a vague average of the sentence." : `The query asks for something. Each word's key is compared with it by a dot product, and softmax turns the scores into shares. Here “it” collects its meaning mostly from “${words[top]}”.`}
    >
      <Wide><Choice label="The sentence ends with" value={p.end} options={[["tired", "…too tired"], ["wide", "…too wide"]]} onChange={(end) => set(end === "tired" ? { end, q0: 1, q1: 0.5, q2: 2, q3: 0 } : { end, q0: 0, q1: 0.5, q2: 0, q3: 2 })} /></Wide>
      {FEATS.map((f, i) => <Slider key={f} label={`“it” looks for: ${f}`} min={-2} max={3} step={0.1} value={Q[i]} onChange={(v) => set({ [`q${i}`]: v })} />)}
      <Slider label="Sharpness of the scores" min={0} max={4} step={0.1} value={p.sharp} onChange={(sharp) => set({ sharp })} />
      <Toggle label="Pick only the best match (no softmax)" on={p.hard} onChange={(hard) => set({ hard })} />
    </Bench>
  );
}
