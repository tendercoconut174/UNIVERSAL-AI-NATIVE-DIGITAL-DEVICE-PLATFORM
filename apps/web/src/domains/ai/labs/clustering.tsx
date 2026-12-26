"use client";

import { useMemo } from "react";
import { fmt } from "@/lib/utils";
import { agreement, blend, crowds, customers, cutTree, dbscan, emStep, firstBells, fitOf, gap, kmeans, mergeTree, shapes, shares, silhouette, standardise, type Bell, type Blend, type Form, type Linkage, type Merge } from "../lib/clustering";
import { mean, range, type Mat } from "../lib/ml";
import { Bench, C, Choice, Curve, Dot, Handle, HUES, Note, Plot, Seg, Slider, Toggle, Transport, useParams, useSim, useTicker, Wide } from "./kit";

const TINTS = [...HUES, "#ff8fa3", "#b9c6ff", "#c9a27a"];
/** A frame in which one unit is equally long in both directions, so that a circle looks like one. */
const frame = (h: number, y = 1.15): { x: [number, number]; y: [number, number]; h: number; axes: false } => ({ x: [(-y * 560) / h, (y * 560) / h], y: [-y, y], h, axes: false });
const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const Middle = ({ at, color }: { at: number[]; color: string }) => <><Dot x={at[0]} y={at[1]} r={9} color={C.bench} ring={color} /><Dot x={at[0]} y={at[1]} r={3} color={color} /></>;

/* -------------------------------------------------- what clustering is */
/** What counts as alike decides which groups appear. */
export function Clustering() {
  const [p, set] = useParams({ by: "both" as string, scale: true, k: 3, real: true });
  const { X, kind } = useMemo(() => customers(p.real), [p.real]);
  const { group, inside, between } = useMemo(() => {
    const scaled = p.scale ? standardise(X) : X;
    const seen: Mat = scaled.map(([a, b]) => (p.by === "visits" ? [a, 0] : p.by === "spend" ? [b, 0] : [a, b]));
    const group = kmeans(seen, p.k).group;
    const [own, others]: [number[], number[]] = [[], []];
    seen.forEach((a, i) => seen.forEach((b, j) => { if (j < i) (group[i] === group[j] ? own : others).push(gap(a, b)); }));
    return { group, inside: mean(own), between: mean(others) };
  }, [X, p.by, p.scale, p.k]);
  const found = agreement(group, kind);
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 30]} y={[0, 5000]} xLabel="visits a month" yLabel="rupees spent a month" label="Sixty customers of a shop, coloured by group">
          {X.map(([a, b], i) => <Dot key={i} x={a} y={b} color={TINTS[group[i]]} />)}
        </Plot>
      }
      readout={[{ label: "Other groups are farther away by", value: `${fmt(between / inside, 1)} ×`, tone: "goal" }, { label: "Pairs of customers judged correctly", value: p.real ? pct(found) : "–" }]}
      say={!p.real ? "These customers were scattered at random. There are no groups, and you get some anyway. No method tells you that by itself." : p.by !== "both" ? `Only ${p.by === "visits" ? "visits" : "money"} counts, so customers who differ in the other column land in the same group.` : !p.scale ? "Spending is counted in thousands and visits in tens, so money decides alone. The groups are horizontal bands." : p.k === 3 ? "Both columns count equally, and the three kinds of customers appear: rare and small, frequent and small, rare and large." : p.k < 3 ? "Two kinds of customers have to share one group." : "A real group was cut in pieces to reach your number."}
    >
      <Wide><Choice label="Compare customers by" value={p.by} options={[["both", "Visits and money"], ["visits", "Visits only"], ["spend", "Money only"]]} onChange={(by) => set({ by })} /></Wide>
      <Slider label="Number of groups" min={2} max={6} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Toggle label="Bring both columns to the same scale" on={p.scale} onChange={(scale) => set({ scale })} />
      <Toggle label="The customers really form three groups" on={p.real} onChange={(real) => set({ real })} />
    </Bench>
  );
}

