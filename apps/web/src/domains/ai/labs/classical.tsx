"use client";

import { useMemo } from "react";
import { cn, fmt } from "@/lib/utils";
import { apply2, ARMS, askStep, backtest, bayes, bayesScore, between, binomial, boost, boostErrors, eigen2, factorise, FILMS, forecast, interval, MAILS, orders, practise, pValue, ratings, repeatTosses, tableScore, toss, wave, waveData, type Gaps, type Method, type Two } from "../lib/classical";
import { mean, range } from "../lib/ml";
import { Bar, Bench, C, Cells, Choice, Curve, Dot, Note, Odds, Plot, Seg, Slider, Toggle, Trend, useParams, Wide } from "./kit";

const pct = (v: number, d = 0) => `${(100 * v).toFixed(d)}%`;

const SHEETS = { stretch: [2, 1, 1, 2], fade: [0.9, 0.2, 0.2, 0.6], slant: [1, 1, 0, 1], turn: [0.8, -0.6, 0.6, 0.8] } satisfies Record<string, Two>;
/** One arrow, the same arrow after the matrix, and the directions that do not turn. */
export function Eigen() {
  const [p, set] = useParams({ m: "stretch" as string, angle: 100, times: 1 });
  const m = SHEETS[p.m as keyof typeof SHEETS] as Two;
  const own = eigen2(m);
  const start = [Math.cos((p.angle * Math.PI) / 180), Math.sin((p.angle * Math.PI) / 180)];
  const path = [start];
  for (let i = 0; i < p.times; i++) path.push(apply2(m, path[i]));
  const end = path[p.times], long = Math.hypot(...end), angle = (Math.atan2(end[1], end[0]) * 180) / Math.PI;
  // Long arrows are drawn shorter, all by the same factor.
  const zoom = Math.max(1, Math.max(...path.map((v) => Math.hypot(...v))) / 2.6);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-3, 3]} y={[-3, 3]} w={440} h={440} label="An arrow and what the matrix makes of it" className="mx-auto max-w-md">
          {own.map((e) => { const [x, y] = [Math.cos((e.angle * Math.PI) / 180), Math.sin((e.angle * Math.PI) / 180)]; return <Seg key={e.value} a={[-5 * x, -5 * y]} b={[5 * x, 5 * y]} color={C.goal} dash="6 6" />; })}
          {path.slice(1, -1).map((v, i) => <Seg key={i} a={[0, 0]} b={[v[0] / zoom, v[1] / zoom]} color={C.pos} arrow opacity={0.35} />)}
          <Seg a={[0, 0]} b={[start[0] / zoom, start[1] / zoom]} color={C.neg} width={3} arrow />
          <Seg a={[0, 0]} b={[end[0] / zoom, end[1] / zoom]} color={C.pos} width={3.5} arrow />
          <Note x={-2.9} y={2.65} color={C.neg}>before</Note><Note x={-2.9} y={2.3} color={C.pos}>after</Note>{own.length > 0 && <Note x={-2.9} y={1.95} color={C.goal}>directions that do not turn</Note>}
        </Plot>
      }
      readout={[{ label: "Turned by", value: `${fmt(between(p.angle, angle), 1)}°`, tone: "pos" }, { label: "Length afterwards", value: fmt(long) }, { label: "Eigenvalues", value: own.length ? own.map((e) => fmt(e.value)).join(" and ") : "none", tone: "goal" }, { label: "Away from the strongest direction", value: own.length ? `${fmt(between(own[0].angle, angle), 1)}°` : "–" }]}
      say={!own.length ? "This matrix turns every arrow, so there is no line to draw." : between(p.angle, angle) < 0.6 ? `This arrow keeps its line. It is only made ${fmt(long)} times as long.` : p.times > 3 ? "Whatever arrow you start with, repeating the matrix pulls it towards the strongest direction." : "The arrow turns. Look for an angle at which it does not."}
    >
      <Wide><Choice label="The matrix" value={p.m} options={[["stretch", "Stretches"], ["fade", "Shrinks"], ["slant", "Slants"], ["turn", "Turns"]]} onChange={(k) => set({ m: k })} /></Wide>
      <Slider label="Direction of the arrow" min={0} max={180} step={1} value={p.angle} show={(v) => `${v}°`} onChange={(v) => set({ angle: v })} />
      <Slider label="Apply the matrix" min={1} max={12} step={1} value={p.times} show={(v) => `${v} ×`} onChange={(times) => set({ times })} />
    </Bench>
  );
}

