"use client";

import { useMemo } from "react";
import { crossEntropy, dataset, kmeansStep, lasso, logisticStep, mean, nearest, normal, pick, polyfit, polyval, range, rng, robustLine, shuffle, sigmoid, std, transpose, type Logistic, type Mat, type Point, type Vec } from "@/domains/ai/lib/ml";
import { fmt } from "@/lib/utils";
import { Bar, Bench, C, Choice, Curve, Dot, Field, Handle, HUES, Note, Plot, Points, Seg, Slider, Surface, Toggle, Transport, Trend, Wide, useFrame, useParams, useSim, useTicker } from "./kit";

const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const BOX: { x: [number, number]; y: [number, number] } = { x: [-1.15, 1.15], y: [-1.15, 1.15] };

/* ------------------------------------------------- your rule or a learned one */
const FRESH = dataset("blobs", 600, 0.12, 99);
export function RuleOrLearned() {
  const [p, set] = useParams({ x1: -0.9, y1: -0.6, x2: 0.9, y2: 0.2, n: 30, wrong: 0, playing: false });
  const seen = useMemo(() => {
    const r = rng(41);
    return dataset("blobs", p.n, 0.12, 12).map((q) => ({ ...q, c: r() * 100 < p.wrong ? 1 - q.c : q.c }));
  }, [p.n, p.wrong]);
  const [m, step, restart] = useSim(`${p.n}|${p.wrong}`, () => ({ w: [0.4, -1], b: 0, t: 0 }) as Logistic & { t: number });
  const learn = () => step((o) => ({ ...logisticStep(o, seen.map((q) => [q.x, q.y]), seen.map((q) => q.c), 1.2), t: o.t + 1 }));
  useTicker(p.playing && m.t < 150, learn, 30);
  const mine = (x: number, y: number) => ((p.x2 - p.x1) * (y - p.y1) - (p.y2 - p.y1) * (x - p.x1) > 0) === (p.x2 > p.x1);
  const score = (f: (q: Point) => boolean) => mean(FRESH.map((q) => +(f(q) === !!q.c)));
  const [me, it] = [score((q) => mine(q.x, q.y)), score((q) => m.w[0] * q.x + m.w[1] * q.y + m.b > 0)];
  return (
    <Bench p={p} steps={m.t}
      stage={
        <Plot {...BOX} axes={false} label="Mangoes placed by softness and colour, with your line and the learned line">
          <Points pts={seen} />
          <Curve f={(x) => -(m.w[0] * x + m.b) / m.w[1]} color={C.goal} width={3} />
          <Seg a={[p.x1 - 9 * (p.x2 - p.x1), p.y1 - 9 * (p.y2 - p.y1)]} b={[p.x1 + 9 * (p.x2 - p.x1), p.y1 + 9 * (p.y2 - p.y1)]} color={C.ink} width={2.5} dash="7 6" />
          <Handle x={p.x1} y={p.y1} color={C.ink} label="Your line, left end" onMove={(q) => set({ x1: q.x, y1: q.y })} />
          <Handle x={p.x2} y={p.y2} color={C.ink} label="Your line, right end" onMove={(q) => set({ x2: q.x, y2: q.y })} />
          <Note x={-1.1} y={1.02}>redder ↑</Note><Note x={1.1} y={-1.08} anchor="end">softer →</Note>
        </Plot>
      }
      readout={[{ label: "Your rule, on 600 new mangoes", value: pct(me) }, { label: "Learned rule, on the same 600", value: pct(it), tone: "goal" }, { label: "Learning steps", value: m.t }]}
      say={m.t === 0 ? "Orange circles are ripe, blue squares are not. Place the dashed white line to separate them. Then let the program find its own line." : it > me + 0.005 ? "The learned line beats yours on mangoes neither of you had seen." : it < me - 0.005 ? "You are ahead. Give it more steps, or more examples." : "A draw."}
    >
      <Wide><Transport play="Let it learn" playing={p.playing && m.t < 150} onPlay={(playing) => set({ playing })} onStep={learn} onReset={() => { restart(); set({ playing: false }); }} disabled={m.t >= 150} /></Wide>
      <Slider label="Examples to learn from" min={4} max={120} step={2} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Examples labelled wrongly" min={0} max={50} step={5} value={p.wrong} onChange={(wrong) => set({ wrong })} show={(v) => `${v}%`} />
    </Bench>
  );
}

