"use client";

import { useMemo } from "react";
import { fmt } from "@/lib/utils";
import { accuracy, asPicture, augmentScore, changed, codes, costs, DESIGNS, detect, drawCode, dream, dreamScores, FOUR, grouped, judge, letters, maskScores, NEW_TASK, normalise, overlap, PIX, planRuns, PLAIN, pretrained, OLD_TASK, receptive, SCENE, scene, segment, skipgram, smallBatch, suppress, transferScore, twist, WISHES, type Norm, type Plan, type Route, type View } from "../lib/deep";
import { convolve, mean, pca, pool, range, rng, std, sum, type Mat } from "../lib/ml";
import { closest, corpus } from "../lib/words";
import { Bench, C, Cells, Choice, Dot, HUES, LabButton, Note, Odds, Pixels, Plot, Slider, Toggle, Trend, useFrame, useParams, Wide } from "./kit";
import { N, PICTURES } from "./pictures";

const pct = (v: number, d = 0) => `${fmt(v * 100, d)}%`;
const big = (v: number) => (v >= 1e9 ? `${fmt(v / 1e9, 1)} billion` : v >= 1e6 ? `${fmt(v / 1e6, 1)} million` : Math.round(v).toLocaleString("en"));
const pick = (vs: (string | number)[]) => vs.map((v) => [String(v), String(v)] as const);

/* ----------------------------------------------------- learning-rate plans */
export function RatePlans() {
  const [p, set] = useParams({ plan: "constant" as string, top: 0.3, warm: 0, clip: false, batch: 8 });
  const m = useMemo(() => planRuns({ plan: p.plan as Plan, top: p.top, warm: p.warm, clip: p.clip ? 1 : 0, batch: p.batch }), [p.plan, p.top, p.warm, p.clip, p.batch]);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Trend label="Learning rate at every step" h={110} max={p.top * 1.15} series={[{ v: m.runs[0].rate, color: C.goal, name: "learning rate" }]} />
          <Trend label="Loss after every step" h={190} max={2} series={[...m.runs.map((r) => ({ v: r.loss, color: C.line })), { v: m.loss, color: C.pos, name: "average loss of 4 trainings" }]} xName="240 steps" />
        </div>
      }
      readout={[{ label: "Loss at the end", value: fmt(m.end, 3), tone: "goal" }, { label: "Worst moment", value: fmt(m.worst, 2), tone: "neg" }, { label: "Longest gradient", value: fmt(Math.max(...m.runs.flatMap((r) => r.long)), 1) }]}
      say={m.end > 0.5 ? "The steps are so large that the training keeps jumping over the good places." : p.plan === "constant" ? "The loss falls, then keeps trembling: at full speed the network cannot settle." : "Large steps at first to get far, small steps at the end to settle. The trembling dies away."}
    >
      <Wide><Choice label="Plan for the learning rate" value={p.plan} options={[["constant", "Constant"], ["steps", "In steps"], ["cosine", "Cosine"]]} onChange={(plan) => set({ plan })} /></Wide>
      <Choice label="Highest learning rate" value={String(p.top)} options={pick([0.03, 0.1, 0.3, 0.6, 1])} onChange={(v) => set({ top: +v })} />
      <Choice label="Steps of warm-up" value={String(p.warm)} options={pick([0, 10, 30, 60])} onChange={(v) => set({ warm: +v })} />
      <Choice label="Examples per step" value={String(p.batch)} options={pick([1, 8, 32])} onChange={(v) => set({ batch: +v })} />
      <Toggle label="Shorten gradients longer than 1" on={p.clip} onChange={(clip) => set({ clip })} />
    </Bench>
  );
}

