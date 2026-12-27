"use client";

import { useMemo } from "react";
import { fmt } from "@/lib/utils";
import { areaUnder, bestTemperature, calibrationError, carryOut, chooseTool, DOCS, draftAhead, duel, duels, ERRANDS, errorsOf, examine, federate, forecasts, foundAt, halfWidth, LINKS, manyErrands, middleOf, pipeline, practise, prOf, publicScore, readTogether, recall, RECALL, reliability, REQUESTS, riders, RIVAL, rocOf, runErrands, says, serveBatch, SHOPS, splitModel, TALK, teamwork, tellsApart, town, TRIPS, visit, WAYS, type Grader, type Keep, type Label, type Link, type Order, type Planner, type Sum } from "../lib/practice";
import { mean, range, type Mat } from "../lib/ml";
import { Bench, C, Choice, Curve, Dot, HUES, LabButton, Note, Odds, Plot, Seg, Slider, Terminal, Toggle, Trend, useParams, Wide } from "./kit";

const pct = (v: number, d = 0) => `${fmt(v * 100, d)}%`;
const pick = (vs: (string | number)[]) => vs.map((v) => [String(v), String(v)] as const);

/** Rows of coloured squares: who works on what, step by step. -1 is idle. */
function Lanes({ m, label, name }: { m: Mat; label: string; name: string }) {
  const n = m[0].length, w = 560 / n, h = Math.min(26, 180 / m.length);
  return (
    <svg viewBox={`0 0 620 ${m.length * h + 4}`} role="img" aria-label={label} className="block h-auto w-full rounded-lg bg-bench-deep">
      {m.map((row, i) => <g key={i}><text x={52} y={i * h + h / 2 + 5} textAnchor="end" fontSize={12} fill={C.soft}>{name} {i + 1}</text>{row.map((v, t) => <rect key={t} x={58 + t * w} y={i * h + 2} width={Math.max(1, w - (n > 80 ? 0.3 : 1.5))} height={h - 3} fill={v < 0 ? C.raise : HUES[v % 6]} />)}</g>)}
    </svg>
  );
}

/* ------------------------------------------------------ checkable rewards */
export function CheckedPractice() {
  const [p, set] = useParams({ task: "middle" as string, check: "answer" as string, group: 8, train: 0 });
  const s = useMemo(() => practise({ task: p.task as Sum, check: p.check as "answer" | "stamp", group: p.group, steps: p.train }), [p.task, p.check, p.group, p.train]);
  const right = s.right[p.train], paid = s.paid[p.train];
  return (
    <Bench p={p}
      stage={
        <>
          <div><p className="mb-2 text-sm text-bench-soft">How often the model picks each way to answer</p><Odds items={WAYS.map((w, i) => ({ name: w.name, p: s.odds[i], color: w.stamp ? C.pos : i === 3 || i === 2 ? C.goal : C.neg }))} /></div>
          <Trend label="Right answers and rewarded answers during training" min={0} max={1} series={[{ v: s.paid, color: C.pos, name: "rewarded" }, { v: s.right, color: C.goal, name: "right" }]} xName="training steps" />
        </>
      }
      readout={[{ label: "Right answers", value: pct(right), tone: "goal" }, { label: "Rewarded answers", value: pct(paid), tone: "pos" }, { label: "Groups that taught nothing", value: p.train ? pct(s.silent) : "none yet" }]}
      say={!p.train ? "Before training. Move the slider for the training steps." : p.check === "stamp" && paid - right > 0.2 ? "The checker accepts any answer that says “checked”. The model has found that out, and stopped calculating." : s.silent > 0.7 ? "In most groups all answers got the same reward. Then nobody did better than the others, and there is nothing to learn." : "Ways that beat their group are picked more often. Nobody showed the model how to solve the task."}
    >
      <Wide><Choice label="The tasks are" value={p.task} options={[["easy", "Easy"], ["middle", "Just possible"], ["hard", "Far too hard"]]} onChange={(task) => set({ task })} /></Wide>
      <Wide><Choice label="The checker looks at" value={p.check} options={[["answer", "The result only"], ["stamp", "The result, or the word “checked”"]]} onChange={(check) => set({ check })} /></Wide>
      <Choice label="Answers per question" value={String(p.group)} options={pick([2, 4, 8, 16])} onChange={(v) => set({ group: +v })} />
      <Slider label="Training steps" min={0} max={100} step={5} value={p.train} onChange={(train) => set({ train })} />
    </Bench>
  );
}