/** How well every possible coin explains what was seen. */
export function Estimate() {
  const [p, set] = useParams({ truth: 0.6, n: 20, seed: 1 });
  const k = toss(p.n, p.truth, p.seed), [lo, hi] = interval(p.n, k), chance = pValue(p.n, k);
  const all = useMemo(() => repeatTosses(p.n, p.truth), [p.n, p.truth]);
  const top = binomial(p.n, k, k / p.n);
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 1]} y={[0, 1.15]} h={290} label={`Likelihood after ${k} heads in ${p.n} tosses`} xLabel="chance of heads that the coin might have" yLabel="how well it explains the tosses">
          <Bar x={(lo + hi) / 2} width={hi - lo} y={1.15} color={C.goal} opacity={0.16} />
          <Curve f={(q) => binomial(p.n, k, q) / top} color={C.pos} n={240} />
          <Seg a={[k / p.n, 0]} b={[k / p.n, 1]} color={C.pos} dash="4 4" />
          <Seg a={[p.truth, 0]} b={[p.truth, 1.1]} color={C.neg} width={2.5} /><Note x={p.truth} y={1.07} dx={6} color={C.neg}>truth</Note>
        </Plot>
      }
      readout={[{ label: "Heads", value: `${k} of ${p.n}` }, { label: "Best guess", value: pct(k / p.n), tone: "pos" }, { label: "95% interval", value: `${pct(lo)} to ${pct(hi)}`, tone: "goal" }, { label: "A fair coin does this in", value: `${pct(chance, chance < 0.1 ? 1 : 0)} of cases` }, { label: "Intervals that hold the truth", value: pct(all.holds) }, { label: "Experiments that rule out a fair coin", value: pct(all.ruledOut) }]}
      say={chance < 0.05 ? "A fair coin would rarely be this uneven. By the usual rule of 5%, you no longer believe that it is fair." : "A fair coin does this often enough. That does not prove it fair. It means that these tosses cannot tell."}
    >
      <Slider label="True chance of heads" min={0.3} max={0.7} step={0.05} value={p.truth} onChange={(truth) => set({ truth })} />
      <Slider label="Tosses" min={10} max={500} step={10} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Repeat the experiment" min={1} max={30} step={1} value={p.seed} show={(v) => `no. ${v}`} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

const GAPS = [["zero", "Write 0"], ["middle", "Write the middle"], ["flag", "Middle, and say so"]] as const;
/** The same four hundred people, prepared in different ways for the same model. */
export function Features() {
  const [p, set] = useParams({ scale: false, onehot: false, gaps: "zero" as string });
  const r = useMemo(() => tableScore({ scale: p.scale, onehot: p.onehot, gaps: p.gaps as Gaps }), [p.scale, p.onehot, p.gaps]);
  const heads = ["age", "income", ...(p.gaps === "flag" ? ["no answer"] : []), ...(p.onehot ? ["Delhi", "Pune", "Kochi", "Surat"] : ["city"])];
  return (
    <Bench p={p}
      stage={
        <div className="overflow-x-auto rounded-lg bg-bench-deep p-2">
          <table className="w-full font-mono text-xs"><caption className="p-2 text-left font-sans text-sm text-bench-soft">Five of the 400 customers, as the model sees them</caption>
            <thead><tr>{heads.map((h) => <th key={h} className="p-2 text-right font-normal text-bench-soft">{h}</th>)}</tr></thead>
            <tbody>{r.shown.map((row, i) => <tr key={i} className="border-t border-bench-line">{row.map((v, j) => <td key={j} className={cn("p-2 text-right tabular-nums", v < 0 ? "text-neg" : "text-bench-ink")}>{p.scale ? v.toFixed(2) : v}</td>)}</tr>)}</tbody>
          </table>
        </div>
      }
      readout={[{ label: "Right on new customers", value: pct(r.right, 1), tone: "pos" }, { label: "Always the same answer", value: pct(r.always, 1) }, { label: "Inputs", value: r.inputs }]}
      say={!p.scale ? "Income is counted in tens of thousands and age in tens. One learning rate cannot suit both, and the model learns nothing." : !p.onehot ? "The model reads the city as an amount: Surat is four times Delhi. It can only learn “more city, more buying”, which is nonsense." : p.gaps === "flag" ? "Not answering is a hint in itself, and the model may now use it." : "Every column now says what it means. One thing is still hidden: who did not want to tell their income."}
    >
      <Toggle label="Bring all columns to one scale" on={p.scale} onChange={(scale) => set({ scale })} />
      <Toggle label="One column for each city" on={p.onehot} onChange={(onehot) => set({ onehot })} />
      <Wide><Choice label="If the income is missing" value={p.gaps} options={GAPS} onChange={(gaps) => set({ gaps })} /></Wide>
    </Bench>
  );
}

