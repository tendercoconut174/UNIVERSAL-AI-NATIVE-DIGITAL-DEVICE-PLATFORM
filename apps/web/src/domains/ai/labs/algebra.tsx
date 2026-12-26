"use client";

import { dot, matmul, matvec, norm, range } from "@/domains/ai/lib/ml";
import { fmt } from "@/lib/utils";
import { Bench, C, Cells, Choice, Curve, Dot, Handle, Note, Plot, Seg, Slider, Toggle, Wide, useParams, useSim, useTicker, Transport, Field } from "./kit";

export function Vectors() {
  const [p, set] = useParams({ ax: 3, ay: 1, bx: 1, by: 3, show: "dot" });
  const [a, b] = [[p.ax, p.ay], [p.bx, p.by]];
  const d = dot(a, b);
  const k = d / (norm(a) ** 2 || 1);
  const shadow: [number, number] = [k * p.ax, k * p.ay];
  const angle = (Math.acos(Math.max(-1, Math.min(1, d / (norm(a) * norm(b) || 1)))) * 180) / Math.PI;
  return (
    <Bench p={p}
      stage={
        <Plot x={[-5, 5]} y={[-4, 5]} label="Two arrows on a grid">
          {p.show === "sum" && <><Seg a={[p.ax, p.ay]} b={[p.ax + p.bx, p.ay + p.by]} color={C.neg} dash="5 5" /><Seg a={[p.bx, p.by]} b={[p.ax + p.bx, p.ay + p.by]} color={C.pos} dash="5 5" /><Seg a={[0, 0]} b={[p.ax + p.bx, p.ay + p.by]} color={C.goal} width={3.5} arrow /><Note x={p.ax + p.bx} y={p.ay + p.by} dx={8} color={C.goal}>a + b</Note></>}
          {p.show === "dot" && <><Seg a={[p.bx, p.by]} b={shadow} dash="4 5" /><Seg a={[0, 0]} b={shadow} color={C.goal} width={8} opacity={0.75} /></>}
          <Seg a={[0, 0]} b={[p.ax, p.ay]} color={C.pos} width={3.5} arrow />
          <Seg a={[0, 0]} b={[p.bx, p.by]} color={C.neg} width={3.5} arrow />
          <Handle x={p.ax} y={p.ay} color={C.pos} label="Tip of a" onMove={(q) => set({ ax: +q.x.toFixed(1), ay: +q.y.toFixed(1) })} />
          <Handle x={p.bx} y={p.by} color={C.neg} label="Tip of b" onMove={(q) => set({ bx: +q.x.toFixed(1), by: +q.y.toFixed(1) })} />
          <Note x={p.ax} y={p.ay} dx={14} dy={18} color={C.pos}>a</Note>
          <Note x={p.bx} y={p.by} dx={14} dy={-10} color={C.neg}>b</Note>
        </Plot>
      }
      readout={[
        { label: "a", value: `[${fmt(p.ax, 1)}, ${fmt(p.ay, 1)}]`, tone: "pos" },
        { label: "b", value: `[${fmt(p.bx, 1)}, ${fmt(p.by, 1)}]`, tone: "neg" },
        ...(p.show === "sum" ? [{ label: "a + b", value: `[${fmt(p.ax + p.bx, 1)}, ${fmt(p.ay + p.by, 1)}]`, tone: "goal" as const }] : [{ label: "a · b", value: fmt(d), tone: "goal" as const }, { label: "Angle", value: `${fmt(angle, 0)}°` }]),
      ]}
      say={p.show === "sum" ? "Walk along a, then along b. Where you end up is a + b." : Math.abs(d) < 0.25 ? "At right angles: neither arrow says anything about the other, so the dot product is about zero." : d > 0 ? "The arrows broadly agree. The lime bar is the shadow of b on a: the dot product is its length times the length of a." : "They point against each other. The shadow falls behind a, and the dot product is negative."}
    >
      <Choice label="Show" value={p.show} options={[["dot", "Dot product"], ["sum", "Adding"]]} onChange={(show) => set({ show })} />
    </Bench>
  );
}