/* --------------------------------------------------- labels, or no labels */
function Regions({ centres }: { centres: Vec[] }) {
  const { x, y, sx, sy } = useFrame();
  const n = 46;
  return <g opacity={0.2}>{range(n * n).map((i) => {
    const [a, b] = [x[0] + ((i % n) + 0.5) * (x[1] - x[0]) / n, y[0] + (Math.floor(i / n) + 0.5) * (y[1] - y[0]) / n];
    const [w, h] = [(sx(x[1]) - sx(x[0])) / n, (sy(y[0]) - sy(y[1])) / n];
    return <rect key={i} x={sx(a) - w / 2} y={sy(b) - h / 2} width={w + 0.5} height={h + 0.5} fill={HUES[nearest(centres, [a, b])]} />;
  })}</g>;
}
const Centre = ({ x, y, color }: { x: number; y: number; color: string }) => {
  const f = useFrame();
  return <path transform={`translate(${f.sx(x)} ${f.sy(y)})`} d="M-9 0H9M0 -9V9" stroke={color} strokeWidth={5} strokeLinecap="round" style={{ filter: "drop-shadow(0 0 2px #000)" }} />;
};
export function LabelsOrNot() {
  const [p, set] = useParams({ mode: "unsup" as string, ask: "group" as string, k: 2 });
  const pts = useMemo(() => {
    const r = rng(8);
    return range(120).map((i) => {
      const g = i % 2;
      const q = { x: (g ? 0.5 : -0.5) + normal(r, 0, 0.17), y: normal(r, 0, 0.42) };
      return { ...q, c: p.ask === "group" ? g : +(q.y > 0) };
    });
  }, [p.ask]);
  const m = useMemo(() => {
    let l: Logistic = { w: [0, 0], b: 0 };
    for (let i = 0; i < 400; i++) l = logisticStep(l, pts.map((q) => [q.x, q.y]), pts.map((q) => q.c), 2);
    let cs: Vec[] = [[-0.6, 0.1], [0.6, -0.1], [0, 0.6], [0, -0.6]].slice(0, p.k);
    for (let i = 0; i < 40; i++) cs = kmeansStep(pts.map((q) => [q.x, q.y]), cs);
    return { l, cs };
  }, [pts, p.k]);
  const sup = p.mode === "sup";
  const match = (f: (q: Point) => number) => { const a = mean(pts.map((q) => +(f(q) === q.c))); return sup ? a : Math.max(a, 1 - a); };
  const acc = match((q) => (sup ? +(m.l.w[0] * q.x + m.l.w[1] * q.y + m.l.b > 0) : nearest(m.cs, [q.x, q.y])));
  return (
    <Bench p={p}
      stage={
        <Plot {...BOX} axes={false} label="Customers as points">
          {sup ? <Field f={(x, y) => 2 * sigmoid(m.l.w[0] * x + m.l.w[1] * y + m.l.b) - 1} opacity={0.45} /> : <Regions centres={m.cs} />}
          {sup ? <Points pts={pts} /> : pts.map((q, i) => <Dot key={i} x={q.x} y={q.y} r={4} color={C.soft} />)}
          {!sup && m.cs.map((c, i) => <Centre key={i} x={c[0]} y={c[1]} color={HUES[i]} />)}
          <Note x={-1.1} y={1.02}>spends more ↑</Note><Note x={1.1} y={-1.08} anchor="end">visits later in the day →</Note>
        </Plot>
      }
      readout={p.k === 2 || sup ? [{ label: "Agreement with the question you care about", value: pct(acc), tone: "goal" }] : [{ label: "Groups found", value: p.k, tone: "goal" }]}
      say={sup ? "Every example comes with its answer. The program learns to give that answer for new customers." : p.ask === "group" ? "There are no answers, only customers. It finds the two crowds that are really there: morning people and evening people." : "It still splits morning from evening, because that is how the crowd falls apart. It cannot know you wanted to separate big spenders."}
    >
      <Choice label="What the program is given" value={p.mode} options={[["unsup", "Customers only"], ["sup", "Customers and answers"]]} onChange={(mode) => set({ mode })} />
      <Choice label="What you want to know" value={p.ask} options={[["group", "Morning or evening?"], ["spend", "Big spender?"]]} onChange={(ask) => set({ ask })} />
      {!sup && <Slider label="Groups to look for" min={2} max={4} step={1} value={p.k} onChange={(k) => set({ k })} />}
    </Bench>
  );
}