/** Every word pushes towards spam or away from it. */
export function SpamWords() {
  const [p, set] = useParams({ text: "free lunch today", add: 1 });
  const r = bayes(p.text, p.add);
  const top = Math.max(1, ...r.words.map((w) => (Number.isFinite(w.push) ? Math.abs(w.push) : 3)));
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <label className="block text-sm text-bench-soft">Message<input data-setting="Message" data-value={p.text} value={p.text} maxLength={80} spellCheck={false} onChange={(e) => set({ text: e.target.value })} className="mt-1.5 block w-full rounded-lg border border-bench-line bg-bench-deep px-3 py-2.5 text-base text-bench-ink" /></label>
          <ul className="space-y-1.5 rounded-lg bg-bench-deep p-3 text-sm">
            {r.words.map((w, i) => { const v = Number.isFinite(w.push) ? w.push : 3 * Math.sign(w.push || 0); return (
              <li key={i} className="grid grid-cols-[4.5rem_1fr_6.5rem] items-center gap-3"><b className="truncate">{w.word}</b><span className="relative h-4"><span className="absolute inset-y-0 left-1/2 w-px bg-bench-line" /><span className="absolute inset-y-0 rounded-sm" style={{ background: v >= 0 ? C.pos : C.neg, left: `${50 + Math.min(0, (v / top) * 50)}%`, width: `${Math.abs(v / top) * 50}%` }} /></span><span className="text-right text-xs text-bench-soft">spam {w.spam}, fine {w.ham}</span></li>
            ); })}
            {!r.words.length && <li className="text-bench-soft">None of these words was in the examples, so only the usual share of spam counts.</li>}
          </ul>
        </div>
      }
      readout={[{ label: "Chance of spam", value: Number.isNaN(r.p) ? "0 ÷ 0" : pct(r.p, 1), tone: r.p > 0.5 ? "pos" : "neg" }, { label: "Words it knows", value: r.words.length }, { label: "Right on messages it has not seen", value: pct(bayesScore(p.add)), tone: "goal" }]}
      say={p.add === 0 && r.words.some((w) => !w.spam || !w.ham) ? "One word that was never seen on one side makes that side impossible, whatever the other words say." : `Learned from ${MAILS.length} messages. Orange words push towards spam, blue ones away from it, and the pushes are added up.`}
    >
      <Wide><Choice label="Try a message" value={p.text} options={[["free lunch today", "free lunch today"], ["win money now", "win money now"], ["the meeting is free", "the meeting is free"]]} onChange={(text) => set({ text })} /></Wide>
      <Slider label="Counted extra for every word" min={0} max={5} step={0.1} value={p.add} onChange={(add) => set({ add })} />
    </Bench>
  );
}