/* ----------------------------------------------------------- choosing k */
const KS = range(8).map((i) => i + 1);
export function ChoosingK() {
  const [p, set] = useParams({ groups: 4, spread: 0.12, k: 2 });
  const { X, runs } = useMemo(() => {
    const X = crowds(p.groups, p.spread);
    return { X, runs: KS.map((k) => { const m = kmeans(X, k); return { ...m, fit: k > 1 ? mean(silhouette(X, m.group)) : 0 }; }) };
  }, [p.groups, p.spread]);
  const now = runs[p.k - 1];
  const best = runs.reduce((b, r, i) => (i && r.fit > runs[b].fit ? i : b), 1) + 1;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Plot {...frame(300)} label={`Points in ${p.k} groups`}>
            {X.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={4} color={TINTS[now.group[i]]} />)}
            {now.centres.map((c, i) => <Middle key={i} at={c} color={TINTS[i]} />)}
          </Plot>
          <div className="grid gap-3 sm:grid-cols-2">
            <Plot x={[0.5, 8.5]} y={[0, runs[0].total * 1.35]} w={300} h={190} xLabel="k" yLabel="total squared distance" label="Total squared distance for every k">
              <Curve pts={runs.map((r, i) => [i + 1, r.total])} color={C.neg} />{runs.map((r, i) => <Dot key={i} x={i + 1} y={r.total} r={i + 1 === p.k ? 7 : 4} color={i + 1 === p.k ? C.goal : C.neg} />)}
            </Plot>
            <Plot x={[0.5, 8.5]} y={[0, 1.15]} w={300} h={190} xLabel="k" yLabel="silhouette score" label="Silhouette score for every k from 2">
              <Curve pts={runs.slice(1).map((r, i) => [i + 2, r.fit])} color={C.pos} />{runs.map((r, i) => i > 0 && <Dot key={i} x={i + 1} y={r.fit} r={i + 1 === p.k ? 7 : 4} color={i + 1 === p.k ? C.goal : C.pos} />)}
            </Plot>
          </div>
        </div>
      }
      readout={[{ label: "Total squared distance", value: fmt(now.total, 1), tone: "neg" }, { label: "Silhouette score", value: p.k > 1 ? fmt(now.fit, 2) : "–", tone: "pos" }, { label: "Best k by silhouette", value: best, tone: "goal" }]}
      say={p.k === 1 ? "One group holds everything. The silhouette score needs at least two groups to compare." : p.k < best ? "The left curve still falls steeply. More groups would help a lot." : p.k > best ? "The left curve has become flat, and the silhouette score is lower. You are cutting real groups in pieces." : now.fit > 0.6 ? "The curve bends here and the silhouette score is at its highest. Both agree on this k." : "This k has the best score, but the score is low and the bend is weak. The groups run into each other, so do not trust any k too much."}
    >
      <Wide><Slider label="Number of groups k" min={1} max={8} step={1} value={p.k} onChange={(k) => set({ k })} /></Wide>
      <Slider label="Crowds that are really there" min={2} max={5} step={1} value={p.groups} onChange={(groups) => set({ groups })} />
      <Slider label="How wide each crowd is" min={0.05} max={0.35} value={p.spread} onChange={(spread) => set({ spread })} />
    </Bench>
  );
}

/* --------------------------------------------------------- hierarchical */
/** Where every merge stands in the drawing of the tree. */
function drawTree(n: number, merges: Merge[]) {
  const order: number[] = [];
  const walk = (i: number) => { if (i < n) order.push(i); else { walk(merges[i - n].a); walk(merges[i - n].b); } };
  walk(n + merges.length - 1);
  const x = new Map(order.map((leaf, i) => [leaf, i]));
  const top = (i: number) => (i < n ? 0 : merges[i - n].at);
  return { x, forks: merges.map((m, i) => { const [a, b] = [x.get(m.a)!, x.get(m.b)!]; x.set(n + i, (a + b) / 2); return { a, b, at: m.at, la: top(m.a), lb: top(m.b), leaf: order[Math.ceil(Math.min(a, b))] }; }) };
}
export function Hierarchical() {
  const [p, set] = useParams({ form: "crowds" as string, linkage: "average" as string, cut: 0.6 });
  const { X, merges, tree } = useMemo(() => {
    const X = shapes(p.form as Form).X.slice(0, 33);
    const merges = mergeTree(X, p.linkage as Linkage);
    return { X, merges, tree: drawTree(X.length, merges) };
  }, [p.form, p.linkage]);
  const group = cutTree(X.length, merges, p.cut);
  const n = Math.max(...group) + 1;
  const sizes = range(n).map((g) => group.filter((v) => v === g).length).sort((a, b) => b - a);
  const tint = (g: number) => (n > TINTS.length ? C.soft : TINTS[g]);
  const next = merges.find((m) => m.at > p.cut);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Plot {...frame(270, 0.95)} label="Points coloured by group">
            {X.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} color={tint(group[i])} />)}
          </Plot>
          <Plot x={[-1, X.length]} y={[0, 1.8]} h={230} yLabel="distance at which groups were joined" label="The tree of merges. Every point is a leaf at the bottom">
            {tree.forks.map((f, i) => { const color = f.at <= p.cut ? tint(group[f.leaf]) : C.soft; return <Curve key={i} pts={[[f.a, f.la], [f.a, f.at], [f.b, f.at], [f.b, f.lb]]} color={color} width={2} />; })}
            <Seg a={[-1, p.cut]} b={[X.length, p.cut]} color={C.goal} dash="6 5" width={2} />
            <Note x={X.length - 0.5} y={p.cut} dy={-6} anchor="end" color={C.goal}>cut</Note>
          </Plot>
        </div>
      }
      readout={[{ label: "Groups below the cut", value: n, tone: "goal" }, { label: "Largest groups", value: sizes.slice(0, 3).join(", ") }, { label: "Next two groups join at", value: next ? fmt(next.at, 2) : "–" }]}
      say={n === 1 ? "The cut is above the last merge, so everything is one group. Lower it." : n > 9 ? "The cut is low, so hardly anything has been joined yet. Raise it and watch groups merge." : p.form === "bridge" && p.linkage === "single" && sizes[0] > 30 ? "Single linkage crossed the bridge point by point, so both crowds became one long group. The other group is a single stray point." : `${n} groups. ${next && next.at - p.cut > 0.2 ? "There is a lot of empty space above the cut, so these groups are clearly apart." : "The next merge is just above the cut, so this number of groups is fragile."}`}
    >
      <Wide><Slider label="Height of the cut" min={0.02} max={1.75} value={p.cut} onChange={(cut) => set({ cut })} /></Wide>
      <Choice label="Points" value={p.form} options={[["crowds", "Three crowds"], ["bridge", "Two with a bridge"]]} onChange={(form) => set({ form })} />
      <Choice label="Distance between groups" value={p.linkage} options={[["single", "Nearest pair"], ["complete", "Farthest pair"], ["average", "Average"]]} onChange={(linkage) => set({ linkage })} />
    </Bench>
  );
}

