"use client";

import { useMemo } from "react";
import { fmt } from "@/lib/utils";
import { FILMS, ratings } from "../lib/classical";
import { batchBest, batchLoss, borrowers, chances, checked, CLIFF, nearestRows, crossValidate, descendInBatches, fillIn, firstMap, fruit, askKernel, guessByTaste, judgeWay, keptNeighbours, kernelScore, kernelSvm, leakTrial, manySided, mapStep, neighbourChances, placesToTry, plain, priceModel, rescale, runBandit, sales, scaler, selfAlike, SPAN, survey, takeApart, townGuess, townOrders, trainSoftmax, typicalMiss, voteScore, type Columns, type Curious, type Fill, type Kernel, type Leak, type Many, type Scaling, type Way, type Why, type Written } from "../lib/methods";
import { argmax, clamp, dataset, mean, pca, range, std, sum, type Shape } from "../lib/ml";
import { Bar, Bench, C, Cells, Choice, Curve, Dot, Field, Handle, HUES, Note, Odds, Plot, Points, Seg, Slider, Toggle, Transport, Trend, useFrame, useParams, useSim, useTicker, Wide } from "./kit";

const pct = (v: number, d = 0) => `${fmt(v * 100, d)}%`;
const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.15, 1.15], y: [-1.15, 1.15] };

/* ------------------------------------------------ regression with many features */
const COLUMNS: [Columns, string][] = [["size", "Size only"], ["both", "Size and age"], ["copy", "Size, age and rooms"]];
export function ManyFeatures() {
  const [p, set] = useParams({ use: "size" as string, tie: 0.6, n: 40 });
  const m = useMemo(() => priceModel(p.n, p.tie, p.use as Columns), [p.n, p.tie, p.use]);
  const names = ["size", "age", "rooms"];
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <Plot x={[20, 100]} y={[20, 100]} h={300} label="The guess for 120 new flats against their real price" xLabel="price that the model says" yLabel="real price">
            <Seg a={[20, 20]} b={[100, 100]} color={C.goal} dash="5 5" />
            {m.dots.map((d, i) => <Dot key={i} x={d[0]} y={d[1]} r={4} color={C.neg} opacity={0.75} />)}
          </Plot>
          <Cells label="The weight of each feature" m={[m.w.slice(1)]} max={14} cols={names.slice(0, m.w.length - 1)} rows={["weight"]} digits={1} size={64} />
        </div>
      }
      readout={[{ label: "R² on known flats", value: fmt(m.known), tone: "neg" }, { label: "R² on new flats", value: fmt(m.fresh), tone: "goal" }, { label: "Weight of the size", value: fmt(m.w[1], 1), tone: "pos" }, { label: "It swings from sample to sample by", value: `± ${fmt(m.swing, 1)}` }]}
      say={p.use === "size" ? "The model knows nothing about age, so an old flat and a new one of the same size get the same price." : p.use === "both" ? "Each weight now says what one feature does while the other stays the same." : p.tie > 0.95 ? "Rooms and size say nearly the same. Many pairs of weights fit equally well, so the single weight is a matter of luck. The forecast is not." : "The number of rooms adds little, because size already tells most of it."}
    >
      <Wide><Choice label="Features that the model gets" value={p.use} options={COLUMNS} onChange={(use) => set({ use })} /></Wide>
      <Slider label="How closely rooms follow size" min={0} max={0.99} step={0.01} value={p.tie} onChange={(tie) => set({ tie })} />
      <Slider label="Flats to learn from" min={8} max={400} step={4} value={p.n} onChange={(n) => set({ n })} />
    </Bench>
  );
}

/* -------------------------------------------------------------- mini-batches */
const LOW = batchBest(), FLOOR = batchLoss(LOW);
export function MiniBatches() {
  const [p, set] = useParams({ batch: 32, lr: 0.1, read: 2048 });
  const path = useMemo(() => descendInBatches(p.batch, p.lr, p.read), [p.batch, p.lr, p.read]);
  const end = path[path.length - 1], lost = !(Math.hypot(...end) < 50);
  const slim = path.filter((_, i) => i % Math.ceil(path.length / 300) === 0 || i > path.length - 40);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Plot x={[-3, 3]} y={[-3, 3]} w={520} h={400} label="The way to the lowest loss, seen from above" xLabel="weight 1" yLabel="weight 2">
            <Field f={(a, b) => 1 - Math.sqrt(batchLoss([a, b]) - FLOOR) / 2.4} bands={8} n={36} />
            <Curve pts={slim.map((v) => [v[0], v[1]])} color={C.ink} width={1.8} />
            {path.length < 80 && path.map((v, i) => <Dot key={i} x={v[0]} y={v[1]} r={3} />)}
            <Dot x={LOW[0]} y={LOW[1]} r={6} color={C.goal} /><Note x={LOW[0]} y={LOW[1]} dx={10} dy={-8} color={C.goal}>lowest loss</Note>
          </Plot>
          {!lost && path.length > 2 && <Trend label="Loss after each step" max={8} series={[{ v: slim.map(batchLoss), color: C.pos, name: "loss on all 512 examples" }]} xName={`${path.length - 1} steps`} />}
        </div>
      }
      readout={[{ label: "Steps", value: path.length - 1, tone: "pos" }, { label: "Passes over the data (epochs)", value: fmt(p.read / 512, 1) }, { label: "Loss", value: lost ? "exploded" : fmt(batchLoss(end), 3), tone: "goal" }, { label: "Lowest possible", value: fmt(FLOOR, 3) }]}
      say={lost ? "Single examples can give very steep slopes. With this learning rate the steps grow and never come back." : p.batch === 512 ? `Every step uses all the data. The direction is exact, but there were only ${path.length - 1} steps.` : p.batch === 1 ? "One example per step: a great many steps, each in a slightly wrong direction. It arrives quickly and never quite settles." : "A small sample is right on average. So you can take many cheap steps for the price of a single exact one."}
    >
      <Wide><Choice label="Examples per step (batch size)" value={String(p.batch)} options={[["1", "1"], ["8", "8"], ["32", "32"], ["128", "128"], ["512", "All 512"]]} onChange={(b) => set({ batch: +b })} /></Wide>
      <Slider label="Learning rate" min={0.005} max={0.6} step={0.005} value={p.lr} show={(v) => v.toFixed(3)} onChange={(lr) => set({ lr })} />
      <Slider label="Examples read" min={512} max={10240} step={512} value={p.read} show={(v) => v.toLocaleString("en")} onChange={(read) => set({ read })} />
    </Bench>
  );
}