/* ---------------------------------------------------------- two classifiers */
export function TwoCurves() {
  const [p, set] = useParams({ show: "roc" as string, allow: 0.1, rare: 0.5, gap: 1.4 });
  const a = { gap: p.gap, wide: 1 }, roc = p.show === "roc", both = [a, RIVAL], curves = both.map((s) => (roc ? rocOf(s) : prOf(s, p.rare)));
  const found = both.map((s) => foundAt(s, p.allow)), right = found.map((f) => (p.rare * f) / (p.rare * f + (1 - p.rare) * p.allow));
  const colors = [C.neg, C.pos], names = ["Model A", "Model B"];
  return (
    <Bench p={p}
      stage={
        <div className="mx-auto max-w-md"><Plot x={[0, 1]} y={[0, 1.04]} w={400} h={320} label={roc ? "ROC curves of two models" : "Precision and recall of two models"} xLabel={roc ? "healthy people alarmed" : "ill people found (recall)"} yLabel={roc ? "ill people found" : "alarms that are right (precision)"}>
          {roc && <Seg a={[0, 0]} b={[1, 1]} dash="4 4" />}
          {roc && <Seg a={[p.allow, 0]} b={[p.allow, 1]} color={C.goal} dash="4 4" />}
          {curves.map((c, i) => <Curve key={i} pts={c.filter(([, y]) => y > 0 || roc)} color={colors[i]} />)}
          {both.map((_, i) => <Dot key={i} x={roc ? p.allow : found[i]} y={roc ? found[i] : right[i]} color={colors[i]} ring={C.ink} />)}
          {names.map((n, i) => <Note key={n} x={roc ? 0.62 : 0.05} y={roc ? 0.24 - i * 0.09 : 0.2 - i * 0.09} color={colors[i]}>{n}</Note>)}
        </Plot></div>
      }
      readout={[{ label: "Area under ROC, A", value: fmt(areaUnder(rocOf(a)), 2), tone: "neg" }, { label: "Area under ROC, B", value: fmt(areaUnder(rocOf(RIVAL)), 2), tone: "pos" }, { label: "Ill people found, A", value: pct(found[0]), tone: "neg" }, { label: "Ill people found, B", value: pct(found[1]), tone: "pos" }, { label: "A's alarms that are right", value: pct(right[0]), tone: "neg" }, { label: "B's alarms that are right", value: pct(right[1]), tone: "pos" }]}
      say={roc ? "Each point of a curve is one cut-off. The dots show what both models find if this share of the healthy may be alarmed." : "The same models and the same cut-offs. This curve asks how many alarms are right, so it falls when ill people are rare."}
    >
      <Wide><Choice label="Curve" value={p.show} options={[["roc", "ROC"], ["pr", "Precision and recall"]]} onChange={(show) => set({ show })} /></Wide>
      <Slider label="Healthy people that may be alarmed" min={0.01} max={0.6} step={0.01} value={p.allow} show={(v) => pct(v)} onChange={(allow) => set({ allow })} />
      <Choice label="People who are ill" value={String(p.rare)} options={[["0.5", "50%"], ["0.1", "10%"], ["0.01", "1%"]]} onChange={(v) => set({ rare: +v })} />
      <Slider label="How well model A separates the groups" min={0} max={3} step={0.1} value={p.gap} onChange={(gap) => set({ gap })} />
    </Bench>
  );
}