/* --------------------------------------------------------------- DBSCAN */
const Reach = ({ at, r }: { at: number[]; r: number }) => <Curve pts={range(61).map((i) => [at[0] + r * Math.cos((i * Math.PI) / 30), at[1] + r * Math.sin((i * Math.PI) / 30)])} color={C.goal} width={2} />;
export function Dbscan() {
  const [p, set] = useParams({ form: "moons" as string, strays: 20, radius: 0.15, enough: 5, rival: false, x: 0.28, y: -0.44 });
  const { X, kind } = useMemo(() => shapes(p.form as Form, p.strays), [p.form, p.strays]);
  const d = useMemo(() => dbscan(X, p.radius, p.enough), [X, p.radius, p.enough]);
  const real = X.map((_, i) => i).filter((i) => kind[i] >= 0);
  const count = new Set(real.map((i) => kind[i])).size;
  const other = useMemo(() => kmeans(X, count).group, [X, count]);
  const group = p.rival ? other : d.group;
  const n = Math.max(-1, ...d.group) + 1, noise = d.group.filter((g) => g < 0).length;
  // A real point called noise is a group of its own here, so losing points costs something.
  const score = agreement(real.map((i) => (group[i] < 0 ? -1 - i : group[i])), real.map((i) => kind[i]));
  const inside = X.filter((q) => gap(q, [p.x, p.y]) <= p.radius).length;
  const lost = real.filter((i) => d.group[i] < 0).length;
  return (
    <Bench p={p}
      stage={
        <Plot {...frame(400)} label="Points grouped by density. Hollow points are noise">
          {X.map((q, i) => { const g = group[i]; return g < 0 ? <Dot key={i} x={q[0]} y={q[1]} r={3.5} color={C.deep} ring={C.soft} /> : <Dot key={i} x={q[0]} y={q[1]} r={p.rival || d.core[i] ? 5 : 3.5} color={TINTS[g % TINTS.length]} />; })}
          {!p.rival && <><Reach at={[p.x, p.y]} r={p.radius} /><Handle x={p.x} y={p.y} r={5} label="Circle that counts neighbours" onMove={(q) => set(q)} /></>}
        </Plot>
      }
      readout={[{ label: "Groups found", value: p.rival ? count : n, tone: "goal" }, { label: "Points called noise", value: p.rival ? 0 : noise }, { label: "Pairs judged correctly, without the strays", value: pct(score), tone: "pos" }, ...(p.rival ? [] : [{ label: "Points inside your circle", value: inside }])]}
      say={p.rival ? `K-means was told that there are ${count} groups. ${score > 0.95 ? "These groups are compact enough for it, but every stray point is put into a group too." : "It can only cut with straight borders, so it slices through the shapes."}` : n > count + 1 ? "The circle is too small. Real groups fall apart into pieces." : n < count ? "The circle is too large. It reaches from one group to the next and joins them." : lost > real.length * 0.15 ? "Many real points are called noise, because their part of the picture is too thin for this circle." : `${n} groups, and nobody told it how many. Large dots are core points, small ones lie on an edge, hollow ones are noise.`}
    >
      <Wide><Choice label="Shape of the groups" value={p.form} options={[["moons", "Two moons"], ["rings", "Two rings"], ["crowds", "Three crowds"], ["uneven", "Dense and thin"]]} onChange={(form) => set({ form })} /></Wide>
      <Slider label="Radius of the circle" min={0.04} max={0.4} value={p.radius} onChange={(radius) => set({ radius })} />
      <Slider label="Points needed inside it" min={2} max={12} step={1} value={p.enough} onChange={(enough) => set({ enough })} />
      <Slider label="Stray points" min={0} max={40} step={5} value={p.strays} onChange={(strays) => set({ strays })} />
      <Toggle label="Use k-means instead" on={p.rival} onChange={(rival) => set({ rival })} />
    </Bench>
  );
}

