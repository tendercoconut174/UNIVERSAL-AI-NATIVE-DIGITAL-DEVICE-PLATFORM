"use client";

import { useMemo } from "react";
import { cn, fmt } from "@/lib/utils";
import { ASKED, attack, bestSize, buildIndex, cloud, friends, indexScore, invent, loan, manyGraphs, nearData, passes, photos, photoScore, RULES, scaled, searchIndex, shapley, sorted, spoil, tokensFor, trainPhotos, twoGroups, whichRule, windows, type Cloud, type Rule } from "../lib/applied";
import { range } from "../lib/ml";
import { Bar, Bench, C, Choice, Curve, Dot, Handle, Note, Odds, Pixels, Plot, Seg, Slider, Toggle, useParams, Wide } from "./kit";

const pct = (v: number, d = 0) => `${(100 * v).toFixed(d)}%`;
/** 9.8e11 as "980 billion". */
const big = (v: number) => { const [n, name] = v >= 1e12 ? [v / 1e12, "trillion"] : v >= 1e9 ? [v / 1e9, "billion"] : [v / 1e6, "million"]; return `${n >= 100 ? Math.round(n) : n.toPrecision(2)} ${name}`; };

/** Data dissolves into noise, and noise is led back to data. */
export function Diffusion() {
  const [p, set] = useParams({ kind: "faces" as string, way: "create" as string, steps: 20, at: 1, random: true, guide: 0 });
  const data = useMemo(() => cloud(p.kind as Cloud), [p.kind]);
  const all = useMemo(() => invent(data, p.steps, { random: p.random, guide: p.guide }), [data, p.steps, p.random, p.guide]);
  const making = p.way === "create";
  const k = Math.round(p.at * p.steps);
  const end = all[p.steps], orange = data.filter((d) => d.c === 1);
  const lost = spoil(data, p.at);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-2.6, 2.6]} y={[-2, 2]} h={400} label={making ? `Invented points after ${k} of ${p.steps} steps` : "Real points with noise added"}>
          {data.map((d, i) => <Dot key={i} x={d.x} y={d.y} r={3} color={C.raise} />)}
          {making ? all[k].map(([x, y], i) => <Dot key={i} x={x} y={y} r={3.5} color={C.goal} />) : lost.map((d, i) => <Dot key={i} x={d.x} y={d.y} r={3.5} color={d.c ? C.pos : C.neg} />)}
        </Plot>
      }
      readout={making ? [{ label: "Step", value: `${k} of ${p.steps}` }, { label: "End up on the picture", value: pct(nearData(end, data)), tone: "goal" }, { label: "End up on the orange part", value: pct(nearData(end, orange)), tone: "pos" }] : [{ label: "Noise added", value: pct(p.at) }, { label: "Still on the picture", value: pct(nearData(lost.map((d) => [d.x, d.y]), data)), tone: "goal" }]}
      say={!making ? "Destroying is easy: a little noise at a time, until nothing is left of the picture. What was orange or blue can no longer be told." : k === 0 ? "Pure chance. Each green point will be led to a place where data could be." : k < p.steps ? "At each step, a guess is made of the clean point behind the noise, and the point moves a little towards it." : p.steps < 4 ? "From pure noise, the best guess is the middle of everything. In a few big steps, the points get stuck there." : "160 points that began as noise now form the picture."}
    >
      <Choice label="Direction" value={p.way} options={[["spoil", "Add noise"], ["create", "Take it away"]]} onChange={(way) => set({ way, at: 1 })} />
      <Choice label="Data" value={p.kind} options={[["faces", "Smile"], ["moons", "Moons"], ["ring", "Ring"]]} onChange={(kind) => set({ kind })} />
      <Slider label="How far along" min={0} max={1} step={0.05} value={p.at} show={(v) => pct(v)} onChange={(at) => set({ at })} />
      <Slider label="Steps from noise to picture" min={1} max={50} step={1} value={p.steps} onChange={(steps) => set({ steps })} />
      <Slider label="Push towards the orange part" min={0} max={4} step={0.5} value={p.guide} onChange={(guide) => set({ guide })} />
      <Toggle label="A bit of new noise at each step" on={p.random} onChange={(random) => set({ random })} />
    </Bench>
  );
}