/* ------------------------------------------------------- layer normalisation */
const FEATURES = ["f1", "f2", "f3", "f4", "f5"];
export function NormTable() {
  const [p, set] = useParams({ how: "layer" as string, size: 4, loud: 1, seed: 1 });
  const X = smallBatch(p.size, p.loud, p.seed), Y = normalise(X, p.how as Norm), other = normalise(smallBatch(p.size, p.loud, p.seed + 1), p.how as Norm);
  const moved = Math.max(...Y[0].map((v, j) => Math.abs(v - other[0][j]))), names = X.map((_, i) => (i ? `other ${i}` : "yours"));
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-5 sm:grid-cols-2">
          <div><p className="mb-1 text-sm text-bench-soft">Before</p><Cells label="Values before" m={X} rows={names} cols={FEATURES} max={8} size={46} mark={(i) => i === 0} /></div>
          <div><p className="mb-1 text-sm text-bench-soft">After</p><Cells label="Values after" m={Y} rows={names} cols={FEATURES} max={2.5} digits={2} size={46} mark={(i, j) => (p.how === "batch" ? j === 0 : i === 0)} /></div>
        </div>
      }
      readout={[{ label: "Average of your row", value: fmt(mean(Y[0])), tone: "pos" }, { label: "Spread of your row", value: fmt(std(Y[0])), tone: "neg" }, { label: "With other companions it would change by", value: fmt(moved), tone: "goal" }]}
      say={p.how === "none" ? "Raw values. If the row gets ten times larger, so does everything that is computed from it." : p.how === "batch" ? (p.size === 1 ? "With a single example, every column holds one number. Minus its own average it is zero, and the information is gone." : "Batch normalisation works down each column. So your result depends on who else is in the batch.") : p.how === "layer" ? "Layer normalisation works along the row. The other rows do not matter at all." : "RMS normalisation only divides by the size of the row. The average is left as it is."}
    >
      <Wide><Choice label="Normalise" value={p.how} options={[["none", "Not at all"], ["batch", "Batch: each column"], ["layer", "Layer: each row"], ["rms", "RMS: each row, no centring"]]} onChange={(how) => set({ how })} /></Wide>
      <Slider label="Examples in the batch" min={1} max={6} step={1} value={p.size} onChange={(size) => set({ size })} />
      <Slider label="Your row is louder by" min={1} max={10} step={1} value={p.loud} show={(v) => `${v}×`} onChange={(loud) => set({ loud })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Swap the companions</LabButton>
    </Bench>
  );
}

/* --------------------------------------------------------- data augmentation */
export function Augment() {
  const [p, set] = useParams({ each: 4, shift: 0, mirror: false, mixup: false, smooth: 0 });
  const o = useMemo(() => ({ ...PLAIN, shift: p.shift, mirror: p.mirror, mixup: p.mixup, smooth: p.smooth }), [p.shift, p.mirror, p.mixup, p.smooth]);
  const s = useMemo(() => augmentScore(p.each, o), [p.each, o]);
  const train = letters(FOUR, p.each, 0.35, 1), test = letters(FOUR, 2, 1, 900), r = rng(8), made = range(8).map((i) => twist(train[i % 4], train, 4, o, r));
  const name = (goal: number[]) => goal.map((g, i) => (g > 0.06 ? `${FOUR[i]} ${pct(g)}` : "")).filter(Boolean).join(" ");
  const row = (title: string, items: { x: number[]; say: string }[]) => (
    <figure><figcaption className="mb-1 text-sm text-bench-soft">{title}</figcaption>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">{items.map((d, i) => <div key={i}><Pixels m={asPicture(d.x)} label={`Picture of ${d.say}`} /><p className="mt-0.5 text-center text-xs">{d.say}</p></div>)}</div>
    </figure>
  );
  return (
    <Bench p={p}
      stage={<div className="space-y-3">{row("What the network trains on, with the answer it is told", made.map((d) => ({ x: d.x, say: name(d.goal) })))}{row("What it meets in the test: letters that sit and lean less neatly", test.map((d) => ({ x: d.x, say: FOUR[d.y] })))}</div>}
      readout={[{ label: "Right on training pictures", value: pct(s.seen), tone: "neg" }, { label: "Right on new pictures", value: pct(s.fresh), tone: "goal" }, { label: "How sure it is on new ones", value: pct(s.sure), tone: "pos" }]}
      say={p.mirror ? "A mirrored b looks like a d, but the network is still told “b”. This change makes the label wrong." : p.shift ? "The same few pictures, moved a little each time. The network learns that the place does not matter." : p.mixup || p.smooth ? "The answers are softer now, so the network is less sure of itself." : "It knows its training pictures by heart, and new ones confuse it."}
    >
      <Choice label="Training pictures per letter" value={String(p.each)} options={pick([2, 4, 10, 30])} onChange={(v) => set({ each: +v })} />
      <Choice label="Move by up to (pixels)" value={String(p.shift)} options={pick([0, 1, 2, 3])} onChange={(v) => set({ shift: +v })} />
      <Choice label="Label smoothing" value={String(p.smooth)} options={pick([0, 0.1, 0.2])} onChange={(v) => set({ smooth: +v })} />
      <div className="flex flex-wrap items-end gap-4"><Toggle label="Mirror half of them" on={p.mirror} onChange={(mirror) => set({ mirror })} /><Toggle label="Mix two pictures (mixup)" on={p.mixup} onChange={(mixup) => set({ mixup })} /></div>
    </Bench>
  );
}