/* ------------------------------------------------------------------- softmax */
function Regions({ of }: { of: (x: number, y: number) => number }) {
  const { x, y, sx, sy } = useFrame(), n = 44;
  const [w, h] = [(sx(x[1]) - sx(x[0])) / n, (sy(y[0]) - sy(y[1])) / n];
  return <g opacity={0.24}>{range(n * n).map((i) => { const [a, b] = [x[0] + ((i % n) + 0.5) * (x[1] - x[0]) / n, y[0] + (Math.floor(i / n) + 0.5) * (y[1] - y[0]) / n]; return <rect key={i} x={sx(a) - w / 2} y={sy(b) - h / 2} width={w + 0.5} height={h + 0.5} fill={HUES[of(a, b)]} />; })}</g>;
}
const FRUIT = ["apple", "lemon", "plum", "kiwi", "mango"];
export function ManyClasses() {
  const [p, set] = useParams({ kinds: 3, spread: 0.18, rounds: 200, x: 0, y: 0.1 });
  const { d, m, right } = useMemo(() => {
    const d = fruit(p.kinds, p.spread, 150, 3), fresh = fruit(p.kinds, p.spread, 600, 8), m = trainSoftmax(d.X, d.y, p.kinds, p.rounds);
    return { d, m, right: mean(fresh.X.map((x, i) => +(argmax(chances(m, x)) === fresh.y[i]))) };
  }, [p.kinds, p.spread, p.rounds]);
  const now = chances(m, [p.x, p.y]), top = argmax(now);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <Plot {...BOX} axes={false} h={360} label="Fruit by two measurements, with the area of each class">
            <Regions of={(x, y) => argmax(chances(m, [x, y]))} />
            {d.X.map((x, i) => <Dot key={i} x={x[0]} y={x[1]} r={4} color={HUES[d.y[i]]} />)}
            <Handle x={p.x} y={p.y} color={C.ink} label="A new fruit" onMove={(q) => set({ x: +q.x.toFixed(2), y: +q.y.toFixed(2) })} />
          </Plot>
          <Odds items={now.map((v, k) => ({ name: FRUIT[k], p: v, color: HUES[k] }))} digits={1} />
        </div>
      }
      readout={[{ label: "The new fruit is most likely", value: FRUIT[top], tone: "goal" }, { label: "Chances add up to", value: pct(sum(now)) }, { label: "Right on 600 new fruits", value: pct(right, 1), tone: "pos" }, { label: "Blind guessing", value: pct(1 / p.kinds) }]}
      say={p.rounds === 0 ? "Before learning, every class gets the same score, so all chances are equal." : now[top] < 0.6 ? "Near a border the chances are shared. The model does not know, and says so." : "One score per class, and softmax turns the scores into chances. What one class wins, the others lose."}
    >
      <Slider label="Kinds of fruit" min={2} max={5} step={1} value={p.kinds} onChange={(kinds) => set({ kinds })} />
      <Slider label="How much they overlap" min={0.05} max={0.5} step={0.01} value={p.spread} onChange={(spread) => set({ spread })} />
      <Wide><Slider label="Learning steps" min={0} max={300} step={5} value={p.rounds} onChange={(rounds) => set({ rounds })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------------ cross-validation */
export function Folds() {
  const [p, set] = useParams({ n: 60, folds: 5, seed: 1 });
  const { scores, truth, one, all } = useMemo(() => {
    const pts = plain(p.n, 1), many = range(20).map((s) => crossValidate(pts, p.folds, s + 1));
    return { scores: crossValidate(pts, p.folds, p.seed), truth: voteScore(pts, plain(1000, 500)), one: std(many.map((v) => v[0])), all: std(many.map(mean)) };
  }, [p.n, p.folds, p.seed]);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <div role="img" aria-label="Which part is held back in each round" className="space-y-1.5 rounded-lg bg-bench-deep p-3 text-xs">
            {scores.map((s, f) => <div key={f} className="flex items-center gap-2"><span className="w-14 shrink-0 text-bench-soft">Round {f + 1}</span><span className="flex h-4 grow gap-0.5">{scores.map((_, k) => <i key={k} className="grow rounded-sm" style={{ background: k === f ? C.pos : C.raise }} />)}</span><b className="w-10 shrink-0 text-right">{pct(s)}</b></div>)}
          </div>
          <Plot x={[0.4, 1]} y={[0, 1]} h={110} label="The score of each round, their mean and the true skill" xLabel="share right">
            {scores.map((s, i) => <Dot key={i} x={Math.max(0.4, s)} y={0.3 + 0.05 * (i % 5)} color={C.pos} opacity={0.8} />)}
            <Seg a={[mean(scores), 0]} b={[mean(scores), 1]} color={C.goal} width={3} /><Seg a={[truth, 0]} b={[truth, 1]} color={C.ink} dash="4 4" />
          </Plot>
        </div>
      }
      readout={[{ label: "Mean of all rounds", value: pct(mean(scores), 1), tone: "goal" }, { label: "True skill", value: pct(truth, 1) }, { label: "One round alone is off by", value: `± ${pct(one, 1)}`, tone: "pos" }, { label: "The mean is off by", value: `± ${pct(all, 1)}`, tone: "goal" }]}
      say={`Orange is held back for checking. Each example is checked exactly once. The two last numbers show how much a result changes if you only shuffle the rows again, over 20 shuffles. ${p.folds > 6 ? "More rounds mean more training runs." : ""}`}
    >
      <Slider label="Parts (folds)" min={2} max={10} step={1} value={p.folds} onChange={(folds) => set({ folds })} />
      <Slider label="Examples" min={20} max={200} step={10} value={p.n} onChange={(n) => set({ n })} />
      <Wide><Slider label="Shuffle again" min={1} max={20} step={1} value={p.seed} show={(v) => `no. ${v}`} onChange={(seed) => set({ seed })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------------------- data leakage */
const LEAKS: [Leak, string][] = [["none", "No leak"], ["choose", "Columns chosen before the split"], ["twice", "Same patient on both sides"], ["later", "A column from the future"]];
const TOLD: Record<Leak, string> = {
  none: "The measurements say nothing about the illness, and an honest test shows it: about as good as a coin.",
  choose: "Among many columns, a few fit by luck. They were picked with the help of the test rows, so luck looks like skill.",
  twice: "Each patient has two scans. If one is in training and the other in the test, recognising the person is enough.",
  later: "One column is filled in after the diagnosis. It gives the answer away in the test, and it is empty when you need it.",
};
export function Leaks() {
  const [p, set] = useParams({ leak: "none" as string, n: 60, columns: 200 });
  const runs = useMemo(() => range(12).map((s) => leakTrial(p.leak as Leak, p.n, p.columns, s + 1)), [p.leak, p.n, p.columns]);
  const [test, use] = [mean(runs.map((r) => r.test)), mean(runs.map((r) => r.use))];
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 13]} y={[0, 1.05]} h={280} label="Score in the test and in real use, for 12 repetitions" xLabel="repetition" yLabel="share right">
          <Seg a={[0, 0.5]} b={[13, 0.5]} dash="5 5" /><Note x={0.2} y={0.5} dy={16} color={C.soft} size={12}>a coin</Note>
          {runs.map((r, i) => <g key={i}><Bar x={i + 0.8} width={0.36} y={r.test} color={C.pos} /><Bar x={i + 1.2} width={0.36} y={r.use} color={C.neg} /></g>)}
        </Plot>
      }
      readout={[{ label: "Score in your test", value: pct(test), tone: "pos" }, { label: "Score in real use", value: pct(use), tone: "neg" }, { label: "Fooled by, in points", value: fmt(100 * Math.max(0, test - use), 0), tone: "goal" }]}
      say={TOLD[p.leak as Leak]}
    >
      <Wide><Choice label="The mistake" value={p.leak} options={LEAKS} onChange={(leak) => set({ leak })} /></Wide>
      <Slider label="Rows in the table" min={40} max={300} step={20} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Useless columns" min={10} max={300} step={10} value={p.columns} onChange={(columns) => set({ columns })} />
    </Bench>
  );
}

