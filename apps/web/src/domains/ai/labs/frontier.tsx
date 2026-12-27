"use client";

import { useMemo } from "react";
import { fmt } from "@/lib/utils";
import { askAgain, bothSay, bestFirst, bootstrap, findings, gameTree, hits, inner95, manyDays, MEASURES, mixNets, MOONS, NAMES, patchMap, probe, QUESTIONS_FOR_A_PROBE, realSamples, ringNet, ROAD, roofline, schooling, SEATS, testIdeas, TEXTS, twoModels, waits, workBack, WORKLOADS, type Asked, type Job, type Knot2, type Measure, type Rule } from "../lib/frontier";
import { mean, predict, range, rng } from "../lib/ml";
import { Bar, Bench, C, Cells, Choice, Curve, Dot, Field, LabButton, Note, Odds, Plot, Points, Seg, Slider, Toggle, useParams, Wide } from "./kit";

const pct = (v: number, d = 0) => `${fmt(v * 100, d)}%`;
const pick = (vs: number[]) => vs.map((v) => [String(v), String(v)] as const);
const Small = ({ children }: { children: React.ReactNode }) => <p className="mb-1.5 text-sm text-bench-soft">{children}</p>;

/* ----------------------------------------------------- activation patching */
const STAGE = ["Letters", "After layer 1", "After layer 2"];
export function PatchLab() {
  const [p, set] = useParams({ which: "answer" as string, stage: 0, place: 3 });
  const m = useMemo(() => patchMap(p.which), [p.which]), text = TEXTS[p.which];
  const at = p.place - 1, moved = Math.min(1, Math.max(0, m.moved[p.stage][at])), odds = m.odds[p.stage][at];
  const strong = m.moved.map((row) => row.map((v, i) => (v > 0.5 ? i + 1 : 0)).filter(Boolean));
  return (
    <Bench p={p}
      stage={
        <div className="space-y-5">
          <div><Small>The two texts. They differ in one letter. The model says what comes next</Small>
            <div className="space-y-1 font-mono">{([["A", text.a, m.right], ["B", text.b, m.other]] as const).map(([name, t, next]) => <div key={name} className="flex items-center gap-1"><span className="w-7 font-sans text-sm text-bench-soft">{name}</span>{[...t].map((c, i) => <span key={i} className="flex size-9 items-center justify-center rounded bg-bench-raise font-semibold" style={text.a[i] !== text.b[i] ? { background: C.pos, color: C.bench } : undefined}>{c}</span>)}<span className="px-1 text-bench-soft">→</span><span className="flex size-9 items-center justify-center rounded border-2 border-dashed border-goal font-semibold">{name === "B" && p.which === "before" ? "?" : NAMES[next]}</span></div>)}</div></div>
          <div><Small>Tap a cell: text A is read, but this cell is taken from text B. The number says how far the answer moves to that of B, in %</Small>
            <div className="mx-auto max-w-lg"><Cells m={m.moved.map((r) => r.map((v) => Math.min(100, Math.max(0, Math.round(v * 100)))))} max={100} digits={0} size={48} rows={STAGE} cols={range(SEATS).map((i) => String(i + 1))} label="Effect of each patch" onCell={(stage, i) => set({ stage, place: i + 1 })} mark={(i, j) => i === p.stage && j === at} /></div></div>
          <div><Small>Its answer for text A with this patch</Small><Odds items={NAMES.map((name, i) => ({ name, p: odds[i], color: i === m.right ? C.goal : C.pos }))} /></div>
        </div>
      }
      readout={[{ label: `“${NAMES[m.right]}” for text A`, value: pct(m.a[m.right]) }, { label: "With the patch", value: pct(odds[m.right]), tone: "pos" }, { label: "Answer moved", value: pct(moved), tone: "goal" }]}
      say={moved > 0.5 ? `The difference between the two texts passes through this cell. In this row it is the only one that matters: place ${strong[p.stage].join(", ")}.` : "Nothing happens. At this point the answer does not depend on this place."}
    >
      <Wide><Choice label="Text B differs in" value={p.which} options={Object.entries(TEXTS).map(([k, t]) => [k, t.say] as const)} onChange={(which) => set({ which })} /></Wide>
      <Choice label="Patch" value={String(p.stage)} options={STAGE.map((s, i) => [String(i), s] as const)} onChange={(v) => set({ stage: +v })} />
      <Slider label="Place" value={p.place} min={1} max={SEATS} step={1} show={(v) => String(v)} onChange={(place) => set({ place })} />
    </Bench>
  );
}