/* ---------------------------------------------------- reinforcement learning */
const MAP = ["......G", ".##.##.", "....P..", ".#.##..", "S......"];
const [ROWS, COLS] = [MAP.length, MAP[0].length];
const MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const START = 4 * COLS;
interface World { Q: Mat; at: number; r: () => number; trail: number[]; got: number; episodes: number; scores: number[]; last: string }
const newWorld = (): World => ({ Q: range(ROWS * COLS).map(() => [0, 0, 0, 0]), at: START, r: rng(4), trail: [START], got: 0, episodes: 0, scores: [], last: "" });
function live(w: World, eps: number, lr: number, gamma: number): World {
  const best = Math.max(...w.Q[w.at]);
  const ties = w.Q[w.at].map((q) => +(q === best));
  const a = w.r() < eps ? Math.floor(w.r() * 4) : pick(ties, w.r);
  const [i, j] = [Math.floor(w.at / COLS) + MOVES[a][0], (w.at % COLS) + MOVES[a][1]];
  const wall = i < 0 || j < 0 || i >= ROWS || j >= COLS || MAP[i][j] === "#";
  const to = wall ? w.at : i * COLS + j;
  const cell = MAP[Math.floor(to / COLS)][to % COLS];
  const reward = cell === "G" ? 1 : cell === "P" ? -1 : -0.02;
  const over = cell === "G" || cell === "P" || w.trail.length > 150;
  const Q = [...w.Q];
  Q[w.at] = [...Q[w.at]];
  Q[w.at][a] += lr * (reward + (cell === "G" || cell === "P" ? 0 : gamma * Math.max(...Q[to])) - Q[w.at][a]);
  const got = w.got + reward;
  if (!over) return { ...w, Q, at: to, got, trail: [...w.trail, to] };
  return { ...w, Q, at: START, got: 0, trail: [START], episodes: w.episodes + 1, scores: [...w.scores, got].slice(-300), last: cell === "G" ? "Found the goal." : cell === "P" ? "Fell in the pit." : "Gave up." };
}
export function GridWorld() {
  const [p, set] = useParams({ eps: 0.15, lr: 0.4, gamma: 0.95, speed: "slow" as string, playing: false });
  const [w, step, restart] = useSim("world", newWorld);
  const go = (n: number) => step((o) => { for (let k = 0; k < n; k++) o = live(o, p.eps, p.lr, p.gamma); return o; });
  useTicker(p.playing, () => go(p.speed === "slow" ? 1 : 120), p.speed === "slow" ? 12 : 30);
  const S = 78;
  const recent = w.scores.slice(-20);
  return (
    <Bench p={p} steps={w.episodes}
      stage={
        <>
          <svg viewBox={`0 0 ${COLS * S} ${ROWS * S}`} role="img" aria-label="A small maze with a goal and a pit. Each square is coloured by how promising the robot believes it is." className="w-full rounded-lg bg-bench-deep">
            {MAP.flatMap((row, i) => [...row].map((c, j) => {
              const q = w.Q[i * COLS + j];
              const v = Math.max(...q);
              const known = q.some((x) => x !== 0);
              const fill = c === "#" ? C.bench : c === "G" ? C.goal : c === "P" ? C.neg : v >= 0 ? `color-mix(in srgb, ${C.pos} ${Math.min(90, v * 90)}%, ${C.raise})` : `color-mix(in srgb, ${C.neg} ${Math.min(70, -v * 160)}%, ${C.raise})`;
              return (
                <g key={`${i}${j}`} transform={`translate(${j * S} ${i * S})`}>
                  <rect x={2} y={2} width={S - 4} height={S - 4} rx={5} fill={fill} />
                  {c === "G" && <text x={S / 2} y={S / 2 + 5} textAnchor="middle" fontWeight={700} fontSize={15} fill={C.bench}>Goal +1</text>}
                  {c === "P" && <text x={S / 2} y={S / 2 + 5} textAnchor="middle" fontWeight={700} fontSize={15} fill={C.bench}>Pit −1</text>}
                  {(c === "." || c === "S") && known && <><path d="M0 -13L7 -1H2.5V11H-2.5V-1H-7Z" transform={`translate(${S / 2} ${S / 2 - 6}) rotate(${q.indexOf(v) * 90})`} fill={C.ink} /><text x={S / 2} y={S - 11} textAnchor="middle" fontSize={12} fill={C.ink}>{fmt(v)}</text></>}
                </g>
              );
            }))}
            <circle cx={(w.at % COLS + 0.5) * S} cy={(Math.floor(w.at / COLS) + 0.5) * S} r={15} fill={C.ink} stroke={C.bench} strokeWidth={4} />
          </svg>
          {w.scores.length > 1 && <Trend series={[{ v: w.scores, color: C.goal, name: "total reward per attempt" }]} min={-1.5} max={1} h={90} label="Reward over attempts" xName="attempts" />}
        </>
      }
      readout={[{ label: "Attempts", value: w.episodes }, { label: "Average reward, last 20", value: recent.length ? fmt(mean(recent)) : "–", tone: "goal" }]}
      say={w.episodes === 0 ? "The white robot knows nothing. It is told only the reward after each step: −0.02 for moving, +1 at the goal, −1 in the pit." : `${w.last} Good news spreads backwards from the goal, one square per visit. The arrows show what it would do now.`}
    >
      <Wide><Transport play="Let it try" playing={p.playing} onPlay={(playing) => set({ playing })} onStep={() => go(1)} onReset={() => { restart(); set({ playing: false }); }} /></Wide>
      <Choice label="Speed" value={p.speed} options={[["slow", "Watch it"], ["fast", "Fast"]]} onChange={(speed) => set({ speed })} />
      <Slider label="How often it tries something random" min={0} max={1} step={0.05} value={p.eps} onChange={(eps) => set({ eps })} show={pct} />
      <Slider label="How much the future counts (γ)" min={0} max={0.99} value={p.gamma} onChange={(gamma) => set({ gamma })} />
      <Slider label="Learning rate" min={0.05} max={1} step={0.05} value={p.lr} onChange={(lr) => set({ lr })} />
    </Bench>
  );
}