/** Friends average their values with those they know. */
export function Messages() {
  const [p, set] = useParams({ rounds: 0, across: 0.03, noise: 1, seed: 3 });
  const g = useMemo(() => friends(p.across, p.noise, p.seed), [p.across, p.noise, p.seed]);
  const h = passes(g, p.rounds);
  const many = useMemo(() => manyGraphs(p.across, p.noise, p.rounds), [p.across, p.noise, p.rounds]);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-2.2, 2.2]} y={[-1.15, 1.15]} h={300} axes={false} label={`${g.side.length} people after ${p.rounds} rounds`}>
          {g.links.map(([a, b], i) => <Seg key={i} a={g.at[a]} b={g.at[b]} color={g.side[a] === g.side[b] ? C.line : C.soft} />)}
          {h.map((v, i) => <Dot key={i} x={g.at[i][0]} y={g.at[i][1]} r={11} color={v > 0 ? C.pos : C.neg} opacity={0.35 + 0.65 * Math.min(1, Math.abs(v) / 0.5)} ring={(v > 0) === (g.side[i] === 1) ? C.bench : "#ff6b6b"} />)}
          <Note x={-1.15} y={-1.1} anchor="middle" color={C.neg}>group blue</Note><Note x={1.15} y={-1.1} anchor="middle" color={C.pos}>group orange</Note>
        </Plot>
      }
      readout={[{ label: "In the right group here", value: `${Math.round(sorted(g, h) * h.length)} of ${h.length}` }, { label: "Right in 120 such graphs", value: pct(many.right), tone: "goal" }, { label: "How much people differ", value: fmt(many.spread) }]}
      say={p.rounds === 0 ? "Each person carries a noisy hint of their group. A red ring marks a wrong colour." : many.spread < 0.12 ? "Everybody has heard from everybody. The values are nearly the same, and the groups are gone." : "Friends mostly belong to the same group, so averaging with them removes noise and keeps the hint."}
    >
      <Slider label="Rounds of messages" min={0} max={30} step={1} value={p.rounds} onChange={(rounds) => set({ rounds })} />
      <Slider label="Friendships across the groups" min={0} max={0.35} step={0.01} value={p.across} show={(v) => pct(v)} onChange={(across) => set({ across })} />
      <Slider label="Noise in the hints" min={0.2} max={2} step={0.1} value={p.noise} onChange={(noise) => set({ noise })} />
      <Slider label="Another graph" min={1} max={20} step={1} value={p.seed} show={(v) => `no. ${v}`} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

/** One budget, split between the size of the model and the amount of text. */
export function Scaling() {
  const [p, set] = useParams({ budget: 23, size: 11 });
  const [B, N] = [10 ** p.budget, 10 ** p.size], D = tokensFor(B, N), best = bestSize(B), bl = scaled(best, tokensFor(B, best));
  const loss = scaled(N, D);
  return (
    <Bench p={p}
      stage={
        <Plot x={[8, 13]} y={[1.7, 3.4]} h={300} label="Loss for every size at this budget" xLabel="size of the model: 9 is a billion weights, 12 a trillion" yLabel="loss">
          {[21, 23, 25].filter((b) => b !== p.budget).map((b) => <Curve key={b} f={(s) => scaled(10 ** s, tokensFor(10 ** b, 10 ** s))} color={C.line} />)}
          <Curve f={(s) => scaled(10 ** s, tokensFor(B, 10 ** s))} color={C.pos} />
          <Curve f={() => 1.8172} color={C.soft} dash="4 5" /><Note x={8.1} y={1.8172} dy={-7} color={C.soft} size={12}>what no model can predict</Note>
          <Dot x={Math.log10(best)} y={bl} r={6} color={C.goal} /><Handle label="Size" x={p.size} y={Math.min(3.4, loss)} color={C.pos} onMove={(q) => set({ size: Math.round(q.x * 20) / 20 })} />
        </Plot>
      }
      readout={[{ label: "Weights", value: big(N), tone: "pos" }, { label: "Training text, tokens", value: big(D) }, { label: "Tokens per weight", value: fmt(D / N, 1) }, { label: "Loss", value: fmt(loss, 3), tone: "pos" }, { label: "Best loss for this budget", value: fmt(bl, 3), tone: "goal" }, { label: "Best size", value: big(best), tone: "goal" }]}
      say={loss < bl + 0.004 ? "This is about the best use of the money: some twenty tokens for each weight." : N > best ? "The model is too large for the text you can still afford. It has room to learn and too little to learn from." : "There is plenty of text, but the model is too small to take it all in."}
    >
      <Slider label="Budget, operations as a power of ten" min={20} max={26} step={0.5} value={p.budget} show={(v) => `10^${v}`} onChange={(budget) => set({ budget })} />
      <Slider label="Size of the model, weights" min={8} max={13} step={0.05} value={p.size} show={(v) => big(10 ** v)} onChange={(size) => set({ size })} />
    </Bench>
  );
}