/* ----------------------------------------------------------- linear probes */
export function ProbeLab() {
  const [p, set] = useParams({ asked: "ring" as string, layer: 0, n: 50, trained: true, seed: 1 });
  const net = useMemo(() => ringNet(p.trained), [p.trained]);
  const all = useMemo(() => [0, 1, 2].map((l) => probe(net, l, p.asked as Asked, p.n, p.seed)), [net, p.asked, p.n, p.seed]);
  const s = all[p.layer], far = Math.max(...s.test.map((t) => Math.abs(t.says)), 1.2);
  return (
    <Bench p={p}
      stage={
        <div className="grid items-start gap-5 md:grid-cols-2">
          <div><Small>200 new points. A lime ring marks those that the probe gets wrong</Small><Plot x={[-1.1, 1.1]} y={[-1.1, 1.1]} w={420} h={420} axes={false} label="Points and mistakes of the probe"><Points pts={s.test.map((t) => ({ x: t.at[0], y: t.at[1], c: t.y }))} r={4.5} ring={(_, i) => s.test[i].says > 0 !== !!s.test[i].y} /></Plot></div>
          <div className="space-y-5">
            <div><Small>What the probe reads: “no” should be left of the line, “yes” right of it</Small><Plot x={[-far, far]} y={[-1, 2]} w={420} h={150} axes={false} label="Value of the probe for each point"><Seg a={[0, -1]} b={[0, 2]} color={C.ink} dash="4 4" />{s.test.map((t, i) => <Dot key={i} x={t.says} y={t.y + ((i * 7) % 10) / 14 - 0.3} r={3.5} color={t.y ? C.pos : C.neg} opacity={0.75} />)}</Plot></div>
            <div><Small>Right on new points, by layer</Small><Odds items={all.map((a, l) => ({ name: l ? `Layer ${l}` : "The input", p: a.fresh, color: l === p.layer ? C.goal : C.soft }))} /></div>
          </div>
        </div>
      }
      readout={[{ label: "Right on its own points", value: pct(s.seen) }, { label: "Right on new points", value: pct(s.fresh), tone: "goal" }, { label: "Guessing", value: "50%", tone: "neg" }]}
      say={p.asked === "coin" ? "The coin is nowhere in the network. What the probe gets right on its own points is learned by heart." : s.fresh > 0.95 ? "It can be read from this layer with a straight line." : s.fresh > 0.75 ? "Part of it can be read here, but not all." : "A straight line cannot read it here."}
    >
      <Wide><Choice label="Question to the probe" value={p.asked} options={Object.entries(QUESTIONS_FOR_A_PROBE).map(([k, v]) => [k, v] as const)} onChange={(asked) => set({ asked })} /></Wide>
      <Choice label="Reads from" value={String(p.layer)} options={[["0", "The input"], ["1", "Layer 1"], ["2", "Layer 2"]]} onChange={(v) => set({ layer: +v })} />
      <Choice label="Points to learn from" value={String(p.n)} options={pick([20, 50, 200])} onChange={(v) => set({ n: +v })} />
      <Toggle label="The network has been trained" on={p.trained} onChange={(trained) => set({ trained })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Other points</LabButton>
    </Bench>
  );
}

/* ----------------------------------------------------------- model merging */
export function MergeLab() {
  const [p, set] = useParams({ together: false, halves: false, mix: 0.5, seed: 1 });
  const s = useMemo(() => {
    const { a, b } = twoModels(p.together, p.halves, p.seed);
    return { a, b, line: range(21).map((i) => hits(mixNets(a, b, i / 20), MOONS.test)), both: bothSay(a, b, MOONS.test) };
  }, [p.together, p.halves, p.seed]);
  const net = useMemo(() => mixNets(s.a, s.b, p.mix), [s, p.mix]), now = hits(net, MOONS.test);
  return (
    <Bench p={p}
      stage={
        <div className="grid items-start gap-5 md:grid-cols-2">
          <div><Small>The merged model. The colour is its answer at each place</Small><Plot x={[-1.1, 1.1]} y={[-1.1, 1.1]} w={420} h={420} axes={false} label="Answers of the merged model"><Field f={(x, y) => 2 * predict(net, [x, y]) - 1} /><Points pts={MOONS.test.slice(0, 150)} r={3.5} /></Plot></div>
          <div><Small>Right answers on the way from A to B</Small><Plot x={[0, 1]} y={[0.3, 1.02]} w={420} h={300} xLabel="share of B" label="Accuracy between the two models"><Curve pts={s.line.map((v, i) => [i / 20, v])} color={C.goal} width={3} /><Dot x={p.mix} y={now} r={7} color={C.pos} ring={C.bench} /><Note x={0.02} y={0.36}>A</Note><Note x={0.95} y={0.36}>B</Note></Plot></div>
        </div>
      }
      readout={[{ label: "Model A", value: pct(s.line[0]), tone: "neg" }, { label: "Model B", value: pct(s.line[20]), tone: "neg" }, { label: "Merged", value: pct(now), tone: "goal" }, { label: "Asking both", value: pct(s.both) }]}
      say={now < Math.min(s.line[0], s.line[20]) - 0.05 ? "Two good models, and their average is bad. Unit 1 of A and unit 1 of B have different jobs, so averaging them makes no sense." : now > Math.max(s.line[0], s.line[20]) + 0.005 ? "The merged model is better than either of the two. Each brings something that the other lacks." : p.mix === 0 || p.mix === 1 ? "This is one of the two models, unmixed." : "Every mixture works. Both models still speak the same language inside."}
    >
      <Wide><Choice label="The two models started" value={p.together ? "one" : "two"} options={[["two", "From different random weights"], ["one", "From the same model"]]} onChange={(v) => set({ together: v === "one" })} /></Wide>
      <Wide><Choice label="They learned from" value={p.halves ? "half" : "all"} options={[["all", "The same points"], ["half", "One side each"]]} onChange={(v) => set({ halves: v === "half" })} /></Wide>
      <Slider label="Share of model B" value={p.mix} min={0} max={1} step={0.05} show={(v) => pct(v)} onChange={(mix) => set({ mix })} />
      <LabButton onClick={() => set({ seed: (p.seed % 6) + 1 })}>Other starting weights</LabButton>
    </Bench>
  );
}

/* ----------------------------------------------------------------- minimax */
export function MinimaxLab() {
  const [p, set] = useParams({ depth: 3, skip: false, sorted: false, foe: "best" as string, seed: 1 });
  const ends = useMemo(() => { const e = gameTree(p.depth, p.seed); return p.sorted ? bestFirst(e) : e; }, [p.depth, p.seed, p.sorted]);
  const skip = p.skip && p.foe === "best", { root, looked } = workBack(ends, skip, p.foe as "best");
  const top = Math.max(...ends), W = 16;
  const spots: { x: number; d: number; k: Knot2; from?: [number, number]; path: boolean }[] = [];
  const walk = (k: Knot2, d: number, a: number, b: number, path: boolean, from?: [number, number]) => { const x = (a + b) / 2; spots.push({ x, d, k, from, path }); k.kids.forEach((q, i) => walk(q, d + 1, i ? x : a, i ? b : x, path && k.best === i && (p.foe === "best" || d % 2 === 0), [x, d])); };
  walk(root, 0, 0, W, true);
  const show = (v: number) => (Number.isNaN(v) ? "" : fmt(v, v % 1 ? 1 : 0));
  return (
    <Bench p={p}
      stage={
        <div><Small>Orange: you choose. Blue: the other player chooses. Below: your points at the end</Small>
          <Plot x={[0, W]} y={[-p.depth - 0.4, 0.4]} w={560} h={110 + p.depth * 62} axes={false} label="The tree of moves with its values">
            {spots.map((s, i) => s.from && <Seg key={i} a={[s.from[0], -s.from[1]]} b={[s.x, -s.d]} color={s.path ? C.goal : C.line} width={s.path ? 4 : 2} opacity={s.k.seen ? 1 : 0.5} />)}
            {spots.map((s, i) => { const c = s.k.leaf ? C.line : s.d % 2 ? C.neg : C.pos; return <g key={i} opacity={s.k.seen ? 1 : 0.35}><Dot x={s.x} y={-s.d} r={s.k.leaf && p.depth === 4 ? 14 : 18} color={s.k.leaf ? C.raise : C.deep} ring={s.k.leaf && s.path ? C.goal : c} /><Note x={s.x} y={-s.d} dy={5} anchor="middle" size={16}>{show(s.k.value)}</Note></g>; })}
          </Plot></div>
      }
      readout={[{ label: "Points you can count on", value: show(root.value), tone: "goal" }, { label: "Best move now", value: root.best ? "right" : "left", tone: "pos" }, { label: "Endings looked at", value: `${looked} of ${ends.length}`, tone: "neg" }]}
      say={p.foe === "random" ? "The other player tosses a coin, so a blue circle is worth the average of its two moves. These points come only on average." : skip && looked < ends.length ? `The result is the same, although ${ends.length - looked} endings were never looked at. They could not change the choice.` : skip ? "Here nothing could be skipped. Whether that works depends on the order." : `There may be ${top} points somewhere in the tree. But the other player will not let you have them if they can prevent it.`}
    >
      <Choice label="Moves to look ahead" value={String(p.depth)} options={pick([2, 3, 4])} onChange={(v) => set({ depth: +v })} />
      <Choice label="The other player" value={p.foe} options={[["best", "Plays perfectly"], ["random", "Tosses a coin"]]} onChange={(foe) => set({ foe })} />
      <Toggle label="Skip what cannot matter" on={p.skip} onChange={(v) => set({ skip: v })} />
      <Toggle label="Good moves first" on={p.sorted} onChange={(sorted) => set({ sorted })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Another game</LabButton>
    </Bench>
  );
}

/* -------------------------------------------------------- self-consistency */
const VOTES = [1, 3, 5, 7, 11, 15, 21, 31, 41];
export function VoteLab() {
  const [p, set] = useParams({ right: 0.6, votes: 5, wrongs: 5, trap: 0 });
  const line = useMemo(() => VOTES.map((votes) => askAgain({ right: p.right, votes, wrongs: p.wrongs, trap: p.trap }, 3000)), [p.right, p.wrongs, p.trap]);
  const one = (1 - p.trap) * p.right, now = line[VOTES.indexOf(p.votes)];
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 42]} y={[0, 1.02]} w={560} h={300} xLabel="answers per question" yLabel="right" label="Right answers by number of votes">
          {p.trap > 0 && <><Seg a={[0, 1 - p.trap]} b={[42, 1 - p.trap]} dash="5 5" color={C.pos} /><Note x={41} y={1 - p.trap} dy={-8} anchor="end" color={C.pos}>the rest is misunderstood every time</Note></>}
          <Curve pts={VOTES.map((v, i) => [v, line[i]])} color={C.goal} width={3} />
          {VOTES.map((v, i) => <Dot key={v} x={v} y={line[i]} r={v === p.votes ? 8 : 4} color={v === p.votes ? C.pos : C.goal} />)}
        </Plot>
      }
      readout={[{ label: "One answer is right", value: pct(one), tone: "neg" }, { label: "The vote is right", value: pct(now), tone: "goal" }, { label: "Cost", value: `${p.votes} ×`, tone: "pos" }]}
      say={p.votes === 1 ? "One answer, no vote." : now < one - 0.02 ? "The vote makes it worse. A wrong answer is the most common one, and voting picks what is common." : p.trap > 0 && now > (1 - p.trap) * 0.93 ? "The slips are gone. What is left are the questions that it misunderstands each time, and no vote finds those." : now - one > 0.05 ? "Slips differ from one answer to the next, and the right answer repeats. So it wins the vote." : "The vote helps only a little here."}
    >
      <Slider label="One answer is right, if understood" value={p.right} min={0.2} max={0.9} step={0.05} show={(v) => pct(v)} onChange={(right) => set({ right })} />
      <Choice label="Answers per question" value={String(p.votes)} options={pick([1, 3, 5, 11, 21, 41])} onChange={(v) => set({ votes: +v })} />
      <Choice label="Wrong answers it may give" value={String(p.wrongs)} options={[["1", "1 (yes or no)"], ["5", "5"], ["20", "20"]]} onChange={(v) => set({ wrongs: +v })} />
      <Slider label="Questions it always misunderstands" value={p.trap} min={0} max={0.5} step={0.05} show={(v) => pct(v)} onChange={(trap) => set({ trap })} />
    </Bench>
  );
}