/* ------------------------------------------------------- linear regression */
const houses = (n: number, noise: number) => { const r = rng(21); return range(n).map((i) => { const x = -2.7 + (i * 5.4) / (n - 1) + normal(r, 0, 0.15); return { x, y: 5 + 1.1 * x + normal(r, 0, noise) }; }); };
const mse = (homes: { x: number; y: number }[], w: number, b: number) => mean(homes.map((h) => (w * h.x + b - h.y) ** 2));
export function LinearRegression() {
  const [p, set] = useParams({ w: -0.6, b: 3, lr: 0.05, n: 18, noise: 0.75, show: "squares" as string, playing: false });
  const homes = useMemo(() => houses(p.n, p.noise), [p.n, p.noise]);
  const best = useMemo(() => robustLine(homes.map((h) => h.x), homes.map((h) => h.y), () => 1), [homes]);
  const cost = mse(homes, p.w, p.b);
  const grad = [mean(homes.map((h) => 2 * (p.w * h.x + p.b - h.y) * h.x)), mean(homes.map((h) => 2 * (p.w * h.x + p.b - h.y)))];
  const [path, step, restart] = useSim("path", () => [] as [number, number][]);
  const done = Math.hypot(...grad) < 0.003;
  const wild = cost > 1e5;
  const learn = () => { step((o) => [...o, [p.w, p.b] as [number, number]].slice(-300)); set({ w: p.w - p.lr * grad[0], b: p.b - p.lr * grad[1] }); };
  useTicker(p.playing && !done && !wild, learn, 14);
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-3 sm:grid-cols-[1.45fr_1fr]">
          <Plot x={[-3.3, 3.3]} y={[0, 10]} label="House sizes and prices with a line through them" xLabel="size, compared with average" yLabel="price">
            {homes.map((h, i) => {
              const y = p.w * h.x + p.b;
              return p.show === "squares" ? <Box key={i} x={h.x} y={h.y} to={y} /> : <Seg key={i} a={[h.x, h.y]} b={[h.x, y]} color={y > h.y ? C.pos : C.neg} width={2} />;
            })}
            <Curve f={(x) => p.w * x + p.b} color={C.goal} width={3} />
            {homes.map((h, i) => <Dot key={i} x={h.x} y={h.y} />)}
            <Handle x={0} y={Math.max(0, Math.min(10, p.b))} label="Height of the line" onMove={(q) => { restart(); set({ b: q.y, playing: false }); }} />
            <Handle x={2.6} y={Math.max(0, Math.min(10, p.b + 2.6 * p.w))} label="Tilt of the line" onMove={(q) => { restart(); set({ w: (q.y - p.b) / 2.6, playing: false }); }} />
          </Plot>
          <Plot x={[-2.5, 3.5]} y={[0, 10]} w={380} h={345} xLabel="slope w" yLabel="intercept b" label="The error for every possible line">
            <Field f={(w, b) => 1 - Math.log10(1 + mse(homes, w, b)) * 1.1} bands={8} n={80} />
            <Curve pts={[...path, [p.w, p.b]]} color={C.ink} width={2} />
            <Dot x={best.w} y={best.b} r={4} color={C.goal} />
            <Handle x={Math.max(-2.5, Math.min(3.5, p.w))} y={Math.max(0, Math.min(10, p.b))} label="This line" onMove={(q) => { restart(); set({ w: q.x, b: q.y, playing: false }); }} />
          </Plot>
        </div>
      }
      readout={[{ label: "Average squared error", value: wild ? "exploding" : fmt(cost), tone: "pos" }, { label: "Best possible", value: fmt(mse(homes, best.w, best.b)), tone: "goal" }, { label: "Line", value: `${fmt(p.w)}x + ${fmt(p.b)}` }]}
      say={wild ? "Each step overshot by more than the last. The learning rate is too large. Move the line back and try a smaller one." : done ? "The slope of the error is zero in both directions. No nudge to the line makes it better." : "Left: one line through the houses. Right: a map of every possible line, orange where the error is low. One point on the right is one whole line on the left."}
    >
      <Wide><Transport play="Descend" playing={p.playing && !done && !wild} onPlay={(playing) => set({ playing })} onStep={learn} onReset={() => { restart(); set({ w: -0.6, b: 3, playing: false }); }} disabled={wild} /></Wide>
      <Slider label="Slope w" min={-2.5} max={3.5} value={p.w} onChange={(w) => { restart(); set({ w, playing: false }); }} />
      <Slider label="Intercept b" min={0} max={10} value={p.b} onChange={(b) => { restart(); set({ b, playing: false }); }} />
      <Slider label="Learning rate" min={0.005} max={0.4} step={0.005} value={p.lr} onChange={(lr) => set({ lr })} show={(v) => v.toFixed(3)} />
      <Slider label="Houses" min={3} max={60} step={1} value={p.n} onChange={(n) => { restart(); set({ n, playing: false }); }} />
      <Slider label="Luck in the prices (noise)" min={0} max={2} step={0.05} value={p.noise} onChange={(noise) => { restart(); set({ noise, playing: false }); }} />
      <Choice label="Draw each error as" value={p.show} options={[["lines", "A line"], ["squares", "A square"]]} onChange={(show) => set({ show })} />
    </Bench>
  );
}
function Box({ x, y, to }: { x: number; y: number; to: number }) {
  const { sx, sy } = useFrame();
  const s = Math.abs(sy(y) - sy(to));
  return <rect x={to > y ? sx(x) - s : sx(x)} y={Math.min(sy(y), sy(to))} width={s} height={s} fill={to > y ? C.pos : C.neg} fillOpacity={0.16} stroke={to > y ? C.pos : C.neg} strokeOpacity={0.6} />;
}

/* ---------------------------------------------------------- loss functions */
const steady = (noise: number) => { const r = rng(6); return range(13).map((i) => { const x = 0.5 + i * 0.68; return { x, y: 1.4 + 0.55 * x + normal(r, 0, noise) }; }); };
export function LossFunctions() {
  const [p, set] = useParams({ ox: 8.6, oy: 1, delta: 1, noise: 0.35, on: "all" as string });
  const calm = useMemo(() => steady(p.noise), [p.noise]);
  const pts = [...calm, { x: p.ox, y: p.oy }];
  const [xs, ys] = [pts.map((q) => q.x), pts.map((q) => q.y)];
  const kinds = [
    { id: "mse", name: "Squared", color: C.pos, f: (e: number) => e * e, ...robustLine(xs, ys, () => 1) },
    { id: "mae", name: "Absolute", color: C.neg, f: Math.abs, ...robustLine(xs, ys, (e) => 1 / Math.max(1e-5, Math.abs(e))) },
    { id: "huber", name: "Huber", color: C.goal, f: (e: number) => (Math.abs(e) < p.delta ? (e * e) / 2 : p.delta * (Math.abs(e) - p.delta / 2)), ...robustLine(xs, ys, (e) => Math.min(1, p.delta / Math.max(1e-9, Math.abs(e)))) },
  ];
  const seen = kinds.filter((k) => p.on === "all" || p.on === k.id);
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-3 sm:grid-cols-[1.45fr_1fr]">
          <Plot x={[0, 10]} y={[0, 10]} label="Points and the best line under each loss">
            {seen.map((k) => <Curve key={k.id} f={(x) => k.w * x + k.b} color={k.color} width={3} />)}
            {calm.map((q, i) => <Dot key={i} x={q.x} y={q.y} />)}
            <Handle x={p.ox} y={p.oy} color={C.ink} label="The odd point out" onMove={(q) => set({ ox: q.x, oy: q.y })} />
          </Plot>
          <Plot x={[-4, 4]} y={[0, 6]} w={380} h={345} xLabel="size of the error" yLabel="cost" label="The cost each loss charges for an error">
            {seen.map((k) => <Curve key={k.id} f={k.f} color={k.color} width={3} />)}
          </Plot>
        </div>
      }
      readout={kinds.map((k) => ({ label: `${k.name}: slope`, value: fmt(k.w), tone: (["pos", "neg", "goal"] as const)[kinds.indexOf(k)] }))}
      say="Drag the white point. The other thirteen follow a slope of about 0.55. A loss that charges heavily for big errors bends the whole line to please one point."
    >
      <Choice label="Show" value={p.on} options={[["all", "All three"], ["mse", "Squared"], ["mae", "Absolute"], ["huber", "Huber"]]} onChange={(on) => set({ on })} />
      <Slider label="Huber: errors above this count as outliers" min={0.1} max={4} step={0.1} value={p.delta} onChange={(delta) => set({ delta })} />
      <Slider label="Noise in the other points" min={0} max={1.5} step={0.05} value={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}