const PRESETS = { rotate: [0.71, -0.71, 0.71, 0.71], stretch: [2, 0, 0, 0.5], shear: [1, 1, 0, 1], flip: [-1, 0, 0, 1], squash: [1, 0.5, 0.5, 0.25] } as const;
export function Matrices() {
  const [p, set] = useParams({ a: 1, b: 0.5, c: 0, d: 1, twice: false });
  const M = [[p.a, p.b], [p.c, p.d]];
  const T = p.twice ? matmul(M, M) : M;
  const go = (x: number, y: number) => matvec(T, [x, y]) as [number, number];
  const det = T[0][0] * T[1][1] - T[0][1] * T[1][0];
  const lines = range(9).map((i) => i - 4);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-5, 5]} y={[-3.6, 3.6]} label="A grid bent by a matrix">
          {lines.map((i) => <g key={i}><Curve pts={[go(i, -4), go(i, 4)]} color={C.neg} width={1} opacity={0.5} /><Curve pts={[go(-4, i), go(4, i)]} color={C.pos} width={1} opacity={0.5} /></g>)}
          <Curve pts={[go(0, 0), go(1, 0), go(1, 1), go(0, 1), go(0, 0)]} color={C.goal} width={2} />
          <Seg a={[0, 0]} b={go(1, 0)} color={C.pos} width={4} arrow />
          <Seg a={[0, 0]} b={go(0, 1)} color={C.neg} width={4} arrow />
          <Handle x={M[0][0]} y={M[1][0]} color={C.pos} label="Where the first axis lands" onMove={(q) => set({ a: +q.x.toFixed(2), c: +q.y.toFixed(2) })} />
          <Handle x={M[0][1]} y={M[1][1]} color={C.neg} label="Where the second axis lands" onMove={(q) => set({ b: +q.x.toFixed(2), d: +q.y.toFixed(2) })} />
        </Plot>
      }
      say={Math.abs(det) < 0.06 ? "The whole plane has collapsed onto a line. Different points now land on the same spot, so nothing can undo this matrix." : det < 0 ? "The area is negative: the plane has been flipped over, like a page seen from behind." : "The orange arrow is where [1, 0] lands: the first column. The blue arrow is where [0, 1] lands: the second column."}
    >
      <div className="max-w-56"><Cells label="The matrix" m={M} max={2} digits={2} size={56} /></div>
      <div>
        <div className="text-sm text-bench-soft">One square now has area</div>
        <div className="text-xl font-semibold tabular-nums text-goal">{fmt(det)}</div>
        <Toggle label="Apply it twice (M × M)" on={p.twice} onChange={(twice) => set({ twice })} />
      </div>
      <Wide>
        <Choice label="Start from" value={(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).find((k) => PRESETS[k].every((v, i) => v === [p.a, p.b, p.c, p.d][i])) ?? ("" as string)} options={[["rotate", "Rotate"], ["stretch", "Stretch"], ["shear", "Shear"], ["flip", "Flip"], ["squash", "Squash flat"]]} onChange={(k) => { const [a, b, c, d] = PRESETS[k as keyof typeof PRESETS]; set({ a, b, c, d }); }} />
      </Wide>
    </Bench>
  );
}

const FNS = {
  square: { f: (x: number) => x * x / 2, name: "½x²" },
  wave: { f: (x: number) => 2 * Math.sin(x) + 1, name: "2 sin x + 1" },
  cubic: { f: (x: number) => (x ** 3 - 4 * x) / 4 + 1, name: "(x³ − 4x)/4 + 1" },
  corner: { f: (x: number) => Math.max(0, x), name: "max(0, x)" },
};
export function Derivatives() {
  const [p, set] = useParams({ fn: "square" as string, x: 1.5, h: 1.5 });
  const { f } = FNS[p.fn as keyof typeof FNS];
  const y = f(p.x);
  const slope = (f(p.x + p.h) - y) / p.h;
  const exact = (f(p.x + 1e-4) - f(p.x - 1e-4)) / 2e-4;
  return (
    <Bench p={p}
      stage={
        <Plot x={[-3.5, 3.5]} y={[-2, 5]} label="A curve with a straight line through two of its points">
          <Curve f={(x) => y + slope * (x - p.x)} color={C.goal} width={2} />
          <Curve f={f} color={C.ink} width={3} />
          <Seg a={[p.x, y]} b={[p.x + p.h, y]} color={C.neg} width={2} dash="4 4" />
          <Seg a={[p.x + p.h, y]} b={[p.x + p.h, f(p.x + p.h)]} color={C.pos} width={3} />
          <Dot x={p.x + p.h} y={f(p.x + p.h)} color={C.pos} />
          <Handle x={p.x} y={y} label="Point on the curve" onMove={(q) => set({ x: +q.x.toFixed(2) })} />
        </Plot>
      }
      readout={[{ label: "Step sideways", value: fmt(p.h, 3), tone: "neg" }, { label: "Change in height", value: fmt(f(p.x + p.h) - y, 3), tone: "pos" }, { label: "Ratio", value: fmt(slope, 3), tone: "goal" }, { label: "True slope", value: fmt(exact, 3) }]}
      say={p.fn === "corner" && Math.abs(p.x) < 0.06 ? "Right at the corner there is no single slope: it is 0 coming from the left and 1 going right. Libraries simply pick one." : p.h < 0.05 ? "With the two points almost touching, the line just grazes the curve. That is the derivative." : "The lime line cuts through two points. Shrink the step and watch it settle against the curve."}
    >
      <Slider label="Step h" min={0.001} max={2} step={0.001} value={p.h} onChange={(h) => set({ h })} show={(v) => v.toFixed(3)} />
      <Slider label="Position x" min={-3} max={3} value={p.x} onChange={(x) => set({ x })} />
      <Wide><Choice label="Curve" value={p.fn} options={Object.entries(FNS).map(([k, v]) => [k, v.name] as const)} onChange={(fn) => set({ fn })} /></Wide>
    </Bench>
  );
}