const [KNOWN, FRESH] = [waveData(80, 0.35, 1), waveData(400, 0.35, 2)];
/** Small trees, added one after another, each trained on what is still wrong. */
export function Boosting() {
  const [p, set] = useParams({ trees: 1, rate: 0.1, depth: 1 });
  const m = useMemo(() => boost(KNOWN.xs, KNOWN.ys, 300, p.rate, p.depth), [p.rate, p.depth]);
  const [seen, fresh] = useMemo(() => [boostErrors(m, KNOWN.xs, KNOWN.ys), boostErrors(m, FRESH.xs, FRESH.ys)], [m]);
  const f = (x: number) => m.base + m.trees.slice(0, p.trees).reduce((s, t) => s + p.rate * askStep(t, x), 0);
  const best = fresh.indexOf(Math.min(...fresh));
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Plot x={[-2, 2]} y={[-2.2, 2.8]} h={270} label="Data and the sum of the trees"><Curve f={wave} color={C.soft} dash="5 5" />{KNOWN.xs.map((x, i) => <Dot key={i} x={x} y={KNOWN.ys[i]} r={3.5} color={C.neg} />)}<Curve f={f} n={400} color={C.pos} /></Plot>
          <Trend label="Typical miss after each tree" series={[{ v: seen, color: C.neg, name: "known points" }, { v: fresh, color: C.pos, name: "new points" }]} xName="300 trees" />
        </div>
      }
      readout={[{ label: "Miss on known points", value: fmt(seen[p.trees]), tone: "neg" }, { label: "Miss on new points", value: fmt(fresh[p.trees], 3), tone: "pos" }, { label: "Best number of trees", value: best, tone: "goal" }]}
      say={p.trees > best + 40 ? "The trees now learn the noise of these 80 points. The orange curve below has stopped falling." : p.trees < 10 ? "Each tree is only a few steps. It sees the distance between the points and the line, not the points themselves." : "The sum of many crude steps follows the dashed truth. The noise alone causes a miss of 0.35."}
    >
      <Slider label="Trees" min={0} max={300} step={1} value={p.trees} onChange={(trees) => set({ trees })} />
      <Slider label="Share of each tree that is used" min={0.02} max={1} step={0.02} value={p.rate} onChange={(rate) => set({ rate })} />
      <Slider label="Questions in a row" min={1} max={4} step={1} value={p.depth} onChange={(depth) => set({ depth })} />
    </Bench>
  );
}

const HOW = [["last", "As yesterday"], ["week", "As a week ago"], ["smooth", "Smoothed"], ["lines", "Trend and week"]] as const;
/** The last weeks of a series, hidden from the method that has to forecast them. */
export function Forecasting() {
  const [p, set] = useParams({ how: "last" as string, ahead: 14, alpha: 0.3, noise: 4 });
  const s = useMemo(() => orders(182, p.noise), [p.noise]);
  const cut = s.length - p.ahead;
  const guess = forecast(s.slice(0, cut), p.ahead, p.how as Method, p.alpha);
  const miss = useMemo(() => backtest(s, p.ahead, p.how as Method, p.alpha), [s, p.ahead, p.how, p.alpha]);
  const naive = useMemo(() => backtest(s, p.ahead, "week", 0.3), [s, p.ahead]);
  return (
    <Bench p={p}
      stage={
        <Plot x={[s.length - 70, s.length]} y={[80, 190]} h={280} label="Orders per day, with the forecast" xLabel="day" yLabel="orders">
          <Curve pts={s.slice(0, cut).map((v, i) => [i, v])} color={C.ink} width={2} />
          <Curve pts={range(p.ahead + 1).map((i) => [cut - 1 + i, s[cut - 1 + i]])} color={C.soft} dash="3 4" />
          <Curve pts={guess.map((v, i) => [cut + i, v])} color={C.pos} width={3} />
          <Seg a={[cut - 0.5, 80]} b={[cut - 0.5, 190]} color={C.goal} dash="6 4" /><Note x={cut - 0.5} y={184} dx={-6} anchor="end" color={C.goal}>today</Note>
        </Plot>
      }
      readout={[{ label: "Off by, on average", value: fmt(miss, 1), tone: "pos" }, { label: "“As a week ago” is off by", value: fmt(naive, 1) }, { label: "Compared with it", value: `${fmt(miss / naive)} ×`, tone: miss < naive ? "goal" : "neg" }]}
      say={miss > naive * 1.001 ? "Worse than copying last week. A method that cannot beat this is not worth running." : p.how === "week" ? "This is the one to beat. It costs nothing, and many clever models lose against it." : "Better than copying last week. The average comes from up to 20 days in the past, each time without looking ahead."}
    >
      <Wide><Choice label="Forecast" value={p.how} options={HOW} onChange={(how) => set({ how })} /></Wide>
      <Slider label="Days ahead" min={1} max={28} step={1} value={p.ahead} onChange={(ahead) => set({ ahead })} />
      <Slider label="Weight of the newest day" min={0.05} max={0.95} step={0.05} value={p.alpha} onChange={(alpha) => set({ alpha })} />
      <Slider label="Noise" min={1} max={12} step={1} value={p.noise} onChange={(noise) => set({ noise })} />
    </Bench>
  );
}