/* -------------------------------------------------------- gradient descent */
export function GradientDescent() {
  const [p, set] = useParams({ lr: 0.3, stretch: 4, x: -2.5, y: 1.8, turn: 30, playing: false });
  const f = (x: number, y: number) => 0.5 * (x * x + p.stretch * y * y) * 0.5;
  const [path, step, restart] = useSim(`${p.lr}|${p.stretch}|${p.x}|${p.y}`, () => [[p.x, p.y]] as [number, number][]);
  const [x, y] = path[path.length - 1];
  const wild = Math.hypot(x, y) > 1e3;
  const done = Math.hypot(x, y) < 0.01 || path.length > 400;
  const move = () => step((o) => { const [a, b] = o[o.length - 1]; return [...o, [a - p.lr * 0.5 * a, b - p.lr * 0.5 * p.stretch * b]]; });
  useTicker(p.playing && !wild && !done, move, 8);
  const limit = 4 / p.stretch;
  return (
    <Bench p={p} steps={path.length - 1}
      stage={
        <div className="grid gap-3 sm:grid-cols-2">
          <Plot x={[-3, 3]} y={[-2.4, 2.4]} w={420} h={330} xLabel="w₁" yLabel="w₂" label="The landscape from above with the path walked so far">
            <Field f={(a, b) => 1 - Math.sqrt(f(a, b)) / 1.5} bands={8} n={90} />
            <Curve pts={path.slice(-120)} color={C.ink} width={2} />
            {path.slice(-60).map(([a, b], i) => <Dot key={i} x={a} y={b} r={3.5} />)}
            <Dot x={0} y={0} r={4} color={C.goal} />
            <Handle x={p.x} y={p.y} label="Starting place" onMove={(q) => set({ x: +q.x.toFixed(2), y: +q.y.toFixed(2), playing: false })} />
          </Plot>
          <Surface f={f} lim={3} top={0.25 * (9 + p.stretch * 9)} turn={p.turn} paths={[{ pts: path.slice(-120), color: C.goal }]} h={330} label="The same landscape in three dimensions" />
        </div>
      }
      readout={[{ label: "Steps", value: path.length - 1 }, { label: "Loss", value: wild ? "∞" : fmt(f(x, y), 3), tone: "pos" }, { label: "Largest safe learning rate here", value: fmt(limit), tone: "goal" }]}
      say={wild ? "It exploded. Every step jumped across the valley and landed higher up than before." : p.lr > limit ? "Above the safe limit. Each step across the narrow direction overshoots by more than it gains." : done ? `Arrived after ${path.length - 1} steps.` : p.lr > limit * 0.55 ? "It zigzags: each step across the narrow side goes past the middle, but lands a little lower." : "Each step is the slope times the learning rate, so steps shrink by themselves as the ground flattens."}
    >
      <Wide><Transport play="Descend" playing={p.playing && !wild && !done} onPlay={(playing) => set({ playing })} onStep={move} onReset={() => { restart(); set({ playing: false }); }} disabled={wild || done} /></Wide>
      <Slider label="Learning rate" min={0.02} max={2} step={0.02} value={p.lr} onChange={(lr) => set({ lr })} />
      <Slider label="How narrow the valley is" min={1} max={15} step={0.5} value={p.stretch} onChange={(stretch) => set({ stretch })} />
      <Slider label="Turn the landscape" min={0} max={90} step={1} value={p.turn} onChange={(turn) => set({ turn })} show={(v) => `${v}°`} />
    </Bench>
  );
}

/* ----------------------------------------------------- logistic regression */
const students = (clear: number) => { const r = rng(17); return range(26).map((i) => { const x = 0.4 + i * 0.36; return { x, y: +(r() < sigmoid(clear * (x - 5))) }; }); };
export function LogisticRegression() {
  const [p, set] = useParams({ w: 0.2, b: -0.2, cut: 0.5, clear: 1.3, playing: false });
  const exam = useMemo(() => students(p.clear), [p.clear]);
  const f = (x: number) => sigmoid(p.w * (x - 5) + p.b);
  const cost = mean(exam.map((e) => crossEntropy(f(e.x), e.y)));
  const next = logisticStep({ w: [p.w], b: p.b }, exam.map((e) => [e.x - 5]), exam.map((e) => e.y), 0.6);
  const still = Math.abs(next.w[0] - p.w) + Math.abs(next.b - p.b) < 2e-4;
  const learn = () => set({ w: next.w[0], b: next.b });
  useTicker(p.playing && !still, learn, 20);
  const right = mean(exam.map((e) => +(f(e.x) >= p.cut === !!e.y)));
  const edge = 5 + (Math.log(p.cut / (1 - p.cut)) - p.b) / p.w;
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 10]} y={[-0.08, 1.08]} label="Hours studied against the chance of passing" xLabel="hours studied" yLabel="chance of passing">
          {exam.map((e, i) => <Seg key={i} a={[e.x, e.y]} b={[e.x, f(e.x)]} color={e.y ? C.pos : C.neg} opacity={0.6} width={2} />)}
          <Curve f={f} color={C.goal} width={3.5} />
          <Seg a={[0, p.cut]} b={[10, p.cut]} dash="4 5" />
          {p.w !== 0 && edge > 0 && edge < 10 && <><Seg a={[edge, -0.1]} b={[edge, 1.1]} color={C.ink} dash="4 5" /><Note x={edge} y={0.03} dx={6} dy={-10}>{`predict ${p.w > 0 ? "pass" : "fail"} from here`}</Note></>}
          {exam.map((e, i) => <Dot key={i} x={e.x} y={e.y} color={e.y ? C.pos : C.neg} />)}
        </Plot>
      }
      readout={[{ label: "Average surprise (cross-entropy)", value: fmt(cost, 3), tone: "pos" }, { label: "Correct", value: pct(right), tone: "goal" }]}
      say={still ? "Learning has settled. Some students are still on the wrong side: with one number per student, no S-curve can get everyone right." : "Orange passed, blue failed. The curve turns hours into a chance. The long bars are students it is confidently wrong about, and those cost the most."}
    >
      <Wide><Transport play="Learn" playing={p.playing && !still} onPlay={(playing) => set({ playing })} onStep={learn} onReset={() => set({ w: 0.2, b: -0.2, playing: false })} disabled={still} /></Wide>
      <Slider label="Steepness w" min={-3} max={6} step={0.05} value={p.w} onChange={(w) => set({ w, playing: false })} />
      <Slider label="Shift b" min={-6} max={6} step={0.05} value={p.b} onChange={(b) => set({ b, playing: false })} />
      <Slider label="Say “pass” above" min={0.05} max={0.95} step={0.05} value={p.cut} onChange={(cut) => set({ cut })} show={pct} />
      <Slider label="How much the hours really decide" min={0} max={5} step={0.1} value={p.clear} onChange={(clear) => set({ clear, playing: false })} />
    </Bench>
  );
}