/* --------------------------------------------------------- honest chances */
export function HonestChances() {
  const [p, set] = useParams({ over: 2.5, temp: 1, n: 5000 });
  const cases = useMemo(() => forecasts(p.n, 3), [p.n]), best = useMemo(() => bestTemperature(forecasts(p.n, 3), p.over), [p.n, p.over]);
  const bins = reliability(cases, p.over, p.temp), sure = mean(cases.map((c) => { const q = says(c.z, p.over, p.temp); return Math.max(q, 1 - q); })), right = mean(cases.map((c) => +(+(c.z > 0) === c.y)));
  return (
    <Bench p={p}
      stage={
        <div className="mx-auto max-w-md"><Plot x={[0, 1]} y={[0, 1.04]} w={400} h={320} label="What the model said against what came true" xLabel="the model said" yLabel="it came true">
          <Seg a={[0, 0]} b={[1, 1]} dash="4 4" />
          {bins.filter((b) => b.n).map((b, i) => <Seg key={`s${i}`} a={[b.said, b.said]} b={[b.said, b.came]} color={C.pos} width={2.5} />)}
          {bins.filter((b) => b.n).map((b, i) => <Dot key={i} x={b.said} y={b.came} r={3 + 9 * Math.sqrt(b.n / p.n)} color={C.goal} />)}
        </Plot></div>
      }
      readout={[{ label: "Calibration error", value: pct(calibrationError(bins), 1), tone: "pos" }, { label: "The model is sure, on average", value: pct(sure) }, { label: "It is right", value: pct(right), tone: "goal" }, { label: "Best temperature for these cases", value: fmt(best, 2), tone: "neg" }]}
      say={p.n < 500 ? "With so few cases, each group holds only a handful. The dots jump about even if the model is honest." : sure - right > 0.03 ? "The model is surer than it should be. Where it says 90%, it happens less often." : sure - right < -0.03 ? "The model is too shy. What it calls likely happens even more often." : "The dots lie close to the dashed line: what it says is about what comes true. It still makes the same mistakes as before."}
    >
      <Choice label="The model is" value={String(p.over)} options={[["2.5", "Too sure"], ["1", "Honest"], ["0.5", "Too shy"]]} onChange={(v) => set({ over: +v })} />
      <Choice label="Cases to check with" value={String(p.n)} options={[["50", "50"], ["500", "500"], ["5000", "5,000"]]} onChange={(v) => set({ n: +v })} />
      <Wide><Slider label="Temperature" min={0.25} max={4} step={0.05} value={p.temp} onChange={(temp) => set({ temp })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------- errors of numbers */
export function NumberErrors() {
  const [p, set] = useParams({ how: "line" as string, base: 10, slope: 4, late: 0 });
  const truth = TRIPS.map((t, i) => t[1] + (i === 5 ? p.late : 0)), guess = TRIPS.map(([km]) => (p.how === "line" ? p.base + p.slope * km : p.base)), e = errorsOf(truth, guess);
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 10]} y={[0, 100]} label="Deliveries: distance and minutes" xLabel="kilometres" yLabel="minutes">
          <Curve f={(x) => (p.how === "line" ? p.base + p.slope * x : p.base)} color={C.neg} />
          {TRIPS.map(([km], i) => <Seg key={`s${i}`} a={[km, truth[i]]} b={[km, guess[i]]} color={C.pos} width={2} />)}
          {TRIPS.map(([km], i) => <Dot key={i} x={km} y={truth[i]} color={C.goal} />)}
        </Plot>
      }
      readout={[{ label: "MAE", value: `${fmt(e.mae, 1)} min`, tone: "goal" }, { label: "RMSE", value: `${fmt(e.rmse, 1)} min`, tone: "pos" }, { label: "MAPE", value: pct(e.mape, 1) }, { label: "R²", value: fmt(e.r2, 2), tone: "neg" }]}
      say={p.how === "same" ? `The middle value is ${fmt(middleOf(truth), 0)} and the mean ${fmt(mean(truth), 1)}. The first gives the smallest MAE, the second the smallest RMSE.` : p.late ? "One single late delivery. The RMSE feels it far more than the MAE, because it squares each error." : "Orange lines are the errors. Every measure turns these eleven lengths into one number."}
    >
      <Wide><Choice label="The model says" value={p.how} options={[["line", "More minutes for more kilometres"], ["same", "The same for all"]]} onChange={(how) => set({ how })} /></Wide>
      <Slider label={p.how === "line" ? "Minutes at 0 km" : "Minutes for all"} min={0} max={60} step={1} value={p.base} onChange={(base) => set({ base })} />
      {p.how === "line" && <Slider label="Minutes per kilometre" min={0} max={8} step={0.5} value={p.slope} onChange={(slope) => set({ slope })} />}
      <Slider label="One driver gets lost, minutes more" min={0} max={60} step={5} value={p.late} onChange={(late) => set({ late })} />
    </Bench>
  );
}

/* ------------------------------------------------------------- the judges */
export function JudgeTwo() {
  const [p, set] = useParams({ n: 100, taste: 0, first: 0, order: "random" as string, seed: 1 });
  const j = { n: p.n, taste: p.taste, first: p.first, order: p.order as Order }, share = duel(j, p.seed), half = halfWidth(share, p.n);
  const all = useMemo(() => duels({ n: p.n, taste: p.taste, first: p.first, order: p.order as Order }), [p.n, p.taste, p.first, p.order]), names = mean(all.map((d) => (d > 0.5 ? 1 : d === 0.5 ? 0.5 : 0)));
  const clear = Math.abs(share - 0.5) > half;
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 1]} y={[0, 2]} h={150} axes={false} label="Share of the cases won by assistant A, with its uncertainty">
          <Seg a={[0.5, 0.2]} b={[0.5, 1.8]} dash="4 4" /><Seg a={[0, 0.5]} b={[1, 0.5]} />
          <Seg a={[Math.max(0, share - half), 1]} b={[Math.min(1, share + half), 1]} color={C.goal} width={8} opacity={0.5} /><Dot x={share} y={1} r={8} color={C.goal} />
          <Note x={0.02} y={0.5} dy={20} color={C.pos}>B wins</Note><Note x={0.98} y={0.5} dy={20} color={C.neg} anchor="end">A wins</Note><Note x={share} y={1} dy={-16} anchor="middle" color={C.goal}>{pct(share)}</Note>
        </Plot>
      }
      readout={[{ label: "Cases won by A", value: pct(share), tone: "goal" }, { label: "95% interval", value: `${pct(Math.max(0, share - half))} to ${pct(Math.min(1, share + half))}` }, { label: "Of 400 such tests, name A as the better one", value: pct(names), tone: names > 0.5 ? "neg" : "pos" }]}
      say={`Assistant A really is better, and B writes longer answers. ${!clear ? "The interval contains 50%, so this test alone does not settle it." : share > 0.5 ? "This test finds the better one." : "This test is sure, and wrong. The judge rewards something else than quality."}`}
    >
      <Choice label="Test cases" value={String(p.n)} options={pick([20, 100, 500])} onChange={(v) => set({ n: +v })} />
      <Slider label="How much the judge likes long answers" min={0} max={1.5} step={0.1} value={p.taste} onChange={(taste) => set({ taste })} />
      <Slider label="How much it prefers the first answer" min={0} max={1.5} step={0.1} value={p.first} onChange={(first) => set({ first })} />
      <Choice label="Which answer comes first" value={p.order} options={[["fixed", "Always B"], ["random", "By chance"], ["both", "Ask twice"]]} onChange={(order) => set({ order })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Repeat the test</LabButton>
    </Bench>
  );
}