const SHOWN: Record<string, [number, number][]> = { none: [], one: [[3, 6]], same: [[3, 6], [3, 6], [3, 6]], two: [[3, 6], [2, 4]], wrong: [[3, 6], [2, 5], [7, 14]] };
/** What a few examples in a prompt say about the rule behind them. */
export function InContext() {
  const [p, set] = useParams({ show: "one" as string, told: false });
  const examples = SHOWN[p.show] ?? [];
  const r = whichRule(examples, p.told, 5);
  const best = r.answers[0], tie = r.answers[1].p > best.p - 1e-6;
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-4 sm:grid-cols-2">
          <pre aria-label="The prompt" className="rounded-lg bg-bench-deep p-3 font-mono text-sm leading-relaxed whitespace-pre-wrap">{p.told && <span className="text-goal">{"Double the number.\n\n"}</span>}{examples.map(([x, y], i) => <span key={i}>{`${x} → `}<b className={y === 2 * x ? "text-pos" : "text-[#ff6b6b]"}>{y}</b>{"\n"}</span>)}{"5 → ?"}</pre>
          <div className="space-y-2"><p className="text-sm text-bench-soft">Which rule could it be?</p><Odds items={RULES.map((x, i) => ({ name: x.name, p: r.shares[i], color: i === 0 ? C.goal : C.pos }))} /></div>
        </div>
      }
      readout={[{ label: "Most likely answer", value: tie ? "a tie" : best.value, tone: "goal" }, { label: "Chance of the right one, 10", value: pct(r.answers.find((a) => a.value === "10")!.p), tone: "pos" }, { label: "Rules that still have a chance", value: r.shares.filter((s) => s > 0.02).length }]}
      say={{ none: p.told ? "The instruction alone does most of the work." : "Without examples or an instruction, the reader can only guess what is usual.", one: "3 becomes 6 if you double it, add 3, triple it and take away 3, and so on. One example fits five rules.", same: "The same example three times says nothing new. The rules that fitted once fit three times.", two: "The second example was chosen well: only one of the rules fits both.", wrong: "One example is wrong. It fits another rule, and the reader is torn between the two." }[p.show]}
    >
      <Wide><Choice label="Examples in the prompt" value={p.show} options={[["none", "None"], ["one", "One"], ["same", "The same three times"], ["two", "Two different ones"], ["wrong", "Three, one of them wrong"]]} onChange={(show) => set({ show })} /></Wide>
      <Toggle label="Say what you want: “Double the number.”" on={p.told} onChange={(told) => set({ told })} />
    </Bench>
  );
}