/* ------------------------------------------------ training, validation, test */
export function WinnersCurse() {
  const [p, set] = useParams({ tried: 100, size: 50, skill: "same" as string });
  const all = useMemo(() => {
    const r = rng(33);
    const score = (skill: number, n: number) => mean(range(n).map(() => +(r() < skill)));
    return range(p.tried).map(() => { const s = p.skill === "same" ? 0.6 : 0.5 + 0.25 * r(); return { s, v: score(s, p.size), t: score(s, p.size) }; });
  }, [p.tried, p.size, p.skill]);
  const win = all.reduce((a, b) => (b.v > a.v ? b : a));
  return (
    <Bench p={p}
      stage={
        <Plot x={[0.2, 1]} y={[0.2, 1]} label="Each model's score on the validation set and on the test set" xLabel="score on the validation set (used to choose)" yLabel="score on the test set">
          <Seg a={[0, 0]} b={[1, 1]} dash="5 5" />
          <Note x={0.3} y={0.3} dx={8} dy={16} color={C.soft} size={12}>equally good on both</Note>
          {all.map((m, i) => <Dot key={i} x={m.v} y={m.t} r={4} color={C.neg} opacity={0.55} />)}
          <Seg a={[win.v, win.v]} b={[win.v, win.t]} color={C.pos} width={3} />
          <Dot x={win.v} y={win.t} r={8} color={C.goal} />
        </Plot>
      }
      readout={[{ label: "Winner on validation", value: pct(win.v), tone: "goal" }, { label: "Same model on the test set", value: pct(win.t), tone: "pos" }, { label: "Its true skill", value: pct(win.s) }]}
      say={win.v - win.s > 0.04 ? `Picking the best of ${p.tried} also picks the luckiest. The orange gap is luck that does not repeat.` : "Little luck to be picked up here: the validation score can be believed."}
    >
      <Slider label="Models tried" min={1} max={500} step={1} value={p.tried} onChange={(tried) => set({ tried })} />
      <Slider label="Examples in each set" min={10} max={1000} step={10} value={p.size} onChange={(size) => set({ size })} />
      <Wide><Choice label="The models are" value={p.skill} options={[["same", "All equally good (60%)"], ["mixed", "Really different"]]} onChange={(skill) => set({ skill })} /></Wide>
    </Bench>
  );
}

/* -------------------------------------------- fitting too much, or too little */
const truth = (x: number) => Math.sin(4.2 * x) + 0.5 * x;
const sample = (n: number, noise: number, seed: number) => { const r = rng(seed); const x = range(n).map((i) => -0.95 + (1.9 * (i + r() * 0.8)) / n); return { x, y: x.map((v) => truth(v) + normal(r, 0, noise)) }; };
const rmse = (w: Vec, d: { x: Vec; y: Vec }) => Math.sqrt(mean(d.x.map((x, i) => (polyval(w, x) - d.y[i]) ** 2)));
const TOP = 12;
export function Overfitting() {
  const [p, set] = useParams({ degree: 3, n: 14, noise: 0.3, hidden: true });
  const { train, test, fits } = useMemo(() => {
    const train = sample(p.n, p.noise, 5);
    const test = sample(60, p.noise, 77);
    const fits = range(TOP).map((d) => { const w = polyfit(train.x, train.y, d + 1); return { w, a: rmse(w, train), b: rmse(w, test) }; });
    return { train, test, fits };
  }, [p.n, p.noise]);
  const now = fits[p.degree - 1];
  const best = fits.reduce((b, f, i) => (f.b < fits[b].b ? i : b), 0) + 1;
  return (
    <Bench p={p}
      stage={
        <>
          <Plot x={[-1, 1]} y={[-2.2, 2.2]} h={310} label="Points with a curve fitted through them">
            {!p.hidden && test.x.map((x, i) => <Dot key={i} x={x} y={test.y[i]} r={3.5} color={C.neg} opacity={0.7} />)}
            <Curve f={(x) => polyval(now.w, x)} color={C.goal} width={3} n={260} />
            {train.x.map((x, i) => <Dot key={i} x={x} y={train.y[i]} r={6} color={C.pos} />)}
          </Plot>
          <Plot x={[0.5, TOP + 0.5]} y={[0, 1.2]} h={170} xLabel="how flexible the curve is (degree)" yLabel="error" label="Error on seen and unseen points for each degree">
            <Curve pts={fits.map((f, i) => [i + 1, f.a])} color={C.pos} />
            <Curve pts={fits.map((f, i) => [i + 1, f.b])} color={C.neg} />
            <Seg a={[p.degree, 0]} b={[p.degree, 1.2]} color={C.goal} width={2} />
          </Plot>
        </>
      }
      readout={[{ label: "Error on points it saw", value: fmt(now.a), tone: "pos" }, { label: "Error on new points", value: fmt(now.b), tone: "neg" }, { label: "Best degree for new points", value: best, tone: "goal" }]}
      say={p.degree < best && now.b > fits[best - 1].b * 1.2 ? "Underfitting: the curve is too stiff to follow the pattern, so both errors are high." : now.b > fits[best - 1].b * 1.2 ? "Overfitting: it threads every orange point, noise included, and swings wildly in between." : "A good fit: it follows the pattern and ignores the wobble."}
    >
      <Slider label="Degree of the curve" min={1} max={TOP} step={1} value={p.degree} onChange={(degree) => set({ degree })} />
      <Slider label="Training points" min={8} max={80} step={1} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Noise" min={0} max={0.8} step={0.05} value={p.noise} onChange={(noise) => set({ noise })} />
      <Toggle label="Show the new points" on={!p.hidden} onChange={(v) => set({ hidden: !v })} />
    </Bench>
  );
}