/* ------------------------------------------------------------------- pooling */
const EDGE = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
const relu = (m: Mat) => m.map((r) => r.map((v) => Math.max(0, v)));
const nudged = (m: Mat, by: number) => m.map((r) => r.map((_, j) => r[j - by] ?? 0));
export function PoolingView() {
  const [p, set] = useParams({ pic: "seven" as string, size: 2, how: "max" as string, by: 1, layers: 2 });
  const img = useMemo(() => (PICTURES[p.pic] ?? PICTURES.seven).make(), [p.pic]);
  const how = p.how as "max" | "mean", [a, b] = [img, nudged(img, p.by)].map((m) => relu(convolve(m, EDGE))), [pa, pb] = [pool(a, p.size, how), pool(b, p.size, how)];
  const field = receptive(p.layers, p.size).at(-1)!.field, side = Math.min(N, field), at = (N - side) / 2, top = Math.max(...a.flat());
  return (
    <Bench p={p}
      stage={
        <div className="grid grid-cols-3 gap-3 text-xs text-bench-soft">
          <figure><div className="relative"><Pixels m={img} label="The picture" /><span className="pointer-events-none absolute border-2 border-goal" style={{ left: `${(at / N) * 100}%`, top: `${(at / N) * 100}%`, width: `${(side / N) * 100}%`, height: `${(side / N) * 100}%` }} /></div><figcaption className="mt-1.5">Picture. Lime: what one number sees after {p.layers} {p.layers === 1 ? "round" : "rounds"}</figcaption></figure>
          <figure><Pixels m={a} top={top} label="Feature map of upright edges" /><figcaption className="mt-1.5">Feature map, {a.length}×{a[0].length}</figcaption></figure>
          <figure><Pixels m={pa} top={Math.max(...pa.flat())} label="After pooling" /><figcaption className="mt-1.5">After pooling, {pa.length}×{pa[0].length}</figcaption></figure>
        </div>
      }
      readout={[{ label: "Numbers left", value: `${pa.length * pa[0].length} of ${a.length * a[0].length}`, tone: "pos" }, { label: "Change after the move, without pooling", value: pct(changed(a, b)), tone: "neg" }, { label: "Change after the move, with pooling", value: pct(changed(pa, pb)), tone: "goal" }, { label: "One number sees", value: field > N ? `all of it (${field}×${field})` : `${field}×${field} pixels` }]}
      say={p.size === 1 ? "Blocks of one pixel: nothing is pooled. The map keeps its size, and each layer lets a number see only two pixels more." : `Each ${p.size}×${p.size} block is replaced by its ${p.how === "max" ? "largest" : "average"} value. One round is a 3×3 convolution and then this pooling, so what one number sees grows quickly from round to round.`}
    >
      <Choice label="Picture" value={p.pic} options={Object.entries(PICTURES).filter(([k]) => k !== "fade").map(([k, v]) => [k, v.name] as const)} onChange={(pic) => set({ pic })} />
      <Choice label="Keep the" value={p.how} options={[["max", "Largest"], ["mean", "Average"]]} onChange={(h) => set({ how: h })} />
      <Slider label="Pooling block" min={1} max={4} step={1} value={p.size} show={(v) => `${v}×${v}`} onChange={(size) => set({ size })} />
      <Slider label="Move the picture by" min={0} max={3} step={1} value={p.by} show={(v) => `${v} px`} onChange={(by) => set({ by })} />
      <Slider label="Rounds of convolution and pooling" min={1} max={4} step={1} value={p.layers} onChange={(layers) => set({ layers })} />
    </Bench>
  );
}