/* ----------------------------------------------------- Gaussian mixture */
/** The line that holds most of a bell: twice its spread in every direction. */
const outline = (b: Bell, size = 2): [number, number][] => {
  const [xx, xy, yy] = b.form, a = Math.sqrt(xx), c = xy / a, d = Math.sqrt(yy - c * c);
  return range(61).map((i) => { const [u, v] = [Math.cos((i * Math.PI) / 30), Math.sin((i * Math.PI) / 30)]; return [b.mid[0] + size * a * u, b.mid[1] + size * (c * u + d * v)]; });
};
const between = (s: number) => { const at = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const [a, b] = [at(HUES[0]), at(HUES[1])]; return `rgb(${a.map((v, i) => Math.round(v * s + b[i] * (1 - s))).join(",")})`; };
export function GaussianMixture() {
  const [p, set] = useParams({ data: "overlap" as string, seed: 1, hard: false, x: 0, y: 0, playing: false });
  const { X, kind } = useMemo(() => blend(p.data as Blend), [p.data]);
  const [m, step, restart] = useSim(`${p.data}|${p.seed}`, () => ({ bells: firstBells(X, 2, p.seed), t: 0, still: false }));
  const round = () => step((o) => { const bells = emStep(X, o.bells); return { bells, t: o.t + 1, still: fitOf(X, bells) - fitOf(X, o.bells) < 1e-5 }; });
  useTicker(p.playing && !m.still, round, 10);
  const rival = useMemo(() => kmeans(X, 2), [X]);
  const s = X.map((q) => shares(m.bells, q)[0]);
  const group = p.hard ? rival.group : s.map((v) => +(v < 0.5));
  const asked = p.hard ? +(gap([p.x, p.y], rival.centres[0]) <= gap([p.x, p.y], rival.centres[1])) : shares(m.bells, [p.x, p.y])[0];
  return (
    <Bench p={p} steps={m.t}
      stage={
        <Plot {...frame(400)} label="Two groups of points, and the two bells fitted to them">
          {X.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={4} color={between(p.hard ? 1 - group[i] : s[i])} />)}
          {p.hard ? rival.centres.map((c, i) => <Middle key={i} at={c} color={HUES[i]} />) : m.bells.map((b, i) => <g key={i}><Curve pts={outline(b)} color={HUES[i]} width={2.5} /><Curve pts={outline(b, 1)} color={HUES[i]} width={1.5} dash="5 5" /></g>)}
          <Handle x={p.x} y={p.y} label="The point you ask about" onMove={(q) => set(q)} />
        </Plot>
      }
      readout={[{ label: "Your point belongs to orange", value: pct(asked), tone: "pos" }, { label: "and to blue", value: pct(1 - asked), tone: "neg" }, { label: "Pairs judged correctly", value: pct(agreement(group, kind)), tone: "goal" }, ...(p.hard ? [] : [{ label: "Rounds", value: m.t }, { label: "How well the bells fit", value: fmt(fitOf(X, m.bells), 3) }])]}
      say={p.hard ? "K-means gives every point wholly to the nearer centre. The border is a straight line halfway between them, whatever the shape of the groups." : m.t === 0 ? "Two round bells start at random places. Each round, they take their share of every point, then move and change shape." : m.still ? "The bells no longer change. Drag the lime point: near an edge between the groups it belongs partly to both." : "Points in mixed colours still belong to both bells."}
    >
      <Wide><Transport play="Run" playing={p.playing && !m.still} onPlay={(playing) => set({ playing })} onStep={round} onReset={() => { restart(); set({ playing: false }); }} disabled={m.still || p.hard} /></Wide>
      <Wide><Choice label="Groups" value={p.data} options={[["overlap", "One tight, one wide"], ["stretched", "Long and slanted"], ["round", "Round and apart"]]} onChange={(data) => set({ data })} /></Wide>
      <Slider label="Starting positions" min={1} max={6} step={1} value={p.seed} onChange={(seed) => set({ seed })} show={(v) => `no. ${v}`} />
      <Toggle label="Use k-means instead" on={p.hard} onChange={(hard) => set({ hard })} />
    </Bench>
  );
}