const SURF: Record<string, { f: (x: number, y: number) => number; name: string }> = {
  bowl: { f: (x, y) => 0.35 * (x * x + y * y), name: "Round bowl" },
  valley: { f: (x, y) => 0.08 * x * x + 0.75 * y * y, name: "Long valley" },
  saddle: { f: (x, y) => 0.3 * (x * x - y * y) + 1.5, name: "Saddle" },
  egg: { f: (x, y) => 1.2 + 0.7 * Math.sin(1.7 * x) * Math.cos(1.4 * y) + 0.06 * (x * x + y * y), name: "Bumpy" },
};
export function Gradients() {
  const [p, set] = useParams({ surf: "valley" as string, x: 2, y: 1.3 });
  const { f } = SURF[p.surf];
  const e = 1e-4;
  const gx = (f(p.x + e, p.y) - f(p.x - e, p.y)) / (2 * e);
  const gy = (f(p.x, p.y + e) - f(p.x, p.y - e)) / (2 * e);
  const g = Math.hypot(gx, gy);
  const s = g > 1.6 ? 1.6 / g : 1;
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-3 sm:grid-cols-[1.7fr_1fr]">
          <Plot x={[-3, 3]} y={[-3, 3]} w={420} h={400} xLabel="w₁" yLabel="w₂" label="Height map seen from above, with the gradient at a point">
            <Field f={(x, y) => 1 - f(x, y) / 1.7} bands={7} n={90} opacity={0.6} />
            <Seg a={[-3, p.y]} b={[3, p.y]} color={C.pos} width={1} dash="3 4" />
            <Seg a={[p.x, -3]} b={[p.x, 3]} color={C.neg} width={1} dash="3 4" />
            <Seg a={[p.x, p.y]} b={[p.x + gx * s, p.y]} color={C.pos} width={3.5} arrow />
            <Seg a={[p.x, p.y]} b={[p.x, p.y + gy * s]} color={C.neg} width={3.5} arrow />
            <Seg a={[p.x, p.y]} b={[p.x + gx * s, p.y + gy * s]} color={C.ink} width={4} arrow />
            <Handle x={p.x} y={p.y} label="Where you stand" onMove={(q) => set({ x: +q.x.toFixed(2), y: +q.y.toFixed(2) })} />
          </Plot>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
            <Plot x={[-3, 3]} y={[-0.5, 5]} w={260} h={190} label="Slice along w1"><Curve f={(x) => f(x, p.y)} color={C.pos} /><Curve f={(x) => f(p.x, p.y) + gx * (x - p.x)} color={C.goal} width={1.5} /><Dot x={p.x} y={f(p.x, p.y)} color={C.goal} /><Note x={-2.8} y={4.4}>along w₁</Note></Plot>
            <Plot x={[-3, 3]} y={[-0.5, 5]} w={260} h={190} label="Slice along w2"><Curve f={(y) => f(p.x, y)} color={C.neg} /><Curve f={(y) => f(p.x, p.y) + gy * (y - p.y)} color={C.goal} width={1.5} /><Dot x={p.y} y={f(p.x, p.y)} color={C.goal} /><Note x={-2.8} y={4.4}>along w₂</Note></Plot>
          </div>
        </div>
      }
      readout={[{ label: "Slope along w₁", value: fmt(gx), tone: "pos" }, { label: "Slope along w₂", value: fmt(gy), tone: "neg" }, { label: "Steepness", value: fmt(g) }, { label: "Height", value: fmt(f(p.x, p.y)), tone: "goal" }]}
      say={g < 0.08 ? (p.surf === "saddle" ? "Flat in every direction, yet this is not the bottom: it rises one way and falls the other. That is a saddle point." : "The gradient is almost zero: the ground is level here.") : "The white arrow points straight uphill. It is just the two slopes put together. To go down, walk the opposite way."}
    >
      <Wide><Choice label="Landscape" value={p.surf} options={Object.entries(SURF).map(([k, v]) => [k, v.name] as const)} onChange={(surf) => set({ surf })} /></Wide>
    </Bench>
  );
}