/* ----------------------------------------------------------- network designs */
export function Designs() {
  const [p, set] = useParams({ net: "vgg" as string, input: 224, apart: false, show: "weights" as string });
  const d = DESIGNS[p.net], small = p.net === "lenet", input = small ? 32 : p.input, rows = costs(d, input, p.apart), what = p.show as "weights" | "work";
  const total = (k: "weights" | "work" | "layers") => sum(rows.map((r) => r[k])), top = Math.max(...rows.map((r) => r[what]));
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <p className="text-sm text-bench-soft"><b className="text-bench-ink">{d.name}</b>, {d.year}. Input {input}×{input} pixels.</p>
          <Odds max={1} items={rows.map((r) => ({ name: r.name, p: r[what] / top, note: r[what] >= 1e6 ? `${fmt(r[what] / 1e6, 1)} M` : r[what] >= 1000 ? `${fmt(r[what] / 1000, 0)} k` : `${r[what]}`, color: what === "weights" ? C.pos : C.neg }))} />
          <div className="overflow-x-auto"><table className="w-full text-left text-sm tabular-nums"><thead className="text-bench-soft"><tr><th className="pr-3 font-normal">Part</th><th className="pr-3 font-normal">Layers</th><th className="font-normal">What comes out</th></tr></thead><tbody>{rows.map((r) => <tr key={r.name}><td className="pr-3">{r.name}</td><td className="pr-3">{r.layers}</td><td>{r.side > 1 ? `${r.channels} maps of ${r.side}×${r.side}` : `${r.channels} numbers`}</td></tr>)}</tbody></table></div>
        </div>
      }
      readout={[{ label: "Weights", value: big(total("weights")), tone: "pos" }, { label: "Multiplications per picture", value: big(total("work")), tone: "neg" }, { label: "Layers with weights", value: total("layers"), tone: "goal" }]}
      say={p.apart ? (p.net === "mobilenet" ? "MobileNet is already built this way, so nothing changes." : p.net === "lenet" ? "LeNet has no 3×3 filters, so nothing changes." : "Each 3×3 convolution is split in two: one filter per map, then a 1×1 convolution that mixes the maps. The work falls sharply.") : p.net === "vgg" || p.net === "alexnet" ? "Look where the weights sit: nearly all in the dense layers at the end. The work is done elsewhere, in the convolutions." : p.net === "lenet" ? "The first of the family, made for handwritten digits." : p.net === "mobilenet" ? "Built for phones: filters that look at one map at a time, and 1×1 convolutions that mix them." : "The large dense layers are gone. Each map is averaged to one number, so few weights are needed at the end."}
    >
      <Wide><Choice label="Network" value={p.net} options={Object.entries(DESIGNS).map(([k, v]) => [k, v.name] as const)} onChange={(net) => set({ net })} /></Wide>
      <Choice label="Show" value={p.show} options={[["weights", "Weights"], ["work", "Multiplications"]]} onChange={(show) => set({ show })} />
      <Toggle label="Split the 3×3 convolutions as MobileNet does" on={p.apart} onChange={(apart) => set({ apart })} />
      {!small && !["vgg", "alexnet"].includes(p.net) && <Choice label="Size of the input picture" value={String(p.input)} options={pick([128, 224, 320, 448])} onChange={(v) => set({ input: +v })} />}
    </Bench>
  );
}