/* ----------------------------------------------------------- a split model */
export function SplitModel() {
  const [p, set] = useParams({ how: "pipe" as string, gpus: 4, parts: 1, link: "server" as string });
  const pipe = p.how === "pipe", s = splitModel({ how: p.how as "pipe" | "tensor", gpus: p.gpus, parts: p.parts, link: p.link as Link });
  const board = pipe ? pipeline(p.gpus, p.parts) : range(p.gpus).map(() => range(24).map((t) => { const calc = Math.max(1, Math.round(s.busy * 6)); return t % 6 < calc ? Math.floor(t / 6) : -1; }));
  return (
    <Bench p={p}
      stage={<div><p className="mb-1 text-sm text-bench-soft">{pipe ? "Who works when: forwards, then backwards. Each colour is one part of the batch" : "Four layers one after the other. Each colour is one layer, dark is time for sending"}</p><Lanes m={board} name="GPU" label={pipe ? "Timetable of a pipeline" : "All GPUs work on the same layer at the same time"} /></div>}
      readout={[{ label: "Faster than one GPU", value: `${fmt(s.alone / s.step, 1)} times`, tone: "goal" }, { label: "Time spent calculating", value: pct(s.busy), tone: "neg" }, { label: "Memory per GPU", value: `${fmt(s.memory, 0)} GB` }, { label: "Sent by each GPU per step", value: `${fmt(s.sent / 1e9, 1)} GB`, tone: "pos" }]}
      say={pipe ? (p.parts === 1 ? "With the whole batch as one part, only one GPU works at a time. The others wait." : "While the second GPU works on the first part, the first GPU already takes the next one. Only the start and the end have gaps.") : s.busy < 0.2 ? "After every layer, all GPUs exchange their pieces. Over this link, they do hardly anything else." : "All GPUs work at the same moment, but they must exchange their pieces after every layer."}
    >
      <Wide><Choice label="Split the model" value={p.how} options={[["pipe", "Between layers (pipeline)"], ["tensor", "Inside each layer (tensor)"]]} onChange={(how) => set({ how })} /></Wide>
      <Choice label="GPUs" value={String(p.gpus)} options={pick([2, 4, 8])} onChange={(v) => set({ gpus: +v })} />
      {pipe && <Choice label="Parts of the batch" value={String(p.parts)} options={pick([1, 4, 16])} onChange={(v) => set({ parts: +v })} />}
      <Wide><Choice label="Connection" value={p.link} options={Object.entries(LINKS).map(([k, [name]]) => [k, name] as const)} onChange={(link) => set({ link })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------ learning in many places */
export function ManyClinics() {
  const [p, set] = useParams({ local: 1, alike: false, join: 10, noise: 0, rounds: 10 });
  const s = useMemo(() => federate({ local: p.local, alike: p.alike, join: p.join, noise: p.noise }, p.rounds), [p.local, p.alike, p.join, p.noise, p.rounds]);
  return (
    <Bench p={p}
      stage={
        <>
          <Trend label="Surprise of the shared model at new patients, by round" min={0.2} max={1.1} series={[{ v: s.losses, color: C.goal, name: "shared model" }, { v: s.losses.map(() => mean(s.alone.loss)), color: C.pos, name: "each clinic alone" }]} xName={`${p.rounds} rounds, surprise in bits (less is better)`} />
          <div><p className="mb-2 text-sm text-bench-soft">Right for new patients from everywhere</p><Odds items={[{ name: "Shared model", p: publicScore(s.model), color: C.goal, note: pct(publicScore(s.model), 1) }, ...s.alone.right.map((v, i) => ({ name: `Clinic ${i + 1} alone`, p: v, color: C.pos, note: pct(v, 1) }))]} /></div>
        </>
      }
      readout={[{ label: "Shared model, right", value: pct(publicScore(s.model), 1), tone: "goal" }, { label: "Clinics alone, on average", value: pct(mean(s.alone.right), 1), tone: "pos" }, { label: "Surprise of the shared model", value: `${fmt(s.losses[p.rounds], 2)} bits`, tone: "neg" }, { label: "Patient records sent", value: 0 }]}
      say={p.noise >= 1 ? "The noise hides what any single clinic sent, and it also shakes the model. More clinics would help: noise averages out." : p.alike ? "All clinics see similar patients, so each alone already does fairly well." : "Every clinic sees only its own kind of patient. Alone, it learns half the story. The average of all changes knows more."}
    >
      <Choice label="Learning steps in each clinic per round" value={String(p.local)} options={pick([1, 5, 20, 100])} onChange={(v) => set({ local: +v })} />
      <Slider label="Rounds" min={1} max={30} step={1} value={p.rounds} onChange={(rounds) => set({ rounds })} />
      <Toggle label="All clinics see similar patients" on={p.alike} onChange={(alike) => set({ alike })} />
      <Choice label="Clinics that take part in a round" value={String(p.join)} options={pick([2, 5, 10])} onChange={(v) => set({ join: +v })} />
      <Wide><Choice label="Noise added to every change" value={String(p.noise)} options={[["0", "None"], ["0.3", "Some"], ["1", "A lot"]]} onChange={(v) => set({ noise: +v })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------- riding together */
export function RideTogether() {
  const [p, set] = useParams({ open: false, places: 4, mixed: true, every: 2.4 });
  const list = riders(p.mixed, p.every), s = serveBatch(list, p.places, p.open);
  const wait = mean(s.start.map((t, i) => t - list[i].at));
  return (
    <Bench p={p}
      stage={<div><p className="mb-1 text-sm text-bench-soft">The first 72 steps. Each colour is one request, dark is an empty place</p><Lanes m={s.board.map((r) => r.slice(0, 72))} name="Place" label="Which request sits in which place, step by step" /></div>}
      readout={[{ label: "Places in use", value: pct(s.busy), tone: "goal" }, { label: "Average wait before the first word", value: `${fmt(wait, 1)} steps`, tone: "pos" }, { label: "All 60 requests done after", value: `${s.board[0].length} steps`, tone: "neg" }]}
      say={p.open ? "As soon as an answer is finished, the next request takes its place." : p.mixed ? "Everybody waits for the longest answer. Short ones are done early, and their places stay empty." : "All answers are equally long, so the whole batch ends together. Then a fixed batch wastes little."}
    >
      <Wide><Choice label="New requests may get in" value={p.open ? "open" : "fixed"} options={[["fixed", "When the whole batch is done"], ["open", "At every step"]]} onChange={(v) => set({ open: v === "open" })} /></Wide>
      <Choice label="Length of the answers" value={p.mixed ? "mixed" : "same"} options={[["mixed", "2 to 36 words"], ["same", "All 12 words"]]} onChange={(v) => set({ mixed: v === "mixed" })} />
      <Choice label="Places in the batch" value={String(p.places)} options={pick([2, 4, 8])} onChange={(v) => set({ places: +v })} />
      <Wide><Slider label="Steps between two requests, on average" min={0.5} max={6} step={0.1} value={p.every} onChange={(every) => set({ every })} /></Wide>
    </Bench>
  );
}

/* --------------------------------------------------------- drafting ahead */
export function DraftAhead() {
  const [p, set] = useParams({ k: 4, off: 0.2, cost: 0.05, rule: "exact" as string });
  const s = useMemo(() => draftAhead({ k: p.k, off: p.off, cost: p.cost, rule: p.rule as "exact" | "all" }), [p.k, p.off, p.cost, p.rule]);
  return (
    <Bench p={p}
      stage={<div><p className="mb-1 text-sm text-bench-soft">The first 60 words. <span className="text-goal">Green</span> came from the small model, <span className="text-pos">orange</span> from the large one</p><p className="rounded-lg bg-bench-deep p-3 leading-loose">{s.text.slice(0, 60).map((x, i) => <span key={i} className={x.by === "small" ? "text-goal" : "font-semibold text-pos"}>{x.w} </span>)}</p></div>}
      readout={[{ label: "Drafted words kept", value: pct(s.kept), tone: "goal" }, { label: "Words per pass of the large model", value: fmt(s.perPass, 1), tone: "pos" }, { label: "Speed, compared with the large model alone", value: `${fmt(s.faster, 1)} times`, tone: "goal" }, { label: "Chances differ from the large model by", value: pct(s.differs), tone: "neg" }]}
      say={p.rule === "all" ? "Fast, but now the small model writes the text. The large one only watches." : s.faster < 1 ? "Drafting costs more than it saves. The large model alone would be faster." : "One pass of the large model checks the whole draft. The words that come out have exactly the chances that the large model gives them."}
    >
      <Slider label="Words drafted ahead" min={1} max={10} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Choice label="The small model is" value={String(p.off)} options={[["0.05", "Very similar"], ["0.2", "Similar"], ["0.8", "Poor"]]} onChange={(v) => set({ off: +v })} />
      <Choice label="One drafted word costs" value={String(p.cost)} options={[["0.05", "5% of a pass"], ["0.3", "30% of a pass"]]} onChange={(v) => set({ cost: +v })} />
      <Choice label="Checking" value={p.rule} options={[["exact", "With the exact rule"], ["all", "Keep everything"]]} onChange={(rule) => set({ rule })} />
    </Bench>
  );
}

/* ---------------------------------------------------------- calling tools */
export function CallTools() {
  const [p, set] = useParams({ how: "short" as string, many: false, explain: false, ask: 0 });
  const o = { how: p.how as Label, many: p.many, explain: p.explain }, all = REQUESTS.map((w) => carryOut(w, o)), w = REQUESTS[p.ask], now = all[p.ask], c = chooseTool(w.say, o.how, o.many), top = Math.max(1e-9, ...c.score);
  const chosen = all.filter((x, i) => x.calls[0]?.tool === REQUESTS[i].tool).length;
  return (
    <Bench p={p}
      stage={
        <>
          <div><p className="mb-2 text-sm text-bench-soft">“{w.say}” How well each tool fits:</p><Odds max={top} items={c.tools.map((t, i) => ({ name: t.name, p: Math.max(0, c.score[i]), note: fmt(c.score[i], 1), color: i !== c.best ? C.line : t.name === w.tool ? C.goal : C.pos }))} /></div>
          <Terminal label="Calls and replies">{now.calls.length ? now.calls.map((x) => `call   ${x.tool}(${JSON.stringify(x.args)})\nreply  ${x.reply}`).join("\n") : "No tool fits. The model answers from memory."}</Terminal>
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">{all.map((x, i) => <button key={i} type="button" onClick={() => set({ ask: i })} aria-pressed={i === p.ask} aria-label={`Request ${i + 1}: ${x.right ? "done" : "failed"}`} className={`min-h-10 rounded-md border text-sm ${x.right ? "border-goal text-goal" : "border-pos text-pos"} ${i === p.ask ? "bg-bench-raise" : ""}`}>{i + 1}</button>)}</div>
        </>
      }
      readout={[{ label: "Right tool chosen", value: `${chosen} of ${all.length}`, tone: "neg" }, { label: "Request carried out", value: `${all.filter((x) => x.right).length} of ${all.length}`, tone: "goal" }, { label: "Calls in total", value: all.reduce((a, x) => a + x.calls.length, 0), tone: "pos" }]}
      say={!now.calls.length ? "No word of the request appears in any description, so no tool is found." : now.calls[0].tool !== w.tool ? "The wrong tool. Its description sounds as if it would fit." : now.right ? "The right tool with valid input." : "The right tool, but the input is not in the form that the program needs. “Error 400” does not tell the model what to change."}
    >
      <Wide><Choice label="What the model knows about each tool" value={p.how} options={[["name", "Only the name"], ["short", "One short line"], ["when", "And when to use it"]]} onChange={(how) => set({ how })} /></Wide>
      <Toggle label="Errors say what to change" on={p.explain} onChange={(explain) => set({ explain })} />
      <Toggle label="Add five similar tools" on={p.many} onChange={(many) => set({ many })} />
    </Bench>
  );
}

/* ------------------------------------------------------- one plug for all */
export function OnePlug() {
  const [p, set] = useParams({ apps: 4, tools: 6, shop: "library" as string, ask: "list" as string });
  const log = visit(p.shop, p.ask as "list" | "call" | "missing"), top = Math.max(p.apps * p.tools, p.apps + p.tools);
  return (
    <Bench p={p}
      stage={
        <>
          <Odds max={top} items={[{ name: "One adapter per pair", p: p.apps * p.tools, note: String(p.apps * p.tools), color: C.pos }, { name: "One protocol", p: p.apps + p.tools, note: String(p.apps + p.tools), color: C.goal }]} />
          {log.map((x, i) => <div key={i}><p className="mb-1 text-sm text-bench-soft">{x.from === "app" ? "The app asks" : `The server “${SHOPS[p.shop].title}” replies`}</p><Terminal label={x.from === "app" ? "Request" : "Reply"}>{JSON.stringify(x.m, null, 1)}</Terminal></div>)}
        </>
      }
      readout={[{ label: "Adapters, one per pair", value: p.apps * p.tools, tone: "pos" }, { label: "With a common protocol", value: p.apps + p.tools, tone: "goal" }]}
      say={p.ask === "list" ? "The app does not know this server. It asks what is on offer, and gets names, descriptions and the form of the input." : p.ask === "call" ? "The app calls the tool with its input. The answer comes back as text for the model to read." : "The input is missing. The reply is not a crash: it says what is wrong, so the model can try again."}
    >
      <Slider label="Apps with an assistant" min={1} max={10} step={1} value={p.apps} onChange={(apps) => set({ apps })} />
      <Slider label="Services to connect" min={1} max={20} step={1} value={p.tools} onChange={(tools) => set({ tools })} />
      <Choice label="Server" value={p.shop} options={[["library", "Library"], ["trains", "Trains"]]} onChange={(shop) => set({ shop })} />
      <Choice label="Message" value={p.ask} options={[["list", "What can you do?"], ["call", "Use a tool"], ["missing", "Forget the input"]]} onChange={(ask) => set({ ask })} />
    </Bench>
  );
}

/* -------------------------------------------------------------- planning */
export function Errands() {
  const [p, set] = useParams({ how: "step" as string, closed: 0, seed: 3 });
  const how = p.how as Planner, places = town(p.closed, p.seed), s = runErrands(places, how), many = useMemo(() => manyErrands(p.how as Planner, p.closed), [p.how, p.closed]);
  const path = [{ x: 4, y: 4 }, ...s.stops.map((x) => places[x.place])];
  return (
    <Bench p={p}
      stage={
        <Plot x={[-0.7, 8.9]} y={[-0.7, 8.9]} w={520} h={400} axes={false} label="A town with ten places and the way of the agent">
          {path.slice(1).map((b, i) => <Seg key={i} a={[path[i].x, path[i].y]} b={[b.x, b.y]} color={C.neg} width={2.5} arrow />)}
          <Dot x={4} y={4} r={7} color={C.ink} /><Note x={4} y={4} dx={10} dy={5} color={C.ink}>start</Note>
          {places.map((q, i) => { const stop = s.stops.filter((x) => x.place === i).at(-1), col = stop?.what === "got" ? C.goal : stop ? C.pos : C.soft; return <g key={i}><Dot x={q.x} y={q.y} r={5} color={col} /><Note x={q.x} y={q.y} dx={8} dy={i % 2 ? 14 : -6} color={col} size={12}>{ERRANDS[q.good] + (stop?.what === "closed" ? ", closed" : "")}</Note></g>; })}
        </Plot>
      }
      readout={[{ label: "This town", value: s.done ? `done, ${s.walked} streets` : "not finished", tone: s.done ? "goal" : "pos" }, { label: "Finished in 300 towns", value: pct(many.done), tone: "goal" }, { label: "Streets walked when finished", value: fmt(many.walked, 1), tone: "neg" }, { label: "Visits for nothing", value: fmt(many.wasted, 1), tone: "pos" }]}
      say={how === "step" ? "It always goes to the nearest place that has something it still needs. That money comes before cake it finds out at the counter." : how === "plan" ? (p.closed ? "It follows its plan to the end, whatever happens on the way. A closed shop is simply crossed off." : "It thinks first and finds the shortest order in which everything is possible.") : "It plans, and when a shop is closed, it plans again from where it stands."}
    >
      <Wide><Choice label="The agent" value={p.how} options={[["step", "Decides step by step"], ["plan", "Plans once"], ["again", "Plans, and plans again"]]} onChange={(v) => set({ how: v })} /></Wide>
      <Slider label="Chance that a place is closed" min={0} max={0.5} step={0.1} value={p.closed} show={(v) => pct(v)} onChange={(closed) => set({ closed })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Another town</LabButton>
    </Bench>
  );
}

/* ---------------------------------------------------------------- memory */
export function Remember() {
  const [p, set] = useParams({ keep: "none" as string, window: 10, replace: true, ask: 0 });
  const o = { keep: p.keep as Keep, window: p.window, replace: p.replace }, all = RECALL.map(([k, q]) => recall(k, q, o));
  return (
    <Bench p={p}
      stage={
        <>
          <div><p className="mb-1.5 text-sm text-bench-soft">The talk, 40 turns. Bright: a fact was said. Framed: still in the context</p>
            <div className="grid grid-cols-10 gap-1 sm:grid-cols-20">{TALK.map((t, i) => <span key={i} title={t.say} className={`h-6 rounded-sm border ${i >= 40 - p.window ? "border-goal" : "border-transparent"}`} style={{ background: t.about ? C.neg : C.raise }} />)}</div></div>
          <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">{RECALL.map(([, q], i) => <li key={q} className="flex justify-between gap-3"><span className="text-bench-soft">{q}</span><span className={`text-right ${all[i].right ? "text-goal" : "text-pos"}`}>{all[i].answer}</span></li>)}</ul>
        </>
      }
      readout={[{ label: "Right answers", value: `${all.filter((x) => x.right).length} of 10`, tone: "goal" }, { label: "Words read per question", value: fmt(mean(all.map((x) => x.words)), 0), tone: "pos" }]}
      say={p.keep === "none" ? (p.window === 40 ? "Everything is in the context. This works, and it costs the most: all is read again for each question." : "What has left the context is gone.") : p.keep === "summary" ? "The summary has room for four facts. Older ones fall out of it." : p.replace ? "Each fact is written down, and a new one replaces the old one. For a question, the two best notes are fetched." : "Old and new notes stand side by side. The search may bring back the old one."}
    >
      <Wide><Choice label="What happens with older turns" value={p.keep} options={[["none", "They are lost"], ["summary", "A short summary"], ["notes", "Notes that are searched"]]} onChange={(keep) => set({ keep })} /></Wide>
      <Choice label="Turns in the context" value={String(p.window)} options={[["5", "5"], ["10", "10"], ["40", "all 40"]]} onChange={(v) => set({ window: +v })} />
      {p.keep === "notes" && <Toggle label="A new fact replaces the old one" on={p.replace} onChange={(replace) => set({ replace })} />}
    </Bench>
  );
}

/* ------------------------------------------------------------------ teams */
export function Teamwork() {
  const [p, set] = useParams({ team: 1, linked: false, brief: false });
  const cost = readTogether(p.team), s = useMemo(() => teamwork({ team: p.team, linked: p.linked, brief: p.brief }), [p.team, p.linked, p.brief]);
  return (
    <Bench p={p}
      stage={
        <>
          <div className={`grid gap-2 ${p.team === 1 ? "" : "grid-cols-2 sm:grid-cols-3"}`}>{range(p.team).map((a) => <div key={a} className="rounded-lg border border-bench-line p-2 text-sm"><p className="mb-1 text-bench-soft">Agent {a + 1}</p><div className="flex flex-wrap gap-1">{range(DOCS / p.team).map((d) => <span key={d} className="rounded-sm px-1.5 py-0.5 text-bench" style={{ background: HUES[a % 6] }}>{a * (DOCS / p.team) + d + 1}</span>)}</div></div>)}</div>
          <Odds items={[{ name: "Something overlooked", p: s.missed, color: C.pos }, { name: "Parts do not fit", p: s.clash, color: C.pos }, { name: "Good result", p: s.good, color: C.goal }]} />
        </>
      }
      readout={[{ label: "Good result", value: pct(s.good), tone: "goal" }, { label: "Steps until done", value: cost.time, tone: "neg" }, { label: "Tokens read", value: `${cost.tokens},000`, tone: "pos" }]}
      say={p.team === 1 ? "One agent reads all twelve documents. Its context grows, it reads everything again at each step, and it overlooks more and more." : p.linked && !p.brief ? "The parts depend on each other, and each agent decided small things by itself. The parts do not fit together." : p.linked ? "The brief settles most questions beforehand. A few still slip through, and more agents mean more slips." : "Each agent reads a few documents with an empty head and reports the result."}
    >
      <Wide><Choice label="Agents" value={String(p.team)} options={pick([1, 2, 3, 6, 12])} onChange={(v) => set({ team: +v })} /></Wide>
      <Wide><Choice label="The work" value={p.linked ? "linked" : "separate"} options={[["separate", "Search in 12 documents"], ["linked", "Write 12 parts of one program"]]} onChange={(v) => set({ linked: v === "linked" })} /></Wide>
      <Toggle label="A shared brief settles the small decisions" on={p.brief} onChange={(brief) => set({ brief })} />
    </Bench>
  );
}

/* --------------------------------------------------------- testing agents */
export function TestAgent() {
  const [p, set] = useParams({ n: 20, k: 1, grader: "result" as string, seed: 4 });
  const o = { n: p.n, k: p.k, grader: p.grader as Grader }, a = examine({ ...o, better: false }, p.seed), b = examine({ ...o, better: true }, p.seed);
  const tells = useMemo(() => tellsApart({ n: p.n, k: p.k, grader: p.grader as Grader }), [p.n, p.k, p.grader]);
  return (
    <Bench p={p}
      stage={
        <>
          <Odds items={[{ name: "Old, in truth", p: a.truth, color: C.soft }, { name: "Old, measured", p: a.share, color: C.neg }, { name: "New, in truth", p: b.truth, color: C.soft }, { name: "New, measured", p: b.share, color: C.goal }]} />
          <div><p className="mb-1.5 text-sm text-bench-soft">The new version: one box per task, green if every run passed, orange if none did</p>
            <div className="grid grid-cols-10 gap-1 sm:grid-cols-20">{b.marks.map((m, i) => { const ok = m.filter(Boolean).length; return <span key={i} className={`rounded-sm border text-center text-xs leading-6 ${ok === m.length ? "border-goal text-goal" : ok ? "border-bench-line text-bench-soft" : "border-pos text-pos"}`}>{ok}/{m.length}</span>; })}</div></div>
        </>
      }
      readout={[{ label: "Old version passes", value: pct(a.share), tone: "neg" }, { label: "New version passes", value: pct(b.share), tone: "goal" }, { label: "New version passes every run", value: pct(b.always), tone: "pos" }, { label: "Of 300 such tests, rank the new one higher", value: pct(tells), tone: "goal" }]}
      say={p.grader === "says" ? "The agent nearly always says that it is done. This grader measures confidence, not work." : p.grader === "path" ? "Good runs fail because they took another way than the expected one." : p.n * p.k < 50 ? "So few runs that luck decides much of the result." : "Enough runs to see a real difference, and to see which tasks work only sometimes."}
    >
      <Choice label="Tasks" value={String(p.n)} options={pick([10, 20, 100])} onChange={(v) => set({ n: +v })} />
      <Choice label="Runs per task" value={String(p.k)} options={pick([1, 3, 5])} onChange={(v) => set({ k: +v })} />
      <Wide><Choice label="A run passes if" value={p.grader} options={[["result", "The result is really there"], ["says", "The agent says “done”"], ["path", "It took the expected steps"]]} onChange={(grader) => set({ grader })} /></Wide>
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Other tasks</LabButton>
    </Bench>
  );
}