const OUTER = { square: { f: (u: number) => u * u, d: (u: number) => 2 * u, name: "u²" }, sine: { f: Math.sin, d: Math.cos, name: "sin u" }, exp: { f: Math.exp, d: Math.exp, name: "eᵘ" } };
export function ChainRule() {
  const [p, set] = useParams({ x: 1, k: 2, outer: "square" as string, dx: 0.2 });
  const o = OUTER[p.outer as keyof typeof OUTER];
  const u = p.k * p.x - 1;
  const y = o.f(u);
  const [du, dy] = [p.k * p.dx, o.f(p.k * (p.x + p.dx) - 1) - y];
  const rates = [p.k, o.d(u)];
  const box = (x: number, title: string, val: string, change: number, color: string) => (
    <g key={title}>
      <rect x={x} y={56} width={120} height={82} rx={10} fill={C.raise} />
      <text x={x + 60} y={82} textAnchor="middle" fill={C.soft} fontSize={13}>{title}</text>
      <text x={x + 60} y={108} textAnchor="middle" fill={C.ink} fontSize={20} fontWeight={700}>{val}</text>
      <text x={x + 60} y={128} textAnchor="middle" fill={color} fontSize={13} fontWeight={600}>{change >= 0 ? "+" : "−"}{fmt(Math.abs(change), 3)}</text>
      <rect x={x + 60 + Math.min(0, change * 45)} y={164} width={Math.min(170, Math.abs(change) * 45)} height={10} rx={2} fill={color} />
      <line x1={x + 60} x2={x + 60} y1={158} y2={180} stroke={C.soft} />
    </g>
  );
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 200" role="img" aria-label={`x is ${fmt(p.x)}, u is ${fmt(u)}, y is ${fmt(y)}`} className="w-full rounded-lg bg-bench-deep">
          {[[140, "× " + fmt(rates[0])], [340, "× " + fmt(rates[1])]].map(([x, t], i) => (
            <g key={i}><path d={`M${Number(x) + 2} 97h70`} stroke={C.goal} strokeWidth={2.5} /><path d={`M${Number(x) + 80} 97l-10 -6v12z`} fill={C.goal} /><text x={Number(x) + 40} y={84} textAnchor="middle" fill={C.goal} fontSize={15} fontWeight={700}>{t}</text></g>
          ))}
          {box(18, "x", fmt(p.x), p.dx, C.ink)}{box(220, `u = ${fmt(p.k, 1)}x − 1`, fmt(u), du, C.neg)}{box(420, `y = ${o.name}`, fmt(y), dy, C.pos)}
        </svg>
      }
      readout={[{ label: "First rate × second rate", value: `${fmt(rates[0])} × ${fmt(rates[1])} = ${fmt(rates[0] * rates[1])}`, tone: "goal" }, { label: "Measured: change in y ÷ change in x", value: fmt(dy / p.dx) }]}
      say={rates[1] === 0 || Math.abs(rates[1]) < 0.03 ? "One link has a rate near zero, so nothing gets through, however strong the other link is. This is how signals vanish in deep networks." : Math.abs(dy / p.dx - rates[0] * rates[1]) > 0.08 * Math.abs(rates[0] * rates[1]) ? "The two numbers differ a little because the nudge is large. Make it smaller and they meet." : "A nudge to x is multiplied at each link. Multiply the rates and you get the rate for the whole chain."}
    >
      <Slider label="x" min={-2} max={2} value={p.x} onChange={(x) => set({ x })} />
      <Slider label="Nudge to x" min={0.01} max={0.5} value={p.dx} onChange={(dx) => set({ dx })} />
      <Slider label="First link: multiply by" min={-3} max={3} step={0.1} value={p.k} onChange={(k) => set({ k })} />
      <Choice label="Second link" value={p.outer} options={Object.entries(OUTER).map(([k, v]) => [k, v.name] as const)} onChange={(outer) => set({ outer })} />
    </Bench>
  );
}