/* --------------------------------------------------------- transfer learning */
export function Transfer() {
  const [p, set] = useParams({ each: 5, route: "scratch" as string });
  const old = useMemo(() => accuracy(pretrained(), letters(OLD_TASK, 20, 1, 77)), []);
  const all = useMemo(() => (["scratch", "frozen", "tune"] as Route[]).map((r) => ({ r, ...transferScore(p.each, r) })), [p.each]);
  const now = all.find((x) => x.r === p.route)!, names: Record<string, string> = { scratch: "From scratch", frozen: "Frozen features", tune: "Fine-tuned" };
  const filters = range(12).map((h) => asPicture(Array.from(now.model.A.subarray(h * PIX * PIX, (h + 1) * PIX * PIX))));
  const shots = letters(NEW_TASK, 2, 1, 50);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <Odds items={all.map((x) => ({ name: names[x.r], p: x.right, color: x.r === p.route ? C.goal : C.soft }))} />
          <div className="grid gap-4 sm:grid-cols-2">
            <figure><figcaption className="mb-1 text-sm text-bench-soft">The new task: tell C, F, b and d apart</figcaption><div className="grid grid-cols-4 gap-2">{shots.map((d, i) => <Pixels key={i} m={asPicture(d.x)} label={`A picture of ${NEW_TASK[d.y]}`} />)}</div></figure>
            <figure><figcaption className="mb-1 text-sm text-bench-soft">What 12 of the 32 units of the first layer look for</figcaption><div className="grid grid-cols-6 gap-1.5">{filters.map((f, i) => <Pixels key={i} m={f} signed top={0.5} label={`Weights of unit ${i + 1}`} />)}</div></figure>
          </div>
        </div>
      }
      readout={[{ label: "Right on new pictures", value: pct(now.right), tone: "goal" }, { label: "Weights that are trained", value: now.trained.toLocaleString("en"), tone: "pos" }, { label: "Old task (L T O X H V Z E)", value: `${pct(old)} right`, tone: "neg" }]}
      say={p.route === "scratch" ? "All weights start at random. With few pictures the first layer has little to learn from, and its filters stay mostly noise." : p.route === "frozen" ? "The first layer was learned on eight other letters and stays as it is. Only the small last layer learns." : "It starts from what the eight other letters taught, and then all weights move a little."}
    >
      <Choice label="Pictures per new letter" value={String(p.each)} options={pick([1, 2, 5, 10, 30, 60])} onChange={(v) => set({ each: +v })} />
      <Wide><Choice label="Look closer at" value={p.route} options={[["scratch", "From scratch"], ["frozen", "Frozen features"], ["tune", "Fine-tuned"]]} onChange={(route) => set({ route })} /></Wide>
    </Bench>
  );
}