/** 1,500 points in drawers. Only the nearest drawers are opened. */
export function DrawerSearch() {
  const [p, set] = useParams({ lists: 16, probes: 1, x: 0.1, y: 0.1 });
  const ix = useMemo(() => buildIndex(p.lists), [p.lists]);
  const probes = Math.min(p.probes, p.lists), s = searchIndex(ix, [p.x, p.y], probes);
  const score = useMemo(() => indexScore(ix, probes), [ix, probes]);
  const open = new Set(s.open.flatMap((l) => ix.lists[l]));
  const missed = s.truth.filter((i) => !s.found.includes(i));
  return (
    <Bench p={p}
      stage={
        <Plot x={[-1.02, 1.02]} y={[-1.02, 1.02]} w={480} h={400} axes={false} label="Points, drawers and one question" onPress={(q) => set({ x: +q.x.toFixed(2), y: +q.y.toFixed(2) })}>
          {ix.pts.map(([x, y], i) => <Dot key={i} x={x} y={y} r={2.2} color={open.has(i) ? C.neg : C.line} />)}
          {ix.centres.map(([x, y], i) => <Note key={i} x={x} y={y} dx={-4} dy={4} color={s.open.includes(i) ? C.neg : C.soft}>+</Note>)}
          {s.found.map((i) => <Dot key={i} x={ix.pts[i][0]} y={ix.pts[i][1]} r={4} color={C.goal} />)}
          {missed.map((i) => <Dot key={i} x={ix.pts[i][0]} y={ix.pts[i][1]} r={4.5} color="#ff6b6b" />)}
          <Handle label="Question" x={p.x} y={p.y} color={C.pos} onMove={(q) => set({ x: +q.x.toFixed(2), y: +q.y.toFixed(2) })} />
        </Plot>
      }
      readout={[{ label: "Missed here", value: `${missed.length} of 10`, tone: missed.length ? "neg" : "goal" }, { label: "Found in 80 searches", value: pct(score.recall, 1), tone: "goal" }, { label: "Points compared", value: Math.round(score.work), tone: "pos" }, { label: "Without an index", value: ix.pts.length }]}
      say={missed.length ? "Red points are among the ten nearest, but they lie in a drawer that stayed closed. The question sits near a border." : `Only the blue points were compared with the question. Drag it towards a border between two drawers.`}
    >
      <Slider label="Drawers" min={4} max={64} step={4} value={p.lists} onChange={(lists) => set({ lists })} />
      <Slider label="Drawers opened" min={1} max={12} step={1} value={p.probes} onChange={(v) => set({ probes: v })} />
    </Bench>
  );
}

/** From the average answer to this person's answer, one input at a time. */
export function Reasons() {
  const [p, set] = useParams({ income: 6, debt: 8, years: 4, late: 4 });
  const s = shapley([p.income, p.debt, p.years, p.late]);
  const stops = range(5).map((i) => s.base + s.parts.slice(0, i).reduce((a, b) => a + b, 0));
  const main = s.parts.reduce((b, v, i) => (Math.abs(v) > Math.abs(s.parts[b]) ? i : b), 0);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-0.6, 5.6]} y={[0, 1]} h={300} axes={false} label="What each input adds to the chance of a loan">
          {[0, 0.5, 1].map((v) => <Seg key={v} a={[-0.6, v]} b={[5.6, v]} color={C.line} />)}
          <Bar x={0} width={0.8} y={s.base} color={C.soft} /><Note x={0} y={s.base} dy={-8} anchor="middle">average</Note>
          {s.parts.map((v, i) => <g key={i}><Bar x={i + 1} width={0.8} from={stops[i]} y={stops[i + 1]} color={v >= 0 ? C.pos : C.neg} /><Note x={i + 1} y={Math.max(stops[i], stops[i + 1])} dy={-8} anchor="middle" size={12}>{ASKED[i].split(" ")[0]}</Note></g>)}
          <Bar x={5} width={0.8} y={s.out} color={C.goal} /><Note x={5} y={s.out} dy={-8} anchor="middle">this person</Note>
        </Plot>
      }
      readout={[{ label: "Chance of a loan", value: pct(loan([p.income, p.debt, p.years, p.late])), tone: "goal" }, { label: "Average person", value: pct(s.base) }, ...ASKED.map((name, i) => ({ label: name, value: `${s.parts[i] >= 0 ? "+" : "−"}${fmt(Math.abs(100 * s.parts[i]), 1)}`, tone: (s.parts[i] >= 0 ? "pos" : "neg") as "pos" | "neg" }))]}
      say={`${ASKED[main]} moves this answer most. The four steps always add up to the difference between this person and the average.`}
    >
      {([["income", 0], ["debt", 1], ["years", 2], ["late", 3]] as const).map(([k, i]) => <Slider key={k} label={ASKED[i]} min={0} max={10} step={1} value={p[k]} onChange={(v) => set({ [k]: v })} />)}
    </Bench>
  );
}