export function BiasVariance() {
  const [p, set] = useParams({ degree: 1, n: 14, noise: 0.35 });
  const { xs, runs, avg, parts } = useMemo(() => {
    const xs = range(61).map((i) => -0.95 + (i * 1.9) / 60);
    const sets = range(40).map((s) => sample(p.n, p.noise, 100 + s));
    const parts = range(9).map((d) => {
      const ys = sets.map((s) => { const w = polyfit(s.x, s.y, d + 1); return xs.map((x) => polyval(w, x)); });
      const at = transpose(ys);
      return { ys, bias: mean(at.map((v, i) => (mean(v) - truth(xs[i])) ** 2)), variance: mean(at.map((v) => std(v) ** 2)) };
    });
    const { ys } = parts[p.degree - 1];
    return { xs, runs: ys, avg: transpose(ys).map(mean), parts };
  }, [p.degree, p.n, p.noise]);
  const now = parts[p.degree - 1];
  const top = 0.8;
  return (
    <Bench p={p}
      stage={
        <>
          <Plot x={[-1, 1]} y={[-2.2, 2.2]} h={300} label="Forty curves, each fitted to its own small sample">
            {runs.map((ys, i) => <Curve key={i} pts={ys.map((y, j) => [xs[j], y])} color={C.neg} width={1} opacity={0.4} />)}
            <Curve f={truth} color={C.ink} width={3} dash="7 6" />
            <Curve pts={avg.map((y, j) => [xs[j], y])} color={C.pos} width={3.5} />
          </Plot>
          <Plot x={[0.4, 9.6]} y={[0, top]} h={170} xLabel="degree" yLabel="error on new points" label="Bias and variance for each degree">
            {parts.map((q, i) => <g key={i} opacity={i + 1 === p.degree ? 1 : 0.5}><Bar x={i + 1} width={0.7} y={p.noise ** 2} color={C.soft} /><Bar x={i + 1} width={0.7} from={p.noise ** 2} y={p.noise ** 2 + q.bias} color={C.pos} /><Bar x={i + 1} width={0.7} from={p.noise ** 2 + q.bias} y={p.noise ** 2 + q.bias + q.variance} color={C.neg} /></g>)}
          </Plot>
        </>
      }
      readout={[{ label: "Bias²", value: fmt(now.bias, 3), tone: "pos" }, { label: "Variance", value: fmt(now.variance, 3), tone: "neg" }, { label: "Noise nobody can remove", value: fmt(p.noise ** 2, 3) }, { label: "Total", value: fmt(now.bias + now.variance + p.noise ** 2, 3), tone: "goal" }]}
      say={now.bias > 2 * now.variance ? "All forty curves agree with each other, and all miss the dashed truth in the same way. That is bias." : now.variance > 2 * now.bias ? "On average they are right, but each single one depends on the luck of its sample. That is variance." : "A fair compromise between the two."}
    >
      <Slider label="Degree" min={1} max={9} step={1} value={p.degree} onChange={(degree) => set({ degree })} />
      <Slider label="Points in each sample" min={11} max={100} step={1} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Noise" min={0} max={0.7} step={0.05} value={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}

export function Regularization() {
  const [p, set] = useParams({ kind: "ridge" as string, log: -9, n: 14, noise: 0.3 });
  const D = 12;
  const low = p.kind === "ridge" ? -9 : -5;
  const { train, all } = useMemo(() => {
    const train = sample(p.n, p.noise, 5);
    const test = sample(60, p.noise, 77);
    const X = train.x.map((x) => range(D).map((k) => x ** (k + 1)));
    const mid = transpose(X).map(mean);
    const y0 = mean(train.y);
    const all = range((1 - low) * 2 + 1).map((i) => {
      const lam = 10 ** (low + i * 0.5);
      const w = p.kind === "ridge" ? polyfit(train.x, train.y, D, lam * train.x.length) : (() => { const v = lasso(X.map((r) => r.map((q, j) => q - mid[j])), train.y.map((q) => q - y0), lam); return [y0 - v.reduce((s, q, j) => s + q * mid[j], 0), ...v]; })();
      return { w, a: rmse(w, train), b: rmse(w, test) };
    });
    return { train, all };
  }, [p.kind, low, p.n, p.noise]);
  const at = Math.max(low, p.log);
  const i = Math.round((at - low) * 2);
  const now = all[i];
  const big = Math.max(3, ...now.w.slice(1).map(Math.abs));
  const zeros = now.w.slice(1).filter((v) => Math.abs(v) < 1e-6).length;
  return (
    <Bench p={p}
      stage={
        <>
          <Plot x={[-1, 1]} y={[-2.2, 2.2]} h={280} label="A flexible curve held back by a penalty">
            <Curve f={truth} color={C.soft} dash="6 6" width={2} />
            <Curve f={(x) => polyval(now.w, x)} color={C.goal} width={3} n={260} />
            {train.x.map((x, k) => <Dot key={k} x={x} y={train.y[k]} r={6} color={C.pos} />)}
          </Plot>
          <div className="grid gap-3 sm:grid-cols-2">
            <Plot x={[0.4, D + 0.6]} y={[-big * 1.1, big * 1.1]} w={300} h={180} label="Size of each weight" yLabel="weights">
              {now.w.slice(1).map((v, k) => <Bar key={k} x={k + 1} width={0.8} y={v} color={v > 0 ? C.pos : C.neg} />)}
            </Plot>
            <Plot x={[low, 1]} y={[0, 1.2]} w={300} h={180} xLabel="penalty strength (powers of ten)" yLabel="error" label="Error as the penalty grows">
              <Curve pts={all.map((q, k) => [low + k / 2, q.a])} color={C.pos} /><Curve pts={all.map((q, k) => [low + k / 2, q.b])} color={C.neg} />
              <Seg a={[at, 0]} b={[at, 1.2]} color={C.goal} width={2} />
            </Plot>
          </div>
        </>
      }
      readout={[{ label: "Error on points it saw", value: fmt(now.a), tone: "pos" }, { label: "Error on new points", value: fmt(now.b), tone: "neg" }, { label: "Largest weight", value: fmt(Math.max(...now.w.slice(1).map(Math.abs)), 1) }, { label: "Weights at exactly zero", value: `${zeros} of ${D}`, tone: "goal" }]}
      say={at <= -7 ? "Almost no penalty. Huge weights cancel each other out to squeeze through every point." : at >= 0.5 ? "The penalty wins and the data is ignored: the curve is nearly flat." : p.kind === "lasso" ? "Lasso sets most weights to exactly zero and keeps the few that earn their place." : "Ridge makes every weight smaller, but none of them exactly zero."}
    >
      <Slider label="Penalty strength λ" min={low} max={1} step={0.5} value={at} onChange={(log) => set({ log })} show={(v) => (10 ** v).toPrecision(1)} />
      <Choice label="Penalty on" value={p.kind} options={[["ridge", "Squares (ridge, L2)"], ["lasso", "Sizes (lasso, L1)"]]} onChange={(kind) => set({ kind })} />
      <Slider label="Training points" min={13} max={60} step={1} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Noise" min={0} max={0.8} step={0.05} value={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}

/* ----------------------------------------------------------------- k-means */
const crowds = (spread: number) => { const r = rng(14); return shuffle(range(150).map((i) => { const c = [[-0.6, 0.5], [0.55, 0.6], [0.1, -0.05], [-0.55, -0.6], [0.7, -0.55]][i % 5]; return [c[0] + normal(r, 0, spread), c[1] + normal(r, 0, spread)]; }), r); };
export function KMeans() {
  const [p, set] = useParams({ k: 5, seed: 1, spread: 0.13, playing: false });
  const crowd = useMemo(() => crowds(p.spread), [p.spread]);
  const [s, step, restart] = useSim(`${p.k}|${p.seed}|${p.spread}`, () => ({ cs: shuffle(crowd, rng(p.seed * 31 + 1)).slice(0, p.k), half: false, t: 0, still: false, home: crowd.map(() => -1) }));
  const move = () => step((o) => {
    if (!o.half) return { ...o, home: crowd.map((q) => nearest(o.cs, q)), half: true };
    const cs = kmeansStep(crowd, o.cs);
    return { ...o, cs, half: false, t: o.t + 1, still: cs.every((c, i) => Math.hypot(c[0] - o.cs[i][0], c[1] - o.cs[i][1]) < 1e-9) };
  });
  useTicker(p.playing && !s.still, move, 2.5);
  const far = mean(crowd.map((q) => { const c = s.cs[nearest(s.cs, q)]; return (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2; }));
  return (
    <Bench p={p} steps={s.t}
      stage={
        <Plot {...BOX} axes={false} label="Points being sorted into groups">
          <Regions centres={s.cs} />
          {crowd.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={4} color={s.home[i] < 0 ? C.soft : HUES[s.home[i]]} />)}
          {s.cs.map((c, i) => <Centre key={i} x={c[0]} y={c[1]} color={HUES[i]} />)}
        </Plot>
      }
      readout={[{ label: "Rounds", value: s.t }, { label: "Average squared distance to centre", value: fmt(far, 4), tone: "goal" }]}
      say={s.still ? (far > 0.05 && p.k === 5 && p.spread < 0.2 ? "It settled, but badly: two crosses share one crowd while another serves two. Try a different start." : "Nothing moves any more. It has settled.") : s.half ? "Every point has joined its nearest cross. Next, each cross moves to the middle of its points." : "Crosses are the group centres. Next, every point joins the nearest one."}
    >
      <Wide><Transport play="Run" playing={p.playing && !s.still} onPlay={(playing) => set({ playing })} onStep={move} onReset={() => { restart(); set({ playing: false }); }} disabled={s.still} /></Wide>
      <Slider label="Number of groups k" min={1} max={6} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Slider label="How wide each crowd is" min={0.03} max={0.35} value={p.spread} onChange={(spread) => set({ spread })} />
      <Slider label="Starting positions" min={1} max={12} step={1} value={p.seed} onChange={(seed) => set({ seed })} show={(v) => `no. ${v}`} />
    </Bench>
  );
}