/* ----------------------------------------------------------- finding objects */
export function Detector() {
  const [p, set] = useParams({ view: "scene" as string, least: 0.4, nms: true, limit: 0.5, grain: 0, dx: 4, size: 10 });
  const { img, truth } = useMemo(() => scene(p.grain), [p.grain]), all = useMemo(() => detect(img, p.least), [img, p.least]);
  const kept = p.nms ? suppress(all, p.limit) : all, j = judge([...kept].sort((a, b) => b.score - a.score), truth);
  const [A, B] = [{ x: 5, y: 5, w: 10, h: 10 }, { x: 5 + p.dx, y: 5, w: p.size, h: p.size }], o = overlap(A, B), both = Math.max(0, Math.min(15, B.x + B.w) - Math.max(5, B.x)) * Math.min(10, B.h);
  if (p.view === "pair") return (
    <Bench p={p}
      stage={<Plot x={[0, 30]} y={[22, 0]} h={330} axes={false} label="Two boxes and their shared area"><Rect b={A} color={C.goal} /><Rect b={B} color={C.pos} /><Note x={5} y={4.4} color={C.goal}>true box</Note><Note x={B.x} y={B.y + B.h + 1.6} color={C.pos}>guessed box</Note></Plot>}
      readout={[{ label: "Shared area", value: fmt(both, 0), tone: "neg" }, { label: "Joint area", value: fmt(100 + p.size ** 2 - both, 0) }, { label: "IoU", value: fmt(o), tone: "goal" }]}
      say={o >= 0.5 ? "An IoU of at least 0.5 usually counts as found." : "Below 0.5 the guess usually counts as wrong, although the boxes still touch."}
    >
      <Look value={p.view} set={(view) => set({ view })} />
      <Slider label="Guessed box moved by" min={0} max={14} step={1} value={p.dx} onChange={(dx) => set({ dx })} />
      <Slider label="Side of the guessed box" min={4} max={16} step={1} value={p.size} onChange={(size) => set({ size })} />
    </Bench>
  );
  return (
    <Bench p={p}
      stage={
        <div className="relative"><Pixels m={img} label="A picture with five rings and some bars" />
          <svg viewBox={`0 0 ${SCENE.w} ${SCENE.h}`} className="absolute inset-0 h-full w-full" aria-hidden>{kept.map((b, i) => { const hit = truth.some((t) => overlap(b, t) >= 0.5); return <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke={hit ? C.goal : C.pos} strokeWidth={0.4} opacity={0.35 + 0.65 * b.score} />; })}</svg>
        </div>
      }
      readout={[{ label: "Boxes drawn", value: kept.length, tone: "pos" }, { label: "Rings found", value: `${j.hits} of ${truth.length}`, tone: "goal" }, { label: "Wrong or double boxes", value: j.wrong, tone: "neg" }]}
      say={!p.nms ? "The detector fires at every window that looks like a ring, so one ring gets several boxes." : j.missed ? "Some rings are missing. Either their score is below the limit, or a neighbour's box pushed them out." : j.wrong ? "All rings are found, but some boxes should not be there." : "One box for each ring, and none anywhere else."}
    >
      <Look value={p.view} set={(view) => set({ view })} />
      <Slider label="Lowest score that counts" min={0.3} max={0.95} step={0.05} value={p.least} onChange={(least) => set({ least })} />
      <Choice label="Grain in the picture" value={String(p.grain)} options={[["0", "None"], ["0.15", "Some"], ["0.3", "Much"], ["0.5", "Very much"]]} onChange={(v) => set({ grain: +v })} />
      <Toggle label="Remove doubles (non-maximum suppression)" on={p.nms} onChange={(nms) => set({ nms })} />
      {p.nms && <Slider label="Boxes may overlap up to an IoU of" min={0} max={0.9} step={0.05} value={p.limit} onChange={(limit) => set({ limit })} />}
    </Bench>
  );
}
const Look = ({ value, set }: { value: string; set: (v: string) => void }) => <Wide><Choice label="Look at" value={value} options={[["scene", "A whole picture"], ["pair", "Two boxes"]]} onChange={set} /></Wide>;
function Rect({ b, color }: { b: { x: number; y: number; w: number; h: number }; color: string }) {
  const { sx, sy } = useFrame();
  return <rect x={sx(b.x)} y={Math.min(sy(b.y), sy(b.y + b.h))} width={sx(b.x + b.w) - sx(b.x)} height={Math.abs(sy(b.y + b.h) - sy(b.y))} fill={color} fillOpacity={0.25} stroke={color} strokeWidth={2} />;
}