/** One score, two groups, and three ideas of what is fair. */
export function Fairness() {
  const [p, set] = useParams({ cut: 0.5, rate: 0.3, rule: "cut" as string });
  const g = useMemo(() => twoGroups(p.cut, p.rate, p.rule as Rule), [p.cut, p.rate, p.rule]);
  const top = Math.max(...[g.a, g.b].flatMap((s) => s.bars.map((b) => b.good + b.bad))) * 1.1;
  const line = (label: string, k: "taken" | "found" | "right") => ({ label, value: `${pct(g.a[k])} and ${pct(g.b[k])}`, tone: (Math.abs(g.a[k] - g.b[k]) < 0.03 ? "goal" : "neg") as "goal" | "neg" });
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-3 sm:grid-cols-2">{([["Group A", g.a], ["Group B", g.b]] as const).map(([name, s]) => (
          <Plot key={name} x={[0, 1]} y={[0, top]} w={320} h={210} label={`${name}: scores of those who would pay back and those who would not`} xLabel="score" yLabel={name}>
            {s.bars.map((b, i) => <g key={i} opacity={(i + 0.5) / 10 >= s.cut ? 1 : 0.4}><Bar x={(i + 0.5) / 10} width={0.09} y={b.good} color={C.pos} /><Bar x={(i + 0.5) / 10} width={0.09} from={b.good} y={b.good + b.bad} color={C.neg} /></g>)}
            <Seg a={[s.cut, 0]} b={[s.cut, top]} color={C.goal} width={2.5} />
          </Plot>
        ))}</div>
      }
      readout={[line("Get a loan, A and B", "taken"), line("Good ones who get it", "found"), line("Loans paid back", "right"), { label: "All loans paid back", value: pct(g.repaid, 1) }]}
      say={p.rule === "cut" ? "Everybody is judged by the same number. The same score means the same chance in both groups, and still good people in group B are refused more often." : p.rule === "share" ? "Both groups get equally many loans. To get there, group B is judged by a much lower limit, and more of those loans fail." : "Whoever would pay back has the same chance in both groups. The limits differ, and so do the other two lines."}
    >
      <Wide><Choice label="What should be equal" value={p.rule} options={[["cut", "The limit"], ["share", "The share of loans"], ["chance", "The chance of good ones"]]} onChange={(rule) => set({ rule })} /></Wide>
      <Slider label="Limit for group A" min={0.1} max={0.9} step={0.05} value={p.cut} onChange={(cut) => set({ cut })} />
      <Slider label="Would pay back in group B (A: 60%)" min={0.1} max={0.6} step={0.05} value={p.rate} show={(v) => pct(v)} onChange={(rate) => set({ rate })} />
    </Bench>
  );
}