/* ------------------------------------------------------ imitation learning */
export function ImitationLab() {
  const [p, set] = useParams({ shown: 120, rounds: 0, nudge: false, wind: 0.15, seed: 1 });
  const s = useMemo(() => schooling({ shown: p.shown, rounds: p.rounds, nudge: p.nudge, calm: 0.02, wind: p.wind }, p.seed), [p.shown, p.rounds, p.nudge, p.wind, p.seed]);
  const home = s.runs.filter((r) => !r.off).length;
  return (
    <Bench p={p}
      stage={
        <>
          <div><Small>The pupil drives 20 times, from left to right. A cross marks where it leaves the road</Small>
            <Plot x={[0, 122]} y={[-1.25, 1.25]} w={560} h={230} axes={false} label="Twenty drives of the pupil">
              <Seg a={[0, ROAD]} b={[122, ROAD]} color={C.ink} width={2} /><Seg a={[0, -ROAD]} b={[122, -ROAD]} color={C.ink} width={2} />
              {s.runs.map((r, i) => <g key={i}><Curve pts={r.path.map((y, t) => [t, y])} color={r.off ? C.pos : C.goal} width={1.5} opacity={0.6} />{r.off && <Note x={r.path.length - 1} y={r.path[r.path.length - 1]} anchor="middle" dy={5} color={C.pos} size={18}>×</Note>}</g>)}
            </Plot></div>
          <div><Small>The moments it has been shown: place on the road and direction</Small>
            <Plot x={[-1.1, 1.1]} y={[-1.2, 1.2]} w={560} h={210} xLabel="place on the road" yLabel="direction" label="States in the training data">{s.shown.map((q, i) => <Dot key={i} x={q.y} y={q.h} r={2.5} color={i < p.shown ? C.neg : C.pos} opacity={0.6} />)}</Plot></div>
        </>
      }
      readout={[{ label: "Drives that arrive", value: `${home} of 20`, tone: "goal" }, { label: "Steps on the road", value: `${fmt(mean(s.runs.map((r) => r.path.length - 1)), 0)} of 120` }, { label: "Moments shown", value: s.shown.length, tone: "neg" }]}
      say={home >= 19 ? (p.rounds ? "The orange moments are the ones that were missing: what to do when you are no longer in the middle." : p.nudge ? "The pushes led the teacher to the edge, so the pupil has seen how to come back." : "The wind is so weak that it never gets far from what it has seen.") : "The teacher stayed in the middle. So the pupil has never seen the edge, and does not know what to do there. Each small mistake leads to a stranger place."}
    >
      <Slider label="Wind" value={p.wind} min={0.02} max={0.2} step={0.01} show={(v) => fmt(v, 2)} onChange={(wind) => set({ wind })} />
      <Choice label="Moments shown by the teacher" value={String(p.shown)} options={pick([120, 600, 1200])} onChange={(v) => set({ shown: +v })} />
      <Choice label="Rounds in which the teacher corrects the pupil" value={String(p.rounds)} options={pick([0, 1, 2])} onChange={(v) => set({ rounds: +v })} />
      <Toggle label="Push the car while the teacher drives" on={p.nudge} onChange={(nudge) => set({ nudge })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Another day</LabButton>
    </Bench>
  );
}

/* ---------------------------------------------------------- roofline model */
const big = (v: number) => (v >= 1000 ? `${fmt(v / 1000, v >= 1e5 ? 0 : 1)} trillion` : `${fmt(v, v < 10 ? 1 : 0)} billion`);
export function RooflineLab() {
  const [p, set] = useParams({ job: "word" as string, batch: 1, peak: 1000, road: 3 });
  const s = roofline(p.job as Job, p.batch, p.peak * 1000, p.road * 1000), lg = Math.log10;
  const roof = (x: number) => lg(Math.min(p.peak * 1000, 10 ** x * p.road * 1000));
  const x = lg(s.per);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-1.5, 6.2]} y={[1.5, 6.8]} w={560} h={330} axes={false} label="The roofline of this chip">
          {range(7).map((i) => i % 2 === 0 && <Note key={i} x={i} y={1.62} anchor={i === 6 ? "end" : "middle"} color={C.soft}>{["1", "100", "10,000", "1 million"][i / 2]}</Note>)}
          <Note x={6.1} y={2.15} anchor="end" color={C.soft}>calculations per byte →</Note><Note x={-1.4} y={6.5} color={C.soft}>calculations per second ↑</Note>
          <Curve f={roof} color={C.ink} width={3.5} />
          <Seg a={[lg(s.corner), 1.9]} b={[lg(s.corner), roof(9)]} dash="4 5" /><Note x={lg(s.corner)} y={2.55} anchor="middle" color={C.soft}>corner {fmt(s.corner, 0)}</Note>
          <Seg a={[x, 1.9]} b={[x, lg(s.speed)]} color={C.pos} width={2.5} /><Dot x={x} y={lg(s.speed)} r={9} color={C.pos} ring={C.bench} />
        </Plot>
      }
      readout={[{ label: "Calculations per byte", value: s.per < 1 ? fmt(s.per, 2) : fmt(s.per, 0) }, { label: "Per second", value: big(s.speed), tone: "goal" }, { label: "Share of the chip in use", value: s.share < 0.001 ? "under 0.1%" : pct(s.share, s.share < 0.1 ? 1 : 0), tone: "pos" }]}
      say={s.waits ? "Under the slope: the multipliers wait for numbers. Only a faster memory, or more work per number, helps." : "Under the flat roof: memory keeps up, and the multipliers are the limit. Now a chip with more of them would help."}
    >
      <Wide><Choice label="Job" value={p.job} options={Object.entries(WORKLOADS).map(([k, j]) => [k, j.say] as const)} onChange={(job) => set({ job })} /></Wide>
      <Choice label="People served at once" value={String(p.batch)} options={pick([1, 8, 64, 512])} onChange={(v) => set({ batch: +v })} />
      <Choice label="Chip, calculations per second" value={String(p.peak)} options={[["500", "500 trillion"], ["1000", "1,000 trillion"], ["2000", "2,000 trillion"]]} onChange={(v) => set({ peak: +v })} />
      <Choice label="Memory per second" value={String(p.road)} options={[["1", "1 TB"], ["3", "3 TB"], ["6", "6 TB"]]} onChange={(v) => set({ road: +v })} />
    </Bench>
  );
}