const HILLS: Record<string, { f: (x: number) => number; name: string; low: number }> = {
  convex: { f: (x) => 0.25 * x * x + 0.3, name: "One valley", low: 0 },
  bumpy: { f: (x) => 0.12 * x * x + 0.9 * Math.sin(2.2 * x + 0.4) + 1.2, name: "Many valleys", low: -0.84 },
  plateau: { f: (x) => 3.4 - 3 * Math.exp(-((x - 1) ** 2)) , name: "Plateau", low: 1 },
};
export function Optimization() {
  const [p, set] = useParams({ hill: "bumpy" as string, start: 3.2, lr: 0.15, push: 0, playing: false });
  const { f, low } = HILLS[p.hill];
  const d = (x: number) => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4;
  const [s, step, restart] = useSim(`${p.hill}|${p.start}|${p.lr}|${p.push}`, () => ({ x: p.start, v: 0, path: [p.start], still: 0 }));
  const move = () => step((o) => {
    const v = p.push * o.v - p.lr * d(o.x);
    const x = Math.max(-6, Math.min(6, o.x + v));
    return { x, v, path: [...o.path, x].slice(-60), still: Math.abs(v) < 0.0015 ? o.still + 1 : 0 };
  });
  useTicker(p.playing && s.still < 12, move, 12);
  const settled = s.still > 3;
  return (
    <Bench p={p} steps={s.path.length < 60 ? s.path.length - 1 : 60}
      stage={
        <Plot x={[-4.5, 4.5]} y={[-0.4, 5]} label="A ball rolling on a curve towards lower ground" xLabel="the number we may change" yLabel="cost">
          <Curve f={f} width={3} />
          {s.path.map((x, i) => <Dot key={i} x={x} y={f(x)} r={3} color={C.pos} opacity={0.2 + (0.7 * i) / s.path.length} />)}
          <Seg a={[low, -0.4]} b={[low, f(low)]} color={C.goal} dash="3 4" />
          <Seg a={[s.x - 0.7, f(s.x) - 0.7 * d(s.x)]} b={[s.x + 0.7, f(s.x) + 0.7 * d(s.x)]} color={C.neg} width={2} />
          <Handle x={s.x} y={f(s.x)} color={C.pos} label="Starting place" onMove={(q) => set({ start: +q.x.toFixed(2), playing: false })} />
        </Plot>
      }
      readout={[{ label: "Cost here", value: fmt(f(s.x)), tone: "pos" }, { label: "Lowest possible", value: fmt(f(low)), tone: "goal" }, { label: "Slope", value: fmt(d(s.x)), tone: "neg" }]}
      say={settled ? (f(s.x) - f(low) < 0.05 ? "It found the lowest point." : p.hill === "plateau" ? "The slope is almost nothing out here, so it barely moves, although the valley is not far away." : "Stuck in a valley that is not the deepest. From in here every direction looks uphill.") : "Drag the ball to a new start, then let it roll. It only ever knows the slope under it."}
    >
      <Wide><Transport play="Let it roll" playing={p.playing && !(s.still >= 12)} onPlay={(playing) => { if (playing && s.still >= 12) restart(); set({ playing }); }} onStep={move} onReset={() => { restart(); set({ playing: false }); }} /></Wide>
      <Slider label="Step size" min={0.01} max={1.2} value={p.lr} onChange={(lr) => set({ lr })} />
      <Slider label="Momentum" min={0} max={0.95} step={0.05} value={p.push} onChange={(push) => set({ push })} />
      <Wide><Choice label="Landscape" value={p.hill} options={Object.entries(HILLS).map(([k, v]) => [k, v.name] as const)} onChange={(hill) => set({ hill })} /></Wide>
    </Bench>
  );
}