const SIDE = 16;
/** A picture, a change that nobody notices, and what a model makes of it. */
export function Attack() {
  const [p, set] = useParams({ eps: 0.06, hard: false, one: 1 });
  const m = useMemo(() => trainPhotos(SIDE, p.hard ? 0.03 : 0), [p.hard]);
  const score = useMemo(() => photoScore(m, SIDE, p.eps), [m, p.eps]);
  const { X, y } = useMemo(() => photos(200, SIDE, 32), []);
  const [x, want] = [X[p.one], y[p.one]], bad = attack(m, x, want, p.eps);
  const square = (v: number[]) => range(SIDE).map((i) => v.slice(i * SIDE, (i + 1) * SIDE));
  const says = (v: number[]) => v.reduce((s, q, i) => s + q * m.w[i], m.b) > 0;
  return (
    <Bench p={p}
      stage={
        <div className="grid grid-cols-3 gap-3 text-center text-sm">
          {([["The picture", x], ["The change", null], ["Both together", bad]] as const).map(([name, v]) => (
            <figure key={name} className="space-y-1.5"><Pixels label={name} m={v ? square(v) : square(bad.map((q, i) => q - x[i]))} signed={!v} top={v ? 1 : 0.2} /><figcaption>{name}<span className={cn("block font-semibold", !v ? "text-bench-soft" : says(v) === Boolean(want) ? "text-goal" : "text-[#ff6b6b]")}>{v ? `“${says(v) ? "ring" : "cross"}”` : `± ${fmt(p.eps)}`}</span></figcaption></figure>
          ))}
        </div>
      }
      readout={[{ label: "Right on 200 pictures", value: pct(score.calm), tone: "goal" }, { label: "With random changes", value: pct(score.noisy) }, { label: "With chosen changes", value: pct(score.attacked), tone: "neg" }]}
      say={says(bad) !== Boolean(want) ? `It is a ${want ? "ring" : "cross"}, and the model is sure of the opposite. No point changed by more than ${fmt(p.eps)}.` : "The changed picture still passes. Random changes of the same size hardly ever do harm. Chosen ones all pull the same way."}
    >
      <Slider label="Largest change of a point" min={0} max={0.12} step={0.01} value={p.eps} onChange={(eps) => set({ eps })} />
      <Slider label="Picture" min={0} max={19} step={1} value={p.one} show={(v) => `no. ${v + 1}`} onChange={(one) => set({ one })} />
      <Toggle label="Train on attacked pictures too" on={p.hard} onChange={(hard) => set({ hard })} />
    </Bench>
  );
}

/** Orders that arrive late, counted in windows of ten minutes. */
export function LateEvents() {
  const [p, set] = useParams({ by: "event" as string, wait: 0, fix: false });
  const r = windows({ by: p.by as "event" | "arrival", wait: p.wait, fix: p.fix });
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 60]} y={[0, 125]} h={270} label="Orders per ten minutes, true and counted" xLabel="minute in which the guest ordered" yLabel="orders">
          {r.rows.map((w, i) => <g key={i}><Bar x={10 * i + 5} width={8.4} y={w.truth} color={C.raise} /><Bar x={10 * i + 5} width={5} y={w.first} color={C.neg} />{w.final > w.first && <Bar x={10 * i + 5} width={5} from={w.first} y={w.final} color={C.goal} />}<Note x={10 * i + 5} y={w.truth} dy={-6} anchor="middle" size={12}>{w.first === w.truth ? "✓" : `${w.first > w.truth ? "+" : "−"}${Math.abs(w.first - w.truth)}`}</Note></g>)}
        </Plot>
      }
      readout={[{ label: "Wrong at first", value: pct(r.wrong, 1), tone: "neg" }, { label: "Never counted right", value: r.lost, tone: r.lost ? "neg" : "goal" }, { label: "Result after", value: `${r.ready} min`, tone: "pos" }]}
      say={p.by === "arrival" ? "Every order is counted when it comes in. The totals look fine only because late orders of one window fill the gaps of the next. Each of them stands in the wrong place." : p.fix ? "Blue is known at once, green is added when late orders come in. Whoever reads the number must expect that it can still change." : p.wait === 0 ? "The window closes on the minute. All orders that are still on their way are lost." : "Waiting catches the slow ones. A few phones were in a tunnel for half an hour, and nobody wants to wait for those."}
    >
      <Choice label="An order belongs to the window in which it" value={p.by} options={[["arrival", "Arrived"], ["event", "Happened"]]} onChange={(by) => set({ by })} />
      <Slider label="Wait after the end of a window" min={0} max={30} step={1} value={p.wait} show={(v) => `${v} min`} onChange={(wait) => set({ wait })} />
      <Toggle label="Correct the number when more comes in" on={p.fix} onChange={(fix) => set({ fix })} />
    </Bench>
  );
}