/* --------------------------------------------------------------- bootstrap */
const bins = (v: number[], lo: number, hi: number, n = 40) => { const c = range(n).map(() => 0); v.forEach((q) => { const i = Math.floor(((q - lo) / (hi - lo)) * n); if (i >= 0 && i < n) c[i]++; }); return c.map((k) => k / v.length); };
export function BootstrapLab() {
  const [p, set] = useParams({ measure: "mean" as string, n: 50, times: 1000, seed: 3 });
  const { say, f } = MEASURES[p.measure as Measure];
  const s = useMemo(() => {
    const { f } = MEASURES[p.measure as Measure], xs = waits(p.n, rng(p.seed)), boot = bootstrap(xs, f, p.times, rng(p.seed + 6)), real = realSamples(p.n, f);
    return { xs, boot, real, range: inner95(boot), truth: inner95(real) };
  }, [p.measure, p.n, p.times, p.seed]);
  const hi = p.measure === "slow" ? 50 : 15, view = (v: number[], color: string, [a, b]: [number, number], label: string) => {
    const h = bins(v, 0, hi), top = Math.max(...h) * 1.15;
    return <Plot x={[0, hi]} y={[0, top]} w={560} h={130} axes={false} label={label}>{h.map((y, i) => <Bar key={i} x={((i + 0.5) * hi) / 40} width={(hi / 40) * 0.88} y={y} color={color} />)}<Seg a={[a, top * 0.02]} b={[Math.min(b, hi), top * 0.02]} color={C.ink} width={5} />{range(5).map((i) => <Note key={i} x={(i * hi) / 5} y={top} dy={12} dx={i ? 0 : 5} color={C.soft} size={12}>{fmt((i * hi) / 5, 0)}</Note>)}</Plot>;
  };
  const wide = (r: [number, number]) => `${fmt(r[0], 1)} to ${fmt(r[1], 1)}`, ratio = (s.range[1] - s.range[0]) / (s.truth[1] - s.truth[0]);
  return (
    <Bench p={p}
      stage={
        <>
          <div><Small>What you have: {p.n} waiting times. Each line is one person</Small><Plot x={[0, 30]} y={[0, 1]} w={560} h={50} axes={false} label="The sample">{s.xs.map((v, i) => <Seg key={i} a={[Math.min(v, 30), 0.1]} b={[Math.min(v, 30), 0.9]} color={C.neg} width={2} opacity={0.7} />)}</Plot></div>
          <div><Small>{say} of {fmt(p.times, 0)} new samples, drawn out of these {p.n}</Small>{view(s.boot, C.pos, s.range, "Bootstrap results")}</div>
          <div><Small>The truth, which you never see: 1,000 real samples of {p.n} people</Small>{view(s.real, C.soft, s.truth, "Results of real samples")}</div>
        </>
      }
      readout={[{ label: "In the sample", value: `${fmt(f(s.xs), 1)} min`, tone: "neg" }, { label: "Bootstrap range", value: wide(s.range), tone: "pos" }, { label: "Range of real samples", value: wide(s.truth), tone: "goal" }]}
      say={ratio < 0.5 ? "The bootstrap is far too sure of itself. It can only draw what is in the sample, and the longest waits are not." : ratio > 1.8 ? "This sample contains some unusually long waits, so the range comes out too wide." : "Without asking a single further person, you get a good idea of how far the result can move."}
    >
      <Wide><Choice label="What you want to know" value={p.measure} options={Object.entries(MEASURES).map(([k, m]) => [k, m.say] as const)} onChange={(measure) => set({ measure })} /></Wide>
      <Choice label="People asked" value={String(p.n)} options={pick([20, 50, 200])} onChange={(v) => set({ n: +v })} />
      <Choice label="New samples drawn" value={String(p.times)} options={pick([20, 200, 1000])} onChange={(v) => set({ times: +v })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Ask other people</LabButton>
    </Bench>
  );
}

/* ---------------------------------------------------- multiple comparisons */
export function ComparisonsLab() {
  const [p, set] = useParams({ ideas: 20, good: 0, rule: "each" as string, seed: 29 });
  const good = Math.min(p.good, p.ideas), ps = testIdeas(p.ideas, good, p.seed), f = findings(ps, p.rule as Rule);
  const many = useMemo(() => manyDays(p.ideas, good, p.rule as Rule), [p.ideas, good, p.rule]);
  const hit = f.slice(0, good).filter(Boolean).length, wrong = f.slice(good).filter(Boolean).length, dot = p.ideas > 40 ? 4 : 6;
  return (
    <Bench p={p}
      stage={
        <>
          <div><Small>Today&apos;s tests. Each dot is an idea. Far left: it hardly looks like luck. Filled dots count as found</Small>
            <Plot x={[-3.6, 0.1]} y={[0, 1]} w={560} h={170} axes={false} label="The p-value of each idea">
              <Seg a={[Math.log10(0.05), 0.12]} b={[Math.log10(0.05), 1]} dash="4 5" /><Note x={Math.log10(0.05)} y={0.02} anchor="middle" color={C.soft}>0.05</Note><Note x={-3.5} y={0.02} color={C.soft}>0.001 and less</Note><Note x={0} y={0.02} anchor="end" color={C.soft}>1</Note>
              {ps.map((v, i) => { const c = i < good ? C.goal : C.pos; return <Dot key={i} x={Math.max(-3.4, Math.log10(v))} y={0.22 + (((i * 37) % 20) / 20) * 0.7} r={dot} color={f[i] ? c : "transparent"} ring={c} />; })}
            </Plot><Small>Lime: the idea really helps. Orange: it does nothing</Small></div>
          <Odds items={[{ name: "Days with a false find", p: many.any, color: C.pos }, { name: "False among the finds", p: many.wrong, color: C.pos }, ...(good ? [{ name: "Good ideas found", p: many.found, color: C.goal }] : [])]} />
        </>
      }
      readout={[{ label: "Found today", value: hit + wrong }, { label: "False among them", value: wrong, tone: "pos" }, { label: "Days with a false find", value: pct(many.any), tone: "neg" }, ...(good ? [{ label: "Good ideas found", value: pct(many.found), tone: "goal" as const }] : [])]}
      say={p.rule === "each" ? (p.ideas === 1 ? "One question, and a risk of about 5%. That is what the limit was made for." : good ? "It finds most of the good ideas, and some that are nothing." : "No idea helps, but on many days one of them looks as if it did. Ask often enough and luck will say yes.") : p.rule === "bonferroni" ? "False finds are now rare, whatever the number of questions. The price: more good ideas are missed." : "It allows a few false finds, but only about 5% of all finds. So it misses fewer good ideas."}
    >
      <Choice label="Ideas tested" value={String(p.ideas)} options={pick([1, 5, 20, 100])} onChange={(v) => set({ ideas: +v })} />
      <Choice label="Of these, really good" value={String(p.good)} options={pick([0, 1, 5, 10])} onChange={(v) => set({ good: +v })} />
      <Wide><Choice label="It counts as found if p is" value={p.rule} options={[["each", "Below 5%"], ["bonferroni", "Below 5% ÷ ideas"], ["bh", "Small for its rank"]]} onChange={(rule) => set({ rule })} /></Wide>
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Another day</LabButton>
    </Bench>
  );
}