/* -------------------------------------------------------------- tuning settings */
export function Tuning() {
  const [p, set] = useParams({ how: "grid" as string, side: 2, seed: 1, map: false });
  const got = useMemo(() => placesToTry(p.how, p.side, p.seed).map(([u, v]) => ({ u, v, s: checked(u, v) })), [p.how, p.side, p.seed]);
  const map = useMemo(() => (p.map ? range(18).map((i) => range(18).map((j) => checked((i + 0.5) / 18, (j + 0.5) / 18))) : null), [p.map]);
  const win = got.reduce((a, b) => (b.s > a.s ? b : a));
  const final = useMemo(() => checked(win.u, win.v, true), [win.u, win.v]);
  const [c, g] = [SPAN.c[0] + win.u * (SPAN.c[1] - SPAN.c[0]), SPAN.g[0] + win.v * (SPAN.g[1] - SPAN.g[0])];
  return (
    <Bench p={p}
      stage={
        <Plot x={SPAN.c as [number, number]} y={SPAN.g as [number, number]} w={520} h={380} label="Pairs of settings that were tried" xLabel="C, as a power of ten" yLabel="gamma, as a power of ten">
          {map && <Field n={36} f={(x, y) => { const [i, j] = [(x - SPAN.c[0]) / 6, (y - SPAN.g[0]) / 5].map((v) => clamp(Math.floor(v * 18), 0, 17)); return (map[i][j] - 0.72) / 0.19; }} />}
          {got.map((q, i) => { const [x, y] = [SPAN.c[0] + q.u * 6, SPAN.g[0] + q.v * 5]; return <g key={i}><Dot x={x} y={y} r={q === win ? 8 : 5} color={q === win ? C.goal : C.ink} />{got.length < 17 && <Note x={x} y={y} dx={9} dy={-7} size={12} color={q === win ? C.goal : C.ink}>{pct(q.s)}</Note>}</g>; })}
        </Plot>
      }
      readout={[{ label: "Models trained", value: got.length }, { label: "Best on the validation set", value: pct(win.s, 1), tone: "goal" }, { label: "Same model on the test set", value: pct(final, 1), tone: "pos" }, { label: "Winning settings", value: `C = ${(10 ** c).toPrecision(2)}, γ = ${(10 ** g).toPrecision(2)}` }]}
      say={p.how === "grid" ? `The grid trains ${got.length} models, but tries only ${p.side} different values of each setting.` : `Random places try ${got.length} different values of each setting with the same work.`}
    >
      <Choice label="Where to try" value={p.how} options={[["grid", "Grid"], ["random", "Random"]]} onChange={(how) => set({ how })} />
      <Toggle label="Show the whole map (324 models)" on={p.map} onChange={(map) => set({ map })} />
      <Slider label="Tries" min={2} max={6} step={1} value={p.side} show={(v) => `${v * v}`} onChange={(side) => set({ side })} />
      <Slider label="Other random places" min={1} max={12} step={1} value={p.seed} show={(v) => `no. ${v}`} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

/* -------------------------------------------------------- one scale for all columns */
const SCALES: [Scaling, string][] = [["none", "As it is"], ["standard", "Standardise"], ["minmax", "0 to 1"], ["robust", "Median and quartiles"]];
export function Scales() {
  const [p, set] = useParams({ how: "none" as string, rich: false, age: 35, pay: 45 });
  const r = useMemo(() => {
    const a = borrowers(200, 1, p.rich), q = borrowers(400, 2), s = scaler(a.X, p.how as Scaling), X = rescale(a.X, s);
    return { a, s, X, right: mean(rescale(q.X, s).map((x, i) => +(+(mean(nearestRows(X, x, 5).rows.map((k) => a.y[k])) > 0.5) === q.y[i]))) };
  }, [p.how, p.rich]);
  const near = nearestRows(r.X, rescale([[p.age, p.pay * 1000]], r.s)[0], 5);
  return (
    <Bench p={p}
      stage={
        <Plot x={[18, 72]} y={[15, 105]} h={340} label="People by age and income, with the five nearest to one person" xLabel="age in years" yLabel="income in thousand rupees">
          {r.a.X.map((x, i) => <Dot key={i} x={x[0]} y={Math.min(105, x[1] / 1000)} r={near.rows.includes(i) ? 7 : 4} color={r.a.y[i] ? C.pos : C.neg} ring={near.rows.includes(i) ? C.goal : undefined} opacity={near.rows.includes(i) ? 1 : 0.6} />)}
          {near.rows.map((i) => <Seg key={i} a={[p.age, p.pay]} b={[r.a.X[i][0], r.a.X[i][1] / 1000]} color={C.goal} />)}
          <Handle x={p.age} y={p.pay} color={C.ink} label="The person you ask about" onMove={(q) => set({ age: +q.x.toFixed(0), pay: +q.y.toFixed(0) })} />
        </Plot>
      }
      readout={[{ label: "Income decides", value: pct(near.second), tone: "pos" }, { label: "Age decides", value: pct(1 - near.second), tone: "neg" }, { label: "Right on 400 new people", value: pct(r.right, 1), tone: "goal" }]}
      say={p.how === "none" ? "A difference of 1,000 rupees counts as much as 1,000 years. The nearest people have the same income and any age." : p.how === "minmax" && p.rich ? "The rich person defines 1. Everybody else is squeezed together near 0, so income hardly counts any more." : p.how === "standard" && p.rich ? "One extreme value inflates the standard deviation, so income counts for less than it should." : "Both columns now count about the same, and the five nearest people are near in both."}
    >
      <Wide><Choice label="Scale" value={p.how} options={SCALES} onChange={(how) => set({ how })} /></Wide>
      <Wide><Toggle label="Add one person who earns 5 million" on={p.rich} onChange={(rich) => set({ rich })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------------------- categories */
const WRITTEN: [Written, string][] = [["number", "A number: 1, 2, 3 …"], ["onehot", "One-hot"], ["average", "Average of the town"]];
export function Towns() {
  const [p, set] = useParams({ how: "number" as string, towns: 4, extra: 5 });
  const r = useMemo(() => {
    const d = townOrders(p.towns, 400, 1), q = townOrders(p.towns, 2000, 2), g = townGuess(d, p.towns, p.how as Written, p.extra);
    return { d, g, known: typicalMiss(d.town.map((t) => g[t]), d.amount), fresh: typicalMiss(q.town.map((t) => g[t]), q.amount) };
  }, [p.how, p.towns, p.extra]);
  const few = Math.min(p.towns, 40);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-0.6, few - 0.4]} y={[0, 110]} h={290} label="What the model answers for each town, and what is usual there" xLabel={few < p.towns ? "the 40 largest towns" : "town"} yLabel="usual order">
          {range(few).map((t) => <g key={t}><Bar x={t} width={0.7} y={clamp(r.g[t], 0, 110)} color={C.pos} opacity={0.8} /><Seg a={[t - 0.42, r.d.usual[t]]} b={[t + 0.42, r.d.usual[t]]} color={C.goal} width={3} /></g>)}
        </Plot>
      }
      readout={[{ label: "Columns for the model", value: p.how === "onehot" ? p.towns : 1 }, { label: "Typical miss on known orders", value: fmt(r.known, 1), tone: "neg" }, { label: "Typical miss on new orders", value: fmt(r.fresh, 1), tone: "goal" }, { label: "No model can beat", value: "20.0" }]}
      say={p.how === "number" ? "The numbers are only names, but the model takes them as amounts. It can draw one straight line through the towns and no more." : p.how === "onehot" ? p.towns > 50 ? "Many towns have only one or two orders. Their column learns those by heart, and new orders suffer." : "Each town has a column of its own, and so a weight of its own." : p.extra === 0 ? "Without extra weight, the average of a small town is as unreliable as its own column." : `Each town's average is mixed with ${p.extra} imaginary orders of average size. Small towns stay close to the overall mean.`}
    >
      <Wide><Choice label="How the town is written" value={p.how} options={WRITTEN} onChange={(how) => set({ how })} /></Wide>
      <Slider label="Different towns, with 400 orders in all" min={4} max={200} step={4} value={p.towns} onChange={(towns) => set({ towns })} />
      <Slider label="Imaginary average orders per town" min={0} max={50} step={1} value={p.extra} onChange={(extra) => set({ extra })} />
    </Bench>
  );
}

/* --------------------------------------------------------------- missing values */
const WHY: [Why, string][] = [["chance", "By pure chance"], ["age", "Young people answer less"], ["itself", "High earners answer less"]];
const FILL: [Fill, string][] = [["drop", "Drop the rows"], ["mean", "Fill in the mean"], ["model", "Predict from the age"]];
export function Holes() {
  const [p, set] = useParams({ why: "chance" as string, how: "drop" as string, share: 0.4 });
  const d = useMemo(() => survey(p.why as Why, p.share), [p.why, p.share]);
  const full = fillIn(d, p.how as Fill), pays = (v: { pay: number }[]) => v.map((q) => q.pay);
  const [truth, now] = [mean(pays(d)), mean(pays(full))];
  return (
    <Bench p={p}
      stage={
        <Plot x={[18, 67]} y={[0, 80]} h={320} label="Age and income, with the values that were filled in" xLabel="age" yLabel="income in thousand rupees">
          {d.map((q, i) => (q.gone ? <Dot key={i} x={q.age} y={q.pay} r={3} color={C.soft} opacity={0.35} /> : <Dot key={i} x={q.age} y={q.pay} r={4} color={C.neg} opacity={0.8} />))}
          {full.map((q, i) => q.gone && <Dot key={`f${i}`} x={q.age} y={q.pay} r={4} color={C.pos} />)}
          <Seg a={[18, truth]} b={[67, truth]} color={C.ink} dash="5 5" /><Seg a={[18, now]} b={[67, now]} color={C.goal} width={2.5} />
        </Plot>
      }
      readout={[{ label: "True mean income", value: fmt(truth, 1) }, { label: "Mean after repair", value: fmt(now, 1), tone: "goal" }, { label: "Off by", value: fmt(now - truth, 1), tone: "pos" }, { label: "Spread, and the true spread", value: `${fmt(std(pays(full)), 1)} of ${fmt(std(pays(d)), 1)}` }]}
      say={p.share === 0 ? "Nothing is missing yet." : p.why === "chance" ? p.how === "mean" ? "The mean is right, but the filled values form a flat line. The spread shrinks, and the link with age is weakened." : "The gaps are spread evenly, so what is left still speaks for everybody." : p.why === "age" ? p.how === "model" ? "The reason for the gaps is known and in the table. Using it repairs nearly all of the damage." : "The young are missing, and they earn less. What is left makes everybody look richer." : "The highest incomes hide themselves. Nothing else in the table says so, and no way of filling repairs it completely."}
    >
      <Wide><Choice label="Why incomes are missing" value={p.why} options={WHY} onChange={(why) => set({ why })} /></Wide>
      <Wide><Choice label="What you do about it" value={p.how} options={FILL} onChange={(how) => set({ how })} /></Wide>
      <Wide><Slider label="Missing" min={0} max={0.7} step={0.05} value={p.share} show={(v) => pct(v)} onChange={(share) => set({ share })} /></Wide>
    </Bench>
  );
}

/* --------------------------------------------------------------------- kernels */
export function Kernels() {
  const [p, set] = useParams({ kind: "linear" as string, shape: "circle" as string, gamma: 0.5, noise: 0.1 });
  const g = 10 ** p.gamma;
  const { seen, m, known, fresh } = useMemo(() => {
    const seen = dataset(p.shape as Shape, 100, p.noise, 3), m = kernelSvm(seen, 10, p.kind as Kernel, 10 ** p.gamma);
    return { seen, m, known: kernelScore(m, seen), fresh: kernelScore(m, dataset(p.shape as Shape, 400, p.noise, 71)) };
  }, [p.kind, p.shape, p.gamma, p.noise]);
  const hold = new Set(m.at.map((a) => `${a[0]},${a[1]}`));
  return (
    <Bench p={p}
      stage={
        <Plot {...BOX} axes={false} w={520} h={440} label="Two classes and the border that the kernel allows">
          <Field f={(x, y) => clamp(askKernel(m, x, y), -1, 1)} n={48} opacity={0.5} />
          <Points pts={seen} ring={(q) => hold.has(`${q.x},${q.y}`)} />
        </Plot>
      }
      readout={[{ label: "Support vectors", value: `${m.at.length} of 100`, tone: "pos" }, { label: "Right on known points", value: pct(known) }, { label: "Right on new points", value: pct(fresh), tone: "goal" }]}
      say={p.kind === "linear" ? "The plain dot product allows only a straight border." : p.kind === "square" ? "(a · b + 1)² contains all squares and products of the coordinates. Its borders are ellipses and other smooth curves of the second degree." : g > 60 ? "Each point is only like itself. The border closes tightly around single points: learned by heart." : g < 0.3 ? "Everything looks alike, so the border is nearly straight again." : "Points nearby count, and points far away do not. The border can take any smooth shape."}
    >
      <Wide><Choice label="Kernel" value={p.kind} options={[["linear", "Linear"], ["square", "Quadratic"], ["rbf", "RBF (nearness)"]]} onChange={(kind) => set({ kind })} /></Wide>
      <Slider label="Gamma: how quickly nearness fades (RBF)" min={-1} max={2.5} step={0.1} value={p.gamma} show={(v) => (10 ** v).toPrecision(2)} onChange={(gamma) => set({ gamma })} />
      <Slider label="Noise" min={0} max={0.25} step={0.01} value={p.noise} onChange={(noise) => set({ noise })} />
      <Wide><Choice label="Data" value={p.shape} options={[["circle", "Ring"], ["moons", "Two moons"], ["xor", "Four corners"], ["blobs", "Two crowds"]]} onChange={(shape) => set({ shape })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------- maps of many-sided data: t-SNE */
export function NeighbourMap() {
  const [p, set] = useParams({ kind: "groups" as string, perplexity: 20, playing: false });
  const { d, P, flat } = useMemo(() => {
    const d = manySided(p.kind as Many), a = pca(d.X, 2);
    return { d, P: neighbourChances(d.X, p.perplexity), flat: d.X.map((x) => a.axes.map((v) => sum(v.map((u, j) => u * (x[j] - a.mid[j]))))) };
  }, [p.kind, p.perplexity]);
  const [m, step, restart] = useSim(`${p.kind}|${p.perplexity}`, () => firstMap(d.X.length));
  const done = m.t >= 400;
  const go = (n: number) => step((o) => { for (let i = 0; i < n && o.t < 400; i++) o = mapStep(o, P); return o; });
  useTicker(p.playing && !done, () => go(4), 20);
  const draw = (Y: number[][], label: string, name: string) => { const top = 1.1 * Math.max(0.05, ...Y.flat().map(Math.abs)); return <Plot x={[-top, top]} y={[-top, top]} w={400} h={360} axes={false} label={label}>{Y.map((v, i) => <Dot key={i} x={v[0]} y={v[1]} r={5} color={HUES[d.kind[i]]} opacity={0.85} />)}<Note x={-top * 0.95} y={top * 0.88} color={C.soft}>{name}</Note></Plot>; };
  return (
    <Bench p={p} steps={m.t}
      stage={<div className="grid gap-3 sm:grid-cols-2">{draw(m.Y, "The map made by t-SNE", "t-SNE")}{draw(flat, "The same data under PCA", "PCA")}</div>}
      readout={[{ label: "Steps", value: `${m.t} of 400` }, { label: "Neighbours kept by t-SNE", value: pct(keptNeighbours(d.X, m.Y)), tone: "goal" }, { label: "Neighbours kept by PCA", value: pct(keptNeighbours(d.X, flat)), tone: "neg" }]}
      say={m.t === 0 ? "90 items with 10 measurements each. t-SNE begins with all of them in a random heap." : p.kind === "noise" ? "There are no groups here at all: the colours were given out at random. Clumps on such a map prove nothing." : p.kind === "groups" ? "In truth, blue lies next to orange, and lime five times as far away. On the t-SNE map you cannot see that." : "The items form a closed ring in ten dimensions."}
    >
      <Wide><Transport play="Make the map" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={() => go(20)} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Slider label="Neighbours that count (perplexity)" min={2} max={60} step={1} value={p.perplexity} onChange={(perplexity) => set({ perplexity })} />
      <Choice label="Data" value={p.kind} options={[["groups", "Three groups"], ["noise", "Pure noise"], ["ring", "A ring"]]} onChange={(kind) => set({ kind })} />
    </Bench>
  );
}

/* ---------------------------------------------------------- people of similar taste */
export function SimilarTaste() {
  const [p, set] = useParams({ who: 1, k: 3, share: 0.7 });
  const d = useMemo(() => ratings(p.share), [p.share]);
  const all = useMemo(() => d.full.map((row, i) => row.map((v, j) => ({ v, known: d.seen[i][j], ...guessByTaste(d.full, d.seen, i, j, p.k) }))), [d, p.k]);
  const hidden = all.flat().filter((c) => !c.known), miss = Math.sqrt(mean(hidden.map((c) => (c.guess - c.v) ** 2)));
  const popular = FILMS.map((_, j) => mean(all.filter((r) => r[j].known).map((r) => r[j].v)));
  const plainMiss = Math.sqrt(mean(all.flatMap((r) => r.flatMap((c, j) => (c.known ? [] : [(popular[j] - c.v) ** 2])))));
  const mine = all[p.who - 1], open = range(FILMS.length).filter((j) => !mine[j].known), pickOf = open.sort((a, b) => mine[b].guess - mine[a].guess)[0];
  const friends = pickOf === undefined ? [] : mine[pickOf].from.map((q) => q.who);
  const rows = [p.who - 1, ...friends];
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <div className="rounded-lg bg-bench-deep p-3"><Cells label="One person and the people with the most similar taste" m={rows.map((i) => all[i].map((c) => (c.known ? c.v - 3 : 0)))} max={2} show={false} size={38} rows={rows.map((i, n) => (n ? `no. ${i + 1}` : "you"))} cols={FILMS} mark={(i, j) => all[rows[i]][j].known} /></div>
          <Odds max={5} items={range(FILMS.length).map((j) => ({ name: FILMS[j], p: mine[j].known ? mine[j].v : mine[j].guess, color: mine[j].known ? C.soft : j === pickOf ? C.goal : C.pos, note: `${fmt(mine[j].known ? mine[j].v : mine[j].guess, 1)}${mine[j].known ? " given" : " guess"}` }))} />
        </div>
      }
      readout={[{ label: "Suggested next", value: pickOf === undefined ? "nothing left" : FILMS[pickOf], tone: "goal" }, { label: "Miss on hidden ratings", value: fmt(miss), tone: "pos" }, { label: "With the film's average instead", value: fmt(plainMiss) }]}
      say={miss > plainMiss ? "Two people have hardly rated the same films, so nobody can tell whose taste is alike. The average of the film is the better guess." : "Green frames are real ratings: orange is liked, blue disliked. The people below you rated the same films in a similar way, and they know the suggested one."}
    >
      <Slider label="You are person" min={1} max={14} step={1} value={p.who} show={(v) => `no. ${v}`} onChange={(who) => set({ who })} />
      <Slider label="People to ask" min={1} max={8} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Wide><Slider label="Ratings that are known" min={0.3} max={0.85} step={0.05} value={p.share} show={(v) => pct(v)} onChange={(share) => set({ share })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------------- a series in parts */
export function SeriesParts() {
  const [p, set] = useParams({ rhythm: 7, rise: 0.5, week: 10, noise: 3 });
  const y = useMemo(() => sales(p), [p.rise, p.week, p.noise]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = takeApart(y, p.rhythm), top = 60;
  const strip = (v: (number | null)[], color: string, name: string, range: [number, number]) => (
    <Plot x={[0, y.length]} y={range} h={104} label={name}><Curve pts={v.flatMap((q, i) => (q === null ? [] : [[i, q] as [number, number]]))} color={color} width={2} /><Note x={1} y={range[1]} dy={14} color={color} size={12}>{name}</Note></Plot>
  );
  const echo = range(14).map((i) => selfAlike(y, i + 1));
  const [lo, hi] = [Math.min(...y) - 5, Math.max(...y) + 12];
  return (
    <Bench p={p}
      stage={
        <div className="space-y-1.5">
          {strip(y, C.ink, "sales per day", [lo, hi])}{strip(t.trend, C.pos, "trend", [lo, hi])}{strip(t.season, C.goal, "season", [-top / 2, top / 2])}{strip(t.rest, C.neg, "rest", [-top / 2, top / 2])}
          <Plot x={[0.4, 14.6]} y={[-0.6, 1]} h={130} label="How much the series resembles itself some days earlier" xLabel="days earlier">{echo.map((v, i) => <Bar key={i} x={i + 1} width={0.7} y={v} color={i + 1 === p.rhythm ? C.goal : C.soft} />)}</Plot>
        </div>
      }
      readout={[{ label: `Explained by a rhythm of ${p.rhythm} days`, value: pct(t.explained), tone: "goal" }, { label: "Resembles itself a week earlier", value: fmt(echo[6]), tone: "pos" }, { label: "Spread of the rest", value: fmt(std(t.rest.filter((v): v is number => v !== null)), 1), tone: "neg" }]}
      say={p.rhythm === 7 ? p.week === 0 ? "There is no weekly rhythm in this series. What looks like a season is noise, averaged over a few weeks." : "A week is the right length: the season repeats, and little is left over." : "Wrong length. The weekdays are mixed up, so the season looks flat and the rhythm ends up in the rest."}
    >
      <Slider label="Length of the rhythm you assume" min={2} max={14} step={1} value={p.rhythm} show={(v) => `${v} days`} onChange={(rhythm) => set({ rhythm })} />
      <Slider label="Growth per day" min={-0.5} max={1} step={0.1} value={p.rise} onChange={(rise) => set({ rise })} />
      <Slider label="Strength of the week" min={0} max={20} step={1} value={p.week} onChange={(week) => set({ week })} />
      <Slider label="Noise" min={0} max={15} step={1} value={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}

/* ----------------------------------------------------------- trying and choosing */
const CURIOUS: [Curious, string][] = [["never", "Always the best so far"], ["sometimes", "Sometimes at random"], ["bounds", "Benefit of the doubt (UCB)"], ["belief", "Draw from beliefs (Thompson)"]];
export function Adverts() {
  const [p, set] = useParams({ how: "never" as string, eps: 0.1, tries: 1000, near: false });
  const chance = p.near ? [0.1, 0.11, 0.12, 0.13] : [0.05, 0.1, 0.12, 0.2];
  const all = useMemo(() => range(30).map((s) => runBandit(p.how as Curious, p.eps, p.near ? [0.1, 0.11, 0.12, 0.13] : [0.05, 0.1, 0.12, 0.2], 1000, s + 1)), [p.how, p.eps, p.near]);
  const one = useMemo(() => runBandit(p.how as Curious, p.eps, p.near ? [0.1, 0.11, 0.12, 0.13] : [0.05, 0.1, 0.12, 0.2], p.tries, 1), [p.how, p.eps, p.near, p.tries]);
  const lost = range(p.tries + 1).map((t) => mean(all.map((r) => r.lost[t])));
  const late = mean(all.map((r) => mean(r.right.slice(Math.max(0, p.tries - 100), p.tries))));
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <Odds items={one.shown.map((n, i) => ({ name: `Advert ${"ABCD"[i]}, clicked by ${pct(chance[i])}`, p: n / p.tries, color: i === 3 ? C.goal : C.pos, note: `${n}×` }))} />
          <Trend label="Clicks lost, compared with showing the best advert from the start" max={Math.max(20, lost[p.tries])} series={[{ v: lost, color: C.pos, name: "clicks lost, mean of 30 runs" }]} xName={`${p.tries} visitors`} />
        </div>
      }
      readout={[{ label: "Clicks lost, on average", value: fmt(lost[p.tries], 1), tone: "pos" }, { label: "Shows the best advert at the end", value: pct(late), tone: "goal" }, { label: "Showing at random would lose", value: fmt(p.tries * (Math.max(...chance) - mean(chance)), 1) }]}
      say={p.how === "never" ? "It settles on the first advert that did well. If the best one had bad luck at the start, it never gets a second chance." : p.how === "sometimes" ? `It keeps showing random adverts to ${pct(p.eps)} of the visitors, even when the answer is long clear.` : p.how === "bounds" ? "An advert that was shown rarely might be better than it looks, so it gets a bonus. The bonus melts as you learn more." : "It imagines a plausible click rate for each advert and shows the winner. The more it knows, the less these guesses vary."}
    >
      <Wide><Choice label="How it chooses" value={p.how} options={CURIOUS} onChange={(how) => set({ how })} /></Wide>
      <Slider label="Share shown at random" min={0} max={1} step={0.05} value={p.eps} show={(v) => pct(v)} onChange={(eps) => set({ eps })} />
      <Slider label="Visitors" min={50} max={1000} step={50} value={p.tries} onChange={(tries) => set({ tries })} />
      <Wide><Toggle label="Make the adverts almost equally good" on={p.near} onChange={(near) => set({ near })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------- the worth of a way to act */
const WAYS: [Way, string][] = [["short", "Short, along the pits"], ["long", "Long, around them"], ["random", "At random"], ["best", "The best for these settings"]];
export function Policies() {
  const [p, set] = useParams({ way: "short" as string, slip: 0, gamma: 0.95 });
  const r = judgeWay(p.way as Way, p.gamma, p.slip), S = 78, W = CLIFF[0].length;
  const others = (["short", "long"] as Way[]).map((w) => judgeWay(w, p.gamma, p.slip).start);
  return (
    <Bench p={p}
      stage={
        <svg viewBox={`0 0 ${W * S} ${CLIFF.length * S}`} role="img" aria-label="A map with a start, a goal and three pits. Each square shows its worth and the action that is taken there." className="w-full rounded-lg bg-bench-deep">
          {CLIFF.flatMap((row, i) => [...row].map((c, j) => {
            const s = i * W + j, v = r.V[s], a = r.act[s];
            const fill = c === "#" ? C.bench : c === "G" ? C.goal : c === "P" ? C.neg : v >= 0 ? `color-mix(in srgb, ${C.pos} ${Math.min(90, v * 90)}%, ${C.raise})` : `color-mix(in srgb, ${C.neg} ${Math.min(70, -v * 70)}%, ${C.raise})`;
            return (
              <g key={s} transform={`translate(${j * S} ${i * S})`}>
                <rect x={2} y={2} width={S - 4} height={S - 4} rx={5} fill={fill} />
                {(c === "G" || c === "P") && <text x={S / 2} y={S / 2 + 5} textAnchor="middle" fontWeight={700} fontSize={14} fill={C.bench}>{c === "G" ? "Goal +1" : "Pit −1"}</text>}
                {(c === "." || c === "S") && <>{a !== null && <path d="M0 -13L7 -1H2.5V11H-2.5V-1H-7Z" transform={`translate(${S / 2} ${S / 2 - 8}) rotate(${a * 90})`} fill={C.ink} />}<text x={S / 2} y={a === null ? S / 2 + 6 : S - 11} textAnchor="middle" fontSize={13} fill={C.ink}>{fmt(v)}</text>{c === "S" && <text x={8} y={18} fontSize={11} fill={C.ink}>start</text>}</>}
              </g>
            );
          }))}
        </svg>
      }
      readout={[{ label: "Worth of the start", value: fmt(r.start), tone: "goal" }, { label: "Short way", value: fmt(others[0]), tone: "pos" }, { label: "Long way", value: fmt(others[1]), tone: "neg" }]}
      say={p.way === "random" ? "Without a plan it falls into a pit sooner or later, so every square is worth less than nothing." : p.slip === 0 ? "Nothing goes wrong here, so only the number of steps counts: each costs 0.04, and a later goal is worth less." : others[0] > others[1] ? "The danger is still small enough for the short way to pay." : "Each step along the edge may end in a pit. The detour costs more steps and is worth more."}
    >
      <Wide><Choice label="The way to act (policy)" value={p.way} options={WAYS} onChange={(way) => set({ way })} /></Wide>
      <Slider label="Chance to slip sideways" min={0} max={0.4} step={0.02} value={p.slip} show={(v) => pct(v)} onChange={(slip) => set({ slip })} />
      <Slider label="How much the future counts (γ)" min={0.5} max={0.99} step={0.01} value={p.gamma} onChange={(gamma) => set({ gamma })} />
    </Bench>
  );
}
