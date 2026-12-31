"use client";

import { useMemo, useState } from "react";
import { clamp, convolve, cosine, dataset, dot, flatten, makeNet, matmul, matvec, mean, normal, optInit, optStep, pool, predict, quantize, range, rng, sigmoid, softmax, solve, std, sum, topEigen, trainEpoch, transpose, unflatten, type Mat, type Net, type Vec } from "@/domains/ai/lib/ml";
import { cn, fmt } from "@/lib/utils";
import { blank, dab, N, PICTURES, stroke } from "./pictures";
import { useTrained } from "./trained";
import { Bar, Bench, C, Cells, Choice, copyNet, Curve, Dot, Field, HUES, LabButton, Note, Odds, Pixels, Plot, Points, Seg, Slider, Toggle, Transport, Wide, useParams, useSim, useTicker } from "./kit";

const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.15, 1.15], y: [-1.15, 1.15] };
const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const asXY = (pts: { x: number; y: number; c: number }[]) => pts.map((q) => ({ x: [q.x, q.y], y: q.c }));

/* ------------------------------------------------------------ distillation */
const LOTS = asXY(dataset("moons", 160, 0.12, 21));
const POOL = dataset("moons", 120, 0.2, 50).map((q) => [q.x, q.y]);
const TEST = dataset("moons", 400, 0.12, 78);
const score = (f: (x: Vec) => number) => mean(TEST.map((q) => +(f([q.x, q.y]) >= 0.5 === !!q.c)));
const fresh = (sizes: number[], seed: number) => { const net = makeNet(sizes, "tanh", seed); return { net, o: optInit(flatten(net).length) }; };
export function Distillation() {
  const [p, set] = useParams({ temp: 2, few: 10, playing: false });
  const few = useMemo(() => dataset("moons", p.few, 0.12, 6), [p.few]);
  const [s, step, restart] = useSim(`${p.temp}|${p.few}`, () => ({ t: 0, r: rng(4), teacher: fresh([2, 20, 20, 1], 3), alone: fresh([2, 6, 1], 5), taught: fresh([2, 6, 1], 5) }));
  const logit = (net: Net, x: Vec) => { const q = clamp(predict(net, x), 1e-6, 1 - 1e-6); return Math.log(q / (1 - q)); };
  const go = () => step((o) => {
    const early = o.t < 60;
    const next = { ...o, t: o.t + 1 };
    const run = (k: { net: Net; o: ReturnType<typeof optInit> }, data: { x: Vec; y: number }[], n: number) => { const net = copyNet(k.net); for (let i = 0; i < n; i++) trainEpoch(net, k.o, data, { opt: "adam", lr: 0.02 }, o.r); return { net, o: k.o }; };
    if (early) next.teacher = run(o.teacher, LOTS, 1);
    else {
      next.alone = run(o.alone, asXY(few), 4);
      next.taught = run(o.taught, POOL.map((x) => ({ x, y: sigmoid(logit(o.teacher.net, x) / p.temp) })), 1);
    }
    return next;
  });
  const done = s.t >= 260;
  useTicker(p.playing && !done, go, 20);
  const maps = [["Teacher", s.teacher.net, "520 parameters, learned from 160 labelled points"], ["Student on its own", s.alone.net, `25 parameters, learned from ${p.few} labelled points`], ["Student taught by the teacher", s.taught.net, "25 parameters, copied the teacher's opinion on 120 points without labels"]] as const;
  return (
    <Bench p={p} steps={s.t}
      stage={
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {maps.map(([name, net, note], k) => (
            <figure key={name} className={cn("grid grid-cols-2 gap-3 transition-opacity sm:block", k && s.t < 60 && "opacity-30")}>
              <Plot {...BOX} axes={false} w={260} h={250} label={`Decision map: ${name}`}>
                <Field f={(x, y) => 2 * predict(net, [x, y]) - 1} n={40} />
                {k === 1 && <Points pts={few} r={7} />}
                {k === 2 && POOL.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={2.5} color={C.ink} opacity={0.6} />)}
              </Plot>
              <figcaption className="mt-1.5 text-sm"><b className={k === 2 ? "text-goal" : ""}>{name}</b><span className="mt-0.5 block text-xs text-bench-soft">{note}</span></figcaption>
            </figure>
          ))}
        </div>
      }
      readout={maps.map(([label, net], k) => ({ label, value: pct(score((x) => predict(net, x))), tone: k === 2 ? ("goal" as const) : ("ink" as const) }))}
      say={s.t < 60 ? "First the teacher learns. Then two identical small students start: one gets a few labels, the other asks the teacher." : "The taught student never sees a true label. It copies how sure the teacher is at each point, and that says far more than yes or no."}
    >
      <Wide><Transport play="Train" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Wide><Slider label="Temperature: how much the teacher softens its answers" min={0.2} max={10} step={0.2} value={p.temp} onChange={(temp) => set({ temp })} /></Wide>
      <Wide><Slider label="Labels for the student on its own" min={4} max={100} step={2} value={p.few} onChange={(few) => set({ few })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------------ quantization */
export function Quantization() {
  const [p, set] = useParams({ bits: 4, outlier: false, split: false });
  const base = useTrained("circle", 10, 120);
  const test = useMemo(() => dataset("circle", 400, 0.06, 90), []);
  const { net, step, q, w } = useMemo(() => {
    const src = copyNet(base);
    if (p.outlier) src.W[1][0][0] = 14; // one weight far larger than all the others
    const net = copyNet(src);
    if (p.split) { net.W = src.W.map((m) => m.map((row) => quantize(row, p.bits).q)); net.B = src.B.map((b) => quantize(b, p.bits).q); }
    else unflatten(net, quantize(flatten(src), p.bits).q);
    return { net, step: quantize(flatten(src), p.bits).step, q: flatten(net), w: flatten(src) };
  }, [base, p.bits, p.outlier, p.split]);
  const src = useMemo(() => { const n = copyNet(base); if (p.outlier) n.W[1][0][0] = 14; return n; }, [base, p.outlier]);
  const acc = (n: Net) => mean(test.map((d) => +(predict(n, [d.x, d.y]) >= 0.5 === !!d.c)));
  const lim = p.outlier ? 15 : Math.max(...w.map(Math.abs)) * 1.08;
  const params = 7e9;
  return (
    <Bench p={p}
      stage={
        <>
          <Plot x={[-lim, lim]} y={[0, 1]} h={150} axes={false} label="Every weight before and after rounding">
            {!p.split && range(Math.min(65, 2 ** p.bits - 1)).map((k) => { const v = (k - (Math.min(64, 2 ** p.bits - 2)) / 2) * step; return <Seg key={k} a={[v, 0]} b={[v, 1]} color={C.line} />; })}
            {w.map((v, i) => <Seg key={i} a={[v, 0.72]} b={[q[i], 0.28]} color={v >= 0 ? C.pos : C.neg} width={0.8} opacity={0.6} />)}
            {w.map((v, i) => <g key={i}><Dot x={v} y={0.74} r={3} color={C.ink} opacity={0.7} /><Dot x={q[i]} y={0.26} r={3.5} color={C.goal} /></g>)}
            <Note x={-lim} y={0.87} dx={8} size={12}>original weights</Note><Note x={-lim} y={0.06} dx={8} size={12} color={C.goal}>after rounding</Note>
          </Plot>
          <div className="grid grid-cols-2 gap-3">
            {[["Full precision", src], [`${p.bits} bits`, net]].map(([name, n], k) => <figure key={k}><Plot {...BOX} axes={false} w={300} h={220} label={String(name)}><Field f={(x, y) => 2 * predict(n as Net, [x, y]) - 1} n={48} /><Points pts={test.slice(0, 80)} r={3} faint /></Plot><figcaption className="mt-1 text-sm">{String(name)}: <b className={k ? "text-goal" : ""}>{pct(acc(n as Net))}</b></figcaption></figure>)}
          </div>
        </>
      }
      readout={[{ label: "Possible values per weight", value: (2 ** p.bits - 1).toLocaleString("en") }, { label: "A model with 7 billion weights", value: `${fmt((params * p.bits) / 8 / 1e9, 1)} GB`, tone: "goal" }, { label: "Same model at 16 bits", value: "14.0 GB" }]}
      say={p.outlier && !p.split ? "One huge weight stretches the ruler, so all the ordinary weights fall on just a few marks. Try a separate ruler for each row." : p.bits <= 2 ? "Only three values are left: minus, zero and plus. Nearly all weights became zero, so nothing gets through." : "Every weight moves to the nearest mark on the ruler. The small shifts mostly cancel out."}
    >
      <Slider label="Bits per weight" min={2} max={8} step={1} value={p.bits} onChange={(bits) => set({ bits })} />
      <Toggle label="Add one very large weight" on={p.outlier} onChange={(outlier) => set({ outlier })} />
      <Toggle label="A separate ruler for each row" on={p.split} onChange={(split) => set({ split })} />
    </Bench>
  );
}

/* --------------------------------------------------------------------- RAG */
const DOCS = [
  ["Refunds", "You can return shoes within 30 days for a full refund. Worn shoes can be exchanged once."],
  ["Delivery", "Delivery takes three days. Orders above 2,000 rupees are shipped free of charge."],
  ["Opening hours", "The shop in Pune is open from ten to eight. It is closed on Mondays."],
  ["Sizes", "If you are between two sizes, choose the larger one. Our running shoes are narrow."],
  ["Repairs", "We repair soles for five years after purchase. A repair costs 400 rupees."],
  ["Care", "Clean leather with a dry cloth. Never put leather shoes in a washing machine."],
  ["Payment", "You can pay by card, UPI or cash on delivery. We do not accept cheques."],
  ["Warranty", "The warranty covers broken seams for one year. It does not cover damage by water."],
] as const;
const SAME: Record<string, string> = Object.fromEntries([["return", "send back money refund refunds returned"], ["delivery", "ship shipping shipped arrive deliver delivered long"], ["open", "opening hours closed monday mondays sunday when time"], ["repair", "fix mend repairs broken sole soles"], ["pay", "payment cash card upi cheque cheques paid"], ["cost", "price costs much charge free rupees"], ["clean", "wash washing care dirty machine"], ["size", "sizes fit larger narrow big small"], ["warranty", "guarantee cover covers covered"], ["shoes", "shoe pair"]].flatMap(([k, v]) => v.split(" ").map((w) => [w, k])));
const STOP = new Set("a an the is are it to of in for you your our we can i my do does from by if and on at not how what which be after with within has have or".split(" "));
const terms = (t: string) => (t.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !STOP.has(w)).map((w) => SAME[w] ?? w);
const VOC = [...new Set(DOCS.flatMap((d) => terms(d.join(" "))))];
const IDF = VOC.map((w) => Math.log(1 + DOCS.length / DOCS.filter((d) => terms(d.join(" ")).includes(w)).length));
const vector = (t: string) => { const ts = terms(t); return VOC.map((w, i) => ts.filter((x) => x === w).length * IDF[i]); };
const DV = DOCS.map((d) => vector(d.join(" ")));
export function Retrieval() {
  const [p, set] = useParams({ q: "Can I send my shoes back?" as string, k: 2, on: true });
  const qv = vector(p.q);
  const ranked = DOCS.map((d, i) => ({ d, s: dot(qv, qv) ? cosine(qv, DV[i]) : 0 })).sort((a, b) => b.s - a.s);
  const used = ranked.slice(0, p.k).filter((r) => r.s > 0.05);
  const best = used.flatMap((r) => r.d[1].split(/(?<=\.) /).map((t) => ({ t, from: r.d[0], s: cosine(qv, vector(t)) }))).sort((a, b) => b.s - a.s)[0];
  return (
    <Bench p={p}
      stage={
        <>
          <label className="block text-sm text-bench-soft">Ask the shoe shop something
            <input value={p.q} maxLength={120} onChange={(e) => set({ q: e.target.value })} className="mt-1.5 block w-full rounded-lg border border-bench-line bg-bench-deep px-3 py-2.5 text-base text-bench-ink" />
          </label>
          <div><p className="mb-2 text-sm text-bench-soft">1. The five closest of the eight pages, by closeness to the question</p><Odds items={ranked.slice(0, 5).map((r, i) => ({ name: r.d[0], p: r.s, note: fmt(r.s), color: i < p.k && r.s > 0.05 ? C.goal : C.soft }))} max={Math.max(0.5, ranked[0].s)} /></div>
          <div><p className="mb-2 text-sm text-bench-soft">2. What the language model is sent</p>
            <pre className="overflow-x-auto rounded-lg bg-bench-deep p-3 font-mono text-[0.8rem] leading-relaxed whitespace-pre-wrap">{p.on && <>Answer using only these pages.{"\n"}<span className="text-goal">{used.length ? used.map((r) => `[${r.d[0]}] ${r.d[1]}`).join("\n") : "(nothing relevant found)"}</span>{"\n"}</>}Question: {p.q}</pre>
          </div>
        </>
      }
      say={p.on ? (best && best.s > 0.05 ? <>3. The sentence that answers it best is in the prompt: <b className="text-goal">“{best.t}”</b> ({best.from}). The model only has to read it out.</> : "Nothing on these pages fits. A good system now says “I don't know”. A bad one makes something up.") : "Without the pages, the model has only the question. It has never heard of this shop, so anything it says about it is a guess that sounds sure."}
    >
      <Wide><Choice label="Try" value={p.q} options={[["Can I send my shoes back?", "Send back"], ["How long until my order arrives?", "Arrival"], ["Is the shop open on Monday?", "Monday"], ["Do you sell umbrellas?", "Umbrellas"]]} onChange={(q) => set({ q })} /></Wide>
      <Slider label="Pages to include" min={1} max={5} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Toggle label="Retrieval switched on" on={p.on} onChange={(on) => set({ on })} />
    </Bench>
  );
}

/* ------------------------------------------------------- mixture of experts */
const BUMPY = (x: number) => (x < -0.4 ? -1.6 * (x + 0.4) - 0.6 : x < 0.25 ? -0.6 + 1.7 * (x + 0.4) : 0.5 + Math.sin(7 * (x - 0.25)) * 0.35);
export function Experts() {
  const [p, set] = useParams({ n: 4, top: 1, x: -0.6, playing: false });
  const xs = range(80).map((i) => -1 + (2 * i) / 79);
  const [s, step, restart] = useSim(String(p.n), () => { const r = rng(12); return { t: 0, w: range(p.n * 4).map((i) => (i % 4 === 2 ? 5 * (((Math.floor(i / 4) + 0.5) / p.n) * 2 - 1) : normal(r, 0, 0.3))), o: optInit(p.n * 4) }; });
  // Per expert: slope, height, gate slope, gate height.
  const look = (w: Vec, x: number) => ({ g: softmax(range(p.n).map((k) => w[k * 4 + 2] * x + w[k * 4 + 3])), y: range(p.n).map((k) => w[k * 4] * x + w[k * 4 + 1]) });
  const go = () => step((o) => {
    const w = [...o.w];
    for (let e = 0; e < 8; e++) {
      const grad = w.map(() => 0);
      xs.forEach((x) => {
        // Experts compete: whoever explains a point best gets the credit, and the router learns to send such points there.
        const { g, y } = look(w, x);
        const fit = g.map((v, k) => v * Math.exp(-((y[k] - BUMPY(x)) ** 2) / 0.08) + 1e-9);
        const credit = fit.map((v) => v / sum(fit));
        range(p.n).forEach((k) => {
          const d = credit[k] * (y[k] - BUMPY(x)) * 25;
          grad[k * 4] += d * x; grad[k * 4 + 1] += d;
          grad[k * 4 + 2] += (g[k] - credit[k]) * x; grad[k * 4 + 3] += g[k] - credit[k];
        });
      });
      optStep("adam", w, grad, o.o, 0.05);
    }
    return { ...o, t: o.t + 1, w };
  });
  const done = s.t >= 160;
  useTicker(p.playing && !done, go, 25);
  const chosen = (x: number) => { const { g, y } = look(s.w, x); const keep = g.map((_, k) => k).sort((a, b) => g[b] - g[a]).slice(0, p.top); const z = keep.reduce((t, k) => t + g[k], 0); return { keep, g, y, out: keep.reduce((t, k) => t + (g[k] / z) * y[k], 0) }; };
  const now = chosen(p.x);
  const err = Math.sqrt(mean(xs.map((x) => (chosen(x).out - BUMPY(x)) ** 2)));
  return (
    <Bench p={p} steps={s.t}
      stage={
        <>
          <Plot x={[-1, 1]} y={[-1.1, 1.2]} h={300} label="A curve learned by several small experts">
            {xs.map((x, i) => { const k = chosen(x).keep[0]; return <Bar key={i} x={x} width={2 / 79 + 0.012} from={-1.1} y={-0.98} color={HUES[k]} />; })}
            <Curve f={BUMPY} color={C.soft} dash="6 5" />
            {range(p.n).map((k) => <Curve key={k} f={(x) => s.w[k * 4] * x + s.w[k * 4 + 1]} color={HUES[k]} width={1.2} opacity={0.5} />)}
            <Curve f={(x) => chosen(x).out} color={C.ink} width={3.5} n={240} />
            <Seg a={[p.x, -1.1]} b={[p.x, 1.2]} color={C.goal} dash="4 4" /><Dot x={p.x} y={now.out} color={C.goal} r={7} />
          </Plot>
          <Odds items={range(p.n).map((k) => ({ name: `Expert ${k + 1}`, p: now.g[k], color: now.keep.includes(k) ? HUES[k] : C.line, note: now.keep.includes(k) ? pct(now.g[k]) : "asleep" }))} />
        </>
      }
      readout={[{ label: "Typical error", value: fmt(err, 3), tone: "pos" }, { label: "Experts working per input", value: `${Math.min(p.top, p.n)} of ${p.n}`, tone: "goal" }, { label: "Share of the parameters used", value: pct(Math.min(p.top, p.n) / p.n) }]}
      say={s.t === 0 ? "The dashed curve is the task. Each expert can only draw a straight line. A router decides who handles which input." : "The strip at the bottom shows who is in charge where. Nobody assigned these territories. Router and experts worked them out together."}
    >
      <Wide><Transport play="Train router and experts" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Slider label="Experts" min={1} max={6} step={1} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Wake up at most" min={1} max={6} step={1} value={Math.min(p.top, p.n)} onChange={(top) => set({ top })} />
      <Slider label="Input" min={-1} max={1} value={p.x} onChange={(x) => set({ x })} />
    </Bench>
  );
}

/* ----------------------------------------------------- vision transformers */
export function VisionTransformer() {
  const [p, set] = useParams({ pic: "house" as string, size: 4, at: 24, pos: 0.3, sharp: 6 });
  const img = useMemo(() => PICTURES[p.pic].make(), [p.pic]);
  const g = N / p.size;
  const patches = useMemo(() => range(g * g).map((k) => range(p.size * p.size).map((q) => img[Math.floor(k / g) * p.size + Math.floor(q / p.size)][(k % g) * p.size + (q % p.size)])), [img, g, p.size]);
  const at = Math.min(p.at, g * g - 1);
  const mid = mean(patches.flat());
  const like = patches.map((v) => cosine(v.map((x) => x - mid), patches[at].map((x) => x - mid)));
  const far = patches.map((_, k) => -Math.hypot(Math.floor(k / g) - Math.floor(at / g), (k % g) - (at % g)) / g);
  const w = softmax(like.map((s, k) => p.sharp * ((1 - p.pos) * s + p.pos * 3 * far[k])));
  const top = Math.max(...w);
  const tokens = g * g;
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr]">
          <div>
            <div className="relative">
              <Pixels m={img} label="A picture cut into patches" />
              <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${g}, 1fr)` }}>
                {patches.map((_, k) => <button key={k} type="button" aria-label={`Patch ${k + 1}, share ${pct(w[k])}`} onClick={() => set({ at: k })} className={cn("border border-bench-line/60", k === at && "outline-3 -outline-offset-3 outline-goal")} style={{ background: `color-mix(in srgb, ${C.pos} ${Math.round((w[k] / top) * 65)}%, transparent)` }} />)}
              </div>
            </div>
            <p className="mt-1.5 text-xs text-bench-soft">Tap a patch. Orange shows which patches it attends to.</p>
          </div>
          <div>
            <p className="mb-2 text-sm text-bench-soft">The same picture as a “sentence” of {tokens} words</p>
            <div className="flex max-h-64 flex-wrap gap-1 overflow-hidden">{patches.slice(0, 49).map((v, k) => <span key={k} className={cn("block w-7", k === at && "outline-2 outline-goal")}><Pixels m={range(p.size).map((i) => v.slice(i * p.size, (i + 1) * p.size))} label={`Patch ${k + 1}`} className="rounded-sm" /></span>)}</div>
            {tokens > 49 && <p className="mt-1 text-xs text-bench-soft">and {tokens - 49} more</p>}
          </div>
        </div>
      }
      readout={[{ label: "Patches (tokens)", value: tokens, tone: "goal" }, { label: "Numbers per patch", value: p.size ** 2 }, { label: "Attention pairs", value: (tokens ** 2).toLocaleString("en"), tone: "pos" }]}
      say="Here a patch simply looks for patches with a similar pattern, wherever they are. A trained model learns much cleverer queries, but the machinery is this."
    >
      <Choice label="Patch size" value={String(p.size)} options={[["2", "2×2"], ["4", "4×4"], ["7", "7×7"], ["14", "14×14"]]} onChange={(v) => set({ size: +v, at: Math.floor((N / +v) ** 2 / 2) })} />
      <Choice label="Picture" value={p.pic} options={Object.entries(PICTURES).map(([k, v]) => [k, v.name] as const)} onChange={(pic) => set({ pic })} />
      <Slider label="Prefer nearby patches" min={0} max={1} step={0.05} value={p.pos} onChange={(pos) => set({ pos })} />
      <Slider label="Sharpness" min={0} max={20} step={1} value={p.sharp} onChange={(sharp) => set({ sharp })} />
    </Bench>
  );
}

/* -------------------------------------------------------------- multimodal */
const CAPTIONS = ["a ring", "a house", "the number seven", "a cross", "stripes"] as const;
type Shift = { x: number; y: number; s: number };
const DRAW: ((q: Shift) => Mat)[] = (() => {
  const go = (lines: [number, number][][]) => (q: Shift) => lines.reduce((img, l) => stroke(img, l.map(([x, y]) => [14 + (x - 14) * q.s + q.x, 14 + (y - 14) * q.s + q.y])), blank());
  return [
    go([range(25).map((i) => [14 + 8 * Math.cos((i * Math.PI) / 12), 14 + 8 * Math.sin((i * Math.PI) / 12)])]),
    go([[[6, 13], [14, 5], [22, 13]], [[8, 13], [8, 23], [20, 23], [20, 13]]]),
    go([[[6, 6], [21, 6], [12, 22]]]),
    go([[[7, 7], [21, 21]], [[21, 7], [7, 21]]]),
    go([[[7, 6], [7, 22]], [[14, 6], [14, 22]], [[21, 6], [21, 22]]]),
  ];
})();
const EDGES: Mat[] = [[[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], [[-1, -2, -1], [0, 0, 0], [1, 2, 1]], [[-2, -1, 0], [-1, 0, 1], [0, 1, 2]], [[0, -1, -2], [1, 0, -1], [2, 1, 0]]];
/** What the picture side sees: how much edge of each direction there is in each region. */
const features = (img: Mat): Vec => { const f = EDGES.flatMap((k) => pool(convolve(img, k).map((r) => r.map(Math.abs)), 6, "mean").flat()); const n = Math.hypot(...f) || 1; return [...f.map((v) => v / n), 1]; };
const WORDS = [...new Set(CAPTIONS.flatMap((c) => c.split(" ")))];
const captionVec = (c: string): Vec => { const v = WORDS.map((w) => +c.split(" ").includes(w) * (w === "a" || w === "the" ? 0.2 : 1)); const n = Math.hypot(...v); return v.map((x) => x / n); };
export function Multimodal() {
  const [p, set] = useParams({ pic: 0, sharp: 8 });
  const [own, setOwn] = useState<Mat | null>(null);
  const bridge = useMemo(() => {
    const r = rng(6);
    const ex = range(150).map((i) => ({ f: features(DRAW[i % 5]({ x: normal(r, 0, 1.6), y: normal(r, 0, 1.6), s: 0.8 + 0.4 * r() })), t: captionVec(CAPTIONS[i % 5]) }));
    const X = ex.map((e) => e.f);
    const Xt = transpose(X);
    const A = matmul(Xt, X).map((row, i) => row.map((v, j) => v + (i === j ? 0.05 : 0)));
    return WORDS.map((_, k) => solve(A, matvec(Xt, ex.map((e) => e.t[k]))));
  }, []);
  const img = p.pic === 9 && own ? own : DRAW[Math.min(p.pic, 4)]({ x: 1, y: -1, s: 0.95 });
  const caps = CAPTIONS.map(captionVec);
  const see = (m: Mat) => matvec(bridge, features(m));
  const sims = caps.map((c) => cosine(see(img), c));
  const empty = img.flat().every((v) => v === 0);
  const q = softmax(sims.map((s) => s * p.sharp));
  const table = DRAW.map((d) => { const v = see(d({ x: -1, y: 1, s: 1 })); return caps.map((c) => cosine(v, c)); });
  const paint = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const next = (p.pic === 9 && own ? own : blank()).map((r) => [...r]);
    dab(next, ((e.clientX - b.left) / b.width) * N - 0.5, ((e.clientY - b.top) / b.height) * N - 0.5);
    setOwn(next);
    if (p.pic !== 9) set({ pic: 9 });
  };
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-5 sm:grid-cols-[1fr_1.4fr]">
          <div><div className="cursor-crosshair touch-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); paint(e); }} onPointerMove={(e) => e.buttons > 0 && paint(e)}><Pixels m={img} label="The picture. You can draw on it." /></div><p className="mt-1.5 text-xs text-bench-soft">Draw here. It starts a new picture.</p></div>
          <div className="space-y-5">
            <div><p className="mb-2 text-sm text-bench-soft">Which caption fits best?</p>{empty ? <p className="text-sm">Nothing drawn yet.</p> : <Odds items={CAPTIONS.map((name, i) => ({ name, p: q[i], color: q[i] === Math.max(...q) ? C.goal : C.soft }))} />}</div>
            <Cells label="Similarity of five pictures and five captions" m={table} rows={["ring", "house", "7", "cross", "stripes"]} cols={["ring", "house", "seven", "cross", "stripes"]} max={1} size={42} />
          </div>
        </div>
      }
      say="It learned from 150 drawings with captions, just now, in your browser. The picture side sees only edges. A learned bridge carries them into the space where the captions live, so that a match means “close together”."
    >
      <Choice label="Pictures it has not seen" value={String(p.pic)} options={CAPTIONS.map((c, i) => [String(i), c] as const)} onChange={(v) => set({ pic: +v })} />
      <div className="flex items-end gap-4"><div className="flex-1"><Slider label="Sharpness" min={1} max={30} step={1} value={p.sharp} onChange={(sharp) => set({ sharp })} /></div><LabButton onClick={() => { setOwn(blank()); set({ pic: 9 }); }}>Clear</LabButton></div>
    </Bench>
  );
}

/* -------------------------------------------------------------------- JEPA */
const W = 24;
const bump = (c: number) => range(W).map((i) => { const d = Math.min(Math.abs(i - c), W - Math.abs(i - c)); return Math.exp(-(d * d) / 5); });
export function Jepa() {
  const [p, set] = useParams({ noise: 0.6, guard: true, frame: 0, playing: false });
  const m = useMemo(() => {
    const r = rng(5);
    const n = 500;
    const where = range(n + 1).map((i) => (3 + i * 1.7) % W);
    const film = where.map((c) => bump(c).map((v, i) => v + (i % 2 ? normal(r, 0, p.noise) : normal(r, 0, 0.05))));
    const mu = transpose(film).map(mean);
    const Z = film.map((f) => f.map((v, i) => v - mu[i]));
    const [A, B] = [Z.slice(0, n), Z.slice(1)];
    const sd = transpose(Z).map(std);
    const fit = (X: Mat, Y: Mat) => { const Xt = transpose(X); const G = matmul(Xt, X).map((row, i) => row.map((v, j) => v + (i === j ? 0.5 : 0))); const yt = transpose(Y); return yt.map((y) => solve(G, matvec(Xt, y))); };
    // Pixels: predict every pixel of the next frame.
    const P = fit(A, B);
    const guess = A.map((a) => matvec(P, a));
    const pixelMiss = range(W).map((i) => mean(guess.map((g, t) => (g[i] - B[t][i]) ** 2)));
    // Latents: keep the two directions of a frame that best predict the next frame.
    // Each pixel is first divided by its own spread, so that loud ones do not count for more.
    const cross = matmul(transpose(A), B).map((row, i) => row.map((v, j) => v / n / (sd[i] * sd[j])));
    const S = matmul(cross, transpose(cross));
    const E = p.guard ? topEigen(S, 2).map((e) => e.vector.map((v, i) => v / sd[i])) : range(2).map(() => range(W).map(() => 0));
    const L = Z.map((z) => matvec(E, z));
    const Q = fit(L.slice(0, n), L.slice(1));
    const varL = mean(L.flatMap((l) => l.map((v) => v * v)));
    const missL = mean(L.slice(0, n).flatMap((l, t) => matvec(Q, l).map((v, k) => (v - L[t + 1][k]) ** 2)));
    // Can the ball's position be read from the two numbers? (as a point on a circle)
    const circle = where.map((c) => [Math.cos((2 * Math.PI * c) / W), Math.sin((2 * Math.PI * c) / W)]);
    const R = fit(L.slice(0, 300), circle.slice(0, 300));
    const read = mean(L.slice(300).map((l, t) => cosine(matvec(R, l), circle[300 + t])));
    return { film, where, L, guess: guess.map((g) => g.map((v, i) => v + mu[i])), next: L.slice(0, n).map((l) => matvec(Q, l)), pixelMiss, share: varL ? missL / varL : 0, read, varL };
  }, [p.noise, p.guard]);
  useTicker(p.playing, () => set({ frame: (p.frame + 1) % 60 }), 5);
  const t = p.frame;
  const lim = Math.max(0.5, ...m.L.slice(0, 80).flat().map(Math.abs)) * 1.25;
  const waste = sum(m.pixelMiss.filter((_, i) => i % 2)) / Math.max(1e-9, sum(m.pixelMiss));
  return (
    <Bench p={p}
      stage={
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-pos">Predict every pixel</p>
              {[["now", m.film[t]], ["really next", m.film[t + 1]], ["predicted", m.guess[t]]].map(([name, row]) => <figure key={String(name)}><Pixels m={[row as Vec]} label={String(name)} className="h-9" /><figcaption className="mt-0.5 text-xs text-bench-soft">{String(name)}</figcaption></figure>)}
              <Plot x={[-0.5, W - 0.5]} y={[0, Math.max(0.1, ...m.pixelMiss) * 1.15]} h={150} w={340} yLabel="error per pixel" label="Where the pixel predictor makes its errors">{m.pixelMiss.map((v, i) => <Bar key={i} x={i} width={0.9} y={v} color={i % 2 ? C.pos : C.soft} />)}</Plot>
            </div>
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-goal">Predict the summary</p>
              <Plot x={[-lim, lim]} y={[-lim, lim]} w={340} h={290} axes={false} label="Each frame as two numbers">
                {m.L.slice(0, 60).map((l, i) => <Dot key={i} x={l[0]} y={l[1]} r={3} color={C.soft} opacity={0.6} />)}
                <Seg a={[m.L[t][0], m.L[t][1]]} b={[m.next[t][0], m.next[t][1]]} color={C.goal} width={3} arrow />
                <Dot x={m.L[t][0]} y={m.L[t][1]} color={C.ink} r={6} /><Dot x={m.L[t + 1][0]} y={m.L[t + 1][1]} color={C.pos} r={6} />
              </Plot>
              <p className="text-xs text-bench-soft">White: this frame. Arrow: prediction. Orange: the next frame.</p>
            </div>
          </div>
        </>
      }
      readout={[{ label: "Pixel error spent on flicker", value: pct(waste), tone: "pos" }, { label: "Summary error, share of its spread", value: p.guard ? pct(m.share) : "0%", tone: "goal" }, { label: "Can the ball be found from the summary?", value: p.guard ? pct(Math.max(0, m.read)) : "no" }]}
      say={!p.guard ? "Collapse. The encoder maps everything to the same point. Predicting is now perfect and completely worthless. Every method of this family needs a guard against it." : p.noise < 0.1 ? "Without flicker, both ways work. Pixels are only a bad target if most of what they show cannot be predicted." : "A bright ball moves along the strip while every other pixel flickers at random. The flicker cannot be predicted, so the pixel model is graded almost only on noise. The summary keeps only what helps to predict: where the ball is."}
    >
      <Wide><Transport play="Play the film" playing={p.playing} onPlay={(playing) => set({ playing })} onStep={() => set({ frame: (t + 1) % 60 })} /></Wide>
      <Slider label="Random flicker" min={0} max={1.5} step={0.05} value={p.noise} onChange={(noise) => set({ noise })} />
      <Toggle label="Guard against collapse" on={p.guard} onChange={(guard) => set({ guard })} />
    </Bench>
  );
}