/** A table with holes, and the guesses that fill them. */
export function Recommend() {
  const [p, set] = useParams({ share: 0.5, factors: 1, keep: 0.05, view: "guess" as string });
  const d = useMemo(() => ratings(p.share), [p.share]);
  const r = useMemo(() => factorise(d, p.factors, p.keep), [d, p.factors, p.keep]);
  const m = p.view === "truth" ? d.full : p.view === "seen" ? d.full.map((row, i) => row.map((v, j) => (d.seen[i][j] ? v : 3))) : r.guess;
  return (
    <Bench p={p}
      stage={<div className="rounded-lg bg-bench-deep p-3"><Cells label="Ratings of 14 people for 8 films" m={m.map((row) => row.map((v) => v - 3))} max={2} show={false} size={34} rows={m.map((_, i) => `no. ${i + 1}`)} cols={FILMS} mark={(i, j) => d.seen[i][j]} /></div>}
      readout={[{ label: "Miss on known ratings", value: fmt(r.seen), tone: "neg" }, { label: "Miss on hidden ratings", value: fmt(r.hidden), tone: "pos" }, { label: "Guessing the film's average", value: fmt(r.plain) }, { label: "Known", value: `${d.seen.flat().filter(Boolean).length} of ${d.seen.flat().length}` }]}
      say={p.view === "seen" ? "Green frames are ratings that somebody gave. Orange is liked, blue disliked. All other cells are unknown." : p.factors === 0 ? "Without hidden numbers, everybody is offered the same popular films." : r.hidden > r.plain ? "There is too little to learn from. The average of the film is the better guess." : "The numbers were never told what a love story is. They found out from who likes what."}
    >
      <Wide><Choice label="Show" value={p.view} options={[["seen", "What is known"], ["guess", "What the model says"], ["truth", "What they really think"]]} onChange={(view) => set({ view })} /></Wide>
      <Slider label="Ratings that are known" min={0.15} max={0.85} step={0.05} value={p.share} show={(v) => pct(v)} onChange={(share) => set({ share })} />
      <Slider label="Hidden numbers per person and film" min={0} max={6} step={1} value={p.factors} onChange={(factors) => set({ factors })} />
      <Slider label="Penalty on large numbers" min={0} max={0.3} step={0.01} value={p.keep} onChange={(keep) => set({ keep })} />
    </Bench>
  );
}

/** Four buttons with unknown rewards, and a policy that learns by pressing them. */
export function Policy() {
  const [p, set] = useParams({ tries: 200, rate: 0.3, baseline: true, shift: 0 });
  const runs = useMemo(() => range(40).map((i) => practise({ tries: 600, rate: p.rate, baseline: p.baseline, shift: p.shift }, i + 1).best), [p.rate, p.baseline, p.shift]);
  const usual = range(601).map((t) => mean(runs.map((r) => r[t])));
  const one = practise({ tries: p.tries, rate: p.rate, baseline: p.baseline, shift: p.shift }, 1);
  const sure = mean(runs.map((r) => +(r[p.tries] > 0.9)));
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <Odds items={one.shares.map((v, i) => ({ name: `Button ${"ABCD"[i]}, pays ${fmt(ARMS[i] + p.shift, 1)}`, p: v, color: i === 2 ? C.goal : C.pos }))} />
          <Trend label="Chance of pressing the best button" max={1} series={[...runs.slice(0, 6).map((v) => ({ v: v.slice(0, Math.max(2, p.tries + 1)), color: C.line })), { v: usual.slice(0, Math.max(2, p.tries + 1)), color: C.goal, name: "best button, mean of 40 runs" }]} xName={`${p.tries} tries`} />
        </div>
      }
      readout={[{ label: "Presses the best button", value: pct(usual[p.tries]), tone: "goal" }, { label: "Runs that are nearly sure of it", value: pct(sure) }, { label: "Tries", value: p.tries }]}
      say={!p.baseline && p.shift > 1 ? "Every button pays well, so whatever is pressed first is made more likely. Most runs get stuck on a wrong one." : p.rate > 2 ? "One lucky press can now decide everything. Some runs stop exploring too early." : "The bars show one run, and the thin lines six. Nobody tells the program which button is best. It only feels how each press paid."}
    >
      <Slider label="Tries" min={0} max={600} step={10} value={p.tries} onChange={(tries) => set({ tries })} />
      <Slider label="Learning rate" min={0.05} max={5} step={0.05} value={p.rate} onChange={(rate) => set({ rate })} />
      <Toggle label="Compare with the usual reward" on={p.baseline} onChange={(baseline) => set({ baseline })} />
      <Slider label="Added to every reward" min={0} max={5} step={1} value={p.shift} onChange={(shift) => set({ shift })} />
    </Bench>
  );
}