/* -------------------------------------------------------------- segmentation */
const VIEWS: [View, string][] = [["nothing", "Marks nothing"], ["pixel", "Close up"], ["wide", "Wide view"], ["both", "Both"]];
export function Masks() {
  const [p, set] = useParams({ how: "pixel" as string, size: 6, grain: 0.25, cut: 0.5 });
  const m = useMemo(() => segment(p.size, p.grain, p.how as View, p.cut), [p.size, p.grain, p.how, p.cut]), s = maskScores(m.guess, m.mask);
  const errors = m.guess.map((r, i) => r.map((g, j) => (g && m.mask[i][j] ? 0.45 : g ? 1 : m.mask[i][j] ? -1 : 0)));
  return (
    <Bench p={p}
      stage={
        <div className="grid grid-cols-3 gap-3 text-xs text-bench-soft">
          <figure><Pixels m={m.img} label="The scan" /><figcaption className="mt-1.5">Scan</figcaption></figure>
          <figure><Pixels m={m.mask} label="The true mask" /><figcaption className="mt-1.5">True mask</figcaption></figure>
          <figure><Pixels m={errors} signed label="Guess compared with the truth" /><figcaption className="mt-1.5">Guess. Pale orange: right, bright orange: marked by mistake, blue: missed</figcaption></figure>
        </div>
      }
      readout={[{ label: "Pixels that are right", value: pct(s.right, 1) }, { label: "Dice", value: fmt(s.dice), tone: "goal" }, { label: "IoU", value: fmt(s.iou), tone: "pos" }]}
      say={p.how === "nothing" ? "It never marks anything, and most pixels are still right, because most of the picture is background. Dice sees through it." : p.how === "pixel" ? "It judges each pixel by itself and its direct neighbours. The edge is sharp, but noise gets through." : p.how === "wide" ? "It judges each pixel by its wider surroundings. Noise is averaged away, and so is some of the edge." : "The wide view says where the object is, and the close view says where its edge runs. A U-Net joins the two in the same way."}
    >
      <Wide><Choice label="What the network can see" value={p.how} options={VIEWS} onChange={(how) => set({ how })} /></Wide>
      <Slider label="Size of the object" min={3} max={11} step={1} value={p.size} onChange={(size) => set({ size })} />
      <Slider label="Noise" min={0.05} max={0.5} step={0.05} value={p.grain} onChange={(grain) => set({ grain })} />
      <Slider label="Mark a pixel from this probability" min={0.1} max={0.9} step={0.05} value={p.cut} onChange={(cut) => set({ cut })} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ word2vec */
const SHOWN: [string, string[]][] = [["places", ["paris", "rome", "delhi", "tokyo"]], ["food", ["bread", "rice", "mango", "apple"]], ["animals", ["cat", "dog", "horse", "cow"]], ["court", ["king", "queen", "prince", "princess"]]];
export function WordGame() {
  const [p, set] = useParams({ n: 600, reach: 2, noise: 5, rounds: 10, word: "paris" as string });
  const m = useMemo(() => skipgram(corpus(p.n), { reach: p.reach, noise: p.noise, dims: 8, rounds: p.rounds }), [p.n, p.reach, p.noise, p.rounds]);
  const map = useMemo(() => {
    const unit = m.vec.map((v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); }), { mid, axes } = pca(unit, 2);
    const flat = unit.map((v) => axes.map((a) => sum(a.map((x, k) => x * (v[k] - mid[k]))))), known = flat.filter((_, k) => SHOWN.some(([, ws]) => ws.includes(m.words[k])));
    // Stretch the map until the coloured words fill it.
    const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1].map((d) => f(...known.map((v) => v[d]))));
    return flat.map((v) => v.map((x, d) => (2 * (x - lo[d])) / (hi[d] - lo[d] || 1) - 1));
  }, [m]);
  const i = m.words.indexOf(p.word), near = i < 0 ? [] : closest(m, m.vec[i], [p.word]).slice(0, 6), of = (w: string) => SHOWN.findIndex(([, ws]) => ws.includes(w));
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
          <Plot x={[-1.1, 1.45]} y={[-1.12, 1.12]} w={420} h={340} axes={false} label="Map of the learned words">
            {m.words.map((w, k) => of(w) >= 0 && <g key={w}><Dot x={map[k][0]} y={map[k][1]} r={w === p.word ? 7 : 5} color={HUES[of(w)]} /><Note x={map[k][0]} y={map[k][1]} dx={7} dy={4} size={12} color={HUES[of(w)]}>{w}</Note></g>)}
          </Plot>
          <div className="space-y-3"><p className="text-sm text-bench-soft">Closest to “{p.word}”</p><Odds items={near.map((x) => ({ name: x.word, p: Math.max(0, x.sim), note: fmt(x.sim), color: of(x.word) >= 0 ? HUES[of(x.word)] : C.soft }))} /></div>
        </div>
      }
      readout={[{ label: "Word pairs in the text", value: m.pairs.toLocaleString("en"), tone: "pos" }, { label: "Surprise per pair", value: fmt(m.loss.at(-1)!), tone: "neg" }, { label: "Words whose closest is of their kind", value: pct(grouped(m)), tone: "goal" }]}
      say={grouped(m) > 0.9 ? "Nobody told it what a city is. Cities ended up together because they are used in the same places in a sentence." : p.rounds < 5 ? "After so little practice, the arrows still point almost anywhere." : "There is too little text: many words have been seen only once or never."}
    >
      <Wide><Choice label="Word" value={p.word} options={pick(["paris", "mango", "cat", "queen"])} onChange={(word) => set({ word })} /></Wide>
      <Choice label="Sentences to read" value={String(p.n)} options={pick([30, 150, 600])} onChange={(v) => set({ n: +v })} />
      <Choice label="Times it reads them" value={String(p.rounds)} options={pick([1, 3, 10, 30])} onChange={(v) => set({ rounds: +v })} />
      <Slider label="Neighbours on each side" min={1} max={5} step={1} value={p.reach} onChange={(reach) => set({ reach })} />
      <Slider label="Random words per pair" min={1} max={10} step={1} value={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}

/* ---------------------------------------------------------- latent diffusion */
export function LatentDiffusion() {
  const [p, set] = useParams({ dims: 8, wish: "X" as string, guide: 1, rounds: 20, at: 1 });
  const c = useMemo(() => codes(p.dims), [p.dims]), wish = Math.max(0, WISHES.indexOf(p.wish));
  const d = useMemo(() => dream(c, { wish, guide: p.guide, rounds: p.rounds }), [c, wish, p.guide, p.rounds]);
  const many = useMemo(() => dreamScores(c, dream(c, { wish, guide: p.guide, rounds: p.rounds }, 40).stages.at(-1)!, wish), [c, wish, p.guide, p.rounds]);
  const now = d.stages[Math.round(p.at * (d.stages.length - 1))];
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">{now.map((z, i) => <Pixels key={i} m={asPicture(drawCode(c, z))} label={`Picture ${i + 1}`} />)}</div>
          <Cells label="The codes that the model really works on" m={now} rows={now.map((_, i) => `picture ${i + 1}`)} max={3} show={p.dims <= 8} size={p.dims <= 8 ? 40 : 24} />
        </div>
      }
      readout={[{ label: "Numbers cleaned per step", value: `${p.dims} instead of ${PIX * PIX}`, tone: "pos" }, { label: "Detail that the code keeps", value: pct(c.kept), tone: "neg" }, { label: `Looks like ${p.wish}`, value: pct(many.fits), tone: "goal" }, { label: "Variety", value: fmt(many.variety, 1) }]}
      say={p.guide === 0 ? "Guidance 0 ignores the wish. You get any of the four letters." : p.guide > 4 ? "The wish is exaggerated strongly. The letters are clear and look more and more alike." : p.dims < 4 ? "So few numbers cannot describe the letters. The decoder can only give back a blur." : "All cleaning happens on the short codes. The decoder turns the last code into a picture."}
    >
      <Choice label="Wish" value={p.wish} options={pick(WISHES)} onChange={(w) => set({ wish: w })} />
      <Choice label="Numbers per picture (latent size)" value={String(p.dims)} options={pick([2, 4, 8, 16])} onChange={(v) => set({ dims: +v })} />
      <Slider label="Guidance" min={0} max={10} step={0.5} value={p.guide} onChange={(guide) => set({ guide })} />
      <Slider label="Steps of cleaning" min={1} max={40} step={1} value={p.rounds} onChange={(rounds) => set({ rounds })} />
      <Slider label="How far along" min={0} max={1} step={0.05} value={p.at} show={(v) => pct(v)} onChange={(at) => set({ at })} />
    </Bench>
  );
}
