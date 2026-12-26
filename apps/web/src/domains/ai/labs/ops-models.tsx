"use client";

import { useMemo } from "react";
import { cn, fmt } from "@/lib/utils";
import { BATCHES, canaries, canary, drift, gate, JOBS, morning, night, nights, ORIGINAL, repeats, serveFeature, shopStory, type Batch, type Join, type Move, type Policy, type Service } from "../lib/ops";
import { Bench, C, Choice, Curve, Dot, Note, Plot, Seg, Slider, Toggle, Trend, useFrame, useParams, Wide } from "./kit";

const BAD = "#ff6b6b";
const pct = (v: number, d = 0) => `${(100 * v).toFixed(d)}%`;

/** Six checks between a file and the app that learns from it. */
export function DataChecks() {
  const [p, set] = useParams({ fault: "units" as string, tol: 3, gate: false });
  const m = useMemo(() => morning(p.fault as Batch, p.tol, p.gate), [p.fault, p.tol, p.gate]);
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <table className="w-full rounded-lg bg-bench-deep font-mono text-xs">
            <thead><tr className="text-left text-bench-soft"><th className="p-2 font-normal">order</th><th className="p-2 font-normal">km</th><th className="p-2 font-normal">min</th></tr></thead>
            <tbody>{m.rows.slice(0, 9).map((o) => <tr key={o.id} className="border-t border-bench-line"><td className="px-2 py-1">{o.id}</td><td className={cn("px-2 py-1", o.km === null ? "text-[#ff6b6b]" : o.km > 50 && "text-[#ff6b6b]")}>{o.km === null ? "empty" : o.km.toFixed(1)}</td><td className="px-2 py-1">{o.minutes.toFixed(0)}</td></tr>)}</tbody>
          </table>
          <ul className="space-y-1.5 text-sm">{m.checks.map((c) => <li key={c.name} className={cn("flex min-h-10 items-center gap-3 rounded-md border px-3", c.ok ? "border-bench-line" : "border-[#ff6b6b]")}><b className={c.ok ? "text-goal" : "text-[#ff6b6b]"}>{c.ok ? "✓" : "×"}</b><span className="flex-1">{c.name}</span><span className="text-xs text-bench-soft tabular-nums">{c.value}</span></li>)}</ul>
        </div>
      }
      readout={[{ label: "Checks that fail", value: m.failed, tone: m.failed ? "neg" : "goal" }, { label: "Forecast is off by", value: `${m.off.toFixed(1)} min`, tone: "pos" }, { label: "Alarms on 60 good days", value: m.falseAlarms }, { label: "Today's file", value: m.held ? "held back" : "used" }]}
      say={m.held ? "The file never reaches the app, which goes on with yesterday's. A bit old is better than wrong." : m.failed ? "The checks see it, but nothing acts on them. The app has already learned from this file." : p.fault === "none" ? "A normal day. The app learns the time per kilometre from this file." : "Nothing fails, and the app learns from a wrong file. The limits are too generous for this fault."}
    >
      <Wide><Choice label="What is wrong with today's file" value={p.fault as Batch} options={(Object.keys(BATCHES) as Batch[]).map((b) => [b, BATCHES[b]] as const)} onChange={(fault) => set({ fault })} /></Wide>
      <Slider label="Standard deviations allowed" min={1} max={6} step={0.5} value={p.tol} onChange={(tol) => set({ tol })} />
      <Toggle label="A failed check holds the file back" on={p.gate} onChange={(on) => set({ gate: on })} />
    </Bench>
  );
}

/** One night of jobs as bars, and what four hundred such nights add up to. */
export function Pipeline() {
  const [p, set] = useParams({ fail: 0.2, retries: 0, replace: false, night: 3 });
  const one = night(p, p.night);
  const all = useMemo(() => nights({ fail: p.fail, retries: p.retries, replace: p.replace }), [p.fail, p.retries, p.replace]);
  const [w, row] = [560, 34];
  const x = (t: number) => 70 + (Math.min(t, 330) / 330) * (w - 84);
  return (
    <Bench p={p}
      stage={
        <svg viewBox={`0 0 ${w} ${JOBS.length * row + 40}`} role="img" aria-label={`Night ${p.night}: ${one.done ? `finished after ${Math.round(one.end)} minutes` : "not finished"}`} className="block h-auto w-full rounded-lg bg-bench-deep">
          {[0, 1, 2, 3, 4, 5].map((h) => <g key={h}><line x1={x(h * 60)} x2={x(h * 60)} y1={8} y2={JOBS.length * row + 14} stroke={C.line} /><text x={x(h * 60)} y={JOBS.length * row + 31} textAnchor="middle" fontSize={11} fill={C.soft}>{h + 2}:00</text></g>)}
          <line x1={x(240)} x2={x(240)} y1={8} y2={JOBS.length * row + 14} stroke={C.neg} strokeWidth={2} strokeDasharray="5 4" />
          {JOBS.map(([name], i) => <text key={name} x={62} y={31 + i * row} textAnchor="end" fontSize={12.5} fill={C.ink}>{name}</text>)}
          {one.tries.map((t, i) => <rect key={i} x={x(t.from)} y={16 + t.job * row} width={Math.max(3, x(t.to) - x(t.from))} height={22} rx={3} fill={t.ok ? C.goal : BAD} />)}
        </svg>
      }
      readout={[{ label: "Nights that finish", value: pct(all.done), tone: "goal" }, { label: "Ready by 6:00", value: pct(all.onTime) }, { label: "Rows written twice, a night", value: Math.round(all.twice), tone: all.twice ? "neg" : "goal" }]}
      say={!one.done ? "This night stopped at a red bar, and everything after it is missing. Somebody finds out in the morning." : one.twice ? `This night finished, but ${one.twice} rows are in the table twice. Every total for today is too high.` : "Green all the way. The dashed line is six o'clock, when the first orders come in."}
    >
      <Slider label="A job fails" min={0} max={0.4} step={0.05} value={p.fail} show={(v) => pct(v)} onChange={(fail) => set({ fail })} />
      <Slider label="Further tries per job" min={0} max={5} step={1} value={p.retries} onChange={(retries) => set({ retries })} />
      <Toggle label="A job replaces its day instead of adding rows" on={p.replace} onChange={(replace) => set({ replace })} />
      <Slider label="Look at night" min={1} max={30} step={1} value={p.night} onChange={(n) => set({ night: n })} />
    </Bench>
  );
}

/** The late share of a shop, as it was at each order and as it looks today. */
export function FeatureTime() {
  const [p, set] = useParams({ join: "today" as string, service: "same" as string, shop: 6 });
  const r = useMemo(() => serveFeature(p.join as Join, p.service as Service), [p.join, p.service]);
  const rows = shopStory(p.shop);
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 72]} y={[0, 1]} h={270} label="Late share of one shop over time" xLabel="day" yLabel="late share the model is given">
          <Curve pts={rows.map((o) => [o.day, o.then])} color={C.goal} />
          <Curve pts={[[0, rows[0]?.today ?? 0], [70, rows[0]?.today ?? 0]]} color={C.neg} dash="6 5" />
          {rows.map((o, i) => <Dot key={i} x={o.day} y={p.join === "then" ? o.then : o.today} r={6} color={o.late ? C.pos : C.deep} ring={C.pos} />)}
          <Note x={70} y={rows[0]?.today ?? 0} dy={-8} anchor="end" color={C.neg}>known today</Note>
        </Plot>
      }
      readout={[{ label: "Right in the notebook", value: pct(r.offline, 1), tone: "pos" }, { label: "Right in the app", value: pct(r.live, 1), tone: "neg" }, { label: "Always “on time”", value: pct(r.always, 1) }]}
      say={p.service === "percent" ? "The model learned with 0.34 and is now given 34. It says “late” to nearly everything, and no error message appears." : p.join === "today" ? "Filled dots were late. Each order is given a number that already contains its own result, so the notebook looks better than life." : "Each order gets what was known at its time. The first ones know little. The notebook now promises what the app can keep."}
    >
      <Choice label="For training, a shop's late share is taken" value={p.join as Join} options={[["today", "as it is today"], ["then", "as it was then"]]} onChange={(join) => set({ join })} />
      <Choice label="The app gives the model" value={p.service as Service} options={[["same", "The same number"], ["percent", "A percentage"], ["stale", "30 days old"]]} onChange={(service) => set({ service })} />
      <Slider label="Shop shown" min={1} max={40} step={1} value={p.shop} onChange={(shop) => set({ shop })} />
    </Bench>
  );
}

const NOTES = [["data", "Which data"], ["code", "Which code"], ["settings", "Which settings"], ["seed", "Which random numbers"]] as const;
/** Twelve people train the same model from the same notes. */
export function Repeat() {
  const [p, set] = useParams({ data: false, code: false, settings: false, seed: false });
  const all = useMemo(() => repeats({ data: p.data, code: p.code, settings: p.settings, seed: p.seed }), [p.data, p.code, p.settings, p.seed]);
  const marks = new Set(all.map((x) => x.mark)).size;
  const [lo, hi] = [Math.min(...all.map((x) => x.right)), Math.max(...all.map((x) => x.right))];
  const same = all.filter((x) => x.mark === ORIGINAL.mark).length;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Plot x={[0.5, 0.95]} y={[0, 1]} h={130} label="Scores of twelve repetitions" xLabel="share of new points right">
            <Seg a={[ORIGINAL.right, 0]} b={[ORIGINAL.right, 1]} color={C.goal} width={2.5} />
            {all.map((x, i) => <Dot key={i} x={x.right} y={0.12 + (i % 6) * 0.15} r={6} color={x.mark === ORIGINAL.mark ? C.goal : C.pos} />)}
          </Plot>
          <ul className="grid grid-cols-3 gap-1.5 font-mono text-xs sm:grid-cols-6">{all.map((x, i) => <li key={i} className={cn("rounded px-2 py-1.5 text-center", x.mark === ORIGINAL.mark ? "bg-goal text-bench" : "bg-bench-raise")}>{x.mark}</li>)}</ul>
        </div>
      }
      readout={[{ label: "Different models", value: `${marks} of 12`, tone: marks > 1 ? "neg" : "goal" }, { label: "Same as the original", value: same, tone: "goal" }, { label: "Worst and best score", value: `${pct(lo)} to ${pct(hi)}` }]}
      say={marks === 1 ? "Twelve people, one model, down to the last digit. If a result changes now, something you wrote down has changed." : same ? "Some got lucky with what they had to guess. Luck is not a method." : "Each code is a fingerprint of all the weights. The green line is the model that runs in the app, and nobody can make it again."}
    >
      {NOTES.map(([id, name]) => <Toggle key={id} label={`${name}: written down`} on={p[id]} onChange={(on) => set({ [id]: on })} />)}
    </Bench>
  );
}

/** 400 candidate models before a gate. */
export function ReleaseGate() {
  const [p, set] = useParams({ n: 200, bar: 0, slice: false });
  const all = useMemo(() => gate(p), [p]);
  const good = (c: (typeof all)[number]) => c.gain > 0 && c.night > -10;
  return (
    <Bench p={p}
      stage={
        <Plot x={[-6, 6]} y={[-10, 10]} h={330} label="True and measured gain of 400 models" xLabel="true gain, in points" yLabel="gain in the test">
          <Seg a={[0, -10]} b={[0, 10]} />
          <Seg a={[-6, p.bar]} b={[6, p.bar]} color={C.goal} width={2.5} dash="6 5" />
          {all.map((c, i) => <Dot key={i} x={c.gain} y={c.seen} r={c.out ? 4.5 : 3.5} color={c.night < -10 ? BAD : c.gain > 0 ? C.pos : C.neg} opacity={c.out ? 1 : 0.35} />)}
        </Plot>
      }
      readout={[{ label: "Let out", value: all.filter((c) => c.out).length }, { label: "Worse than before, let out", value: all.filter((c) => c.out && c.gain < 0).length, tone: "neg" }, { label: "Broken at night, let out", value: all.filter((c) => c.out && c.night < -10).length }, { label: "Good, but held back", value: all.filter((c) => !c.out && good(c)).length, tone: "pos" }]}
      say={p.slice ? "Red models are 20 points worse at night. Now the night has to pass a test of its own." : "Bright dots are let out. Blue ones are worse than the model you have. Red ones are fine on average and break at night, which the average does not show."}
    >
      <Slider label="Examples in the test" min={200} max={5000} step={200} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="Must be better by" min={-1} max={3} step={0.5} value={p.bar} show={(v) => `${fmt(v, 1)} points`} onChange={(bar) => set({ bar })} />
      <Wide><Toggle label="Test night orders on their own" on={p.slice} onChange={(slice) => set({ slice })} /></Wide>
    </Bench>
  );
}

/** A new version for a few, compared with the old one minute by minute. */
export function Canary() {
  const [p, set] = useParams({ share: 0.05, fails: 0.1, strict: 4, run: 1 });
  const one = canary(p, p.run);
  const all = useMemo(() => canaries({ share: p.share, fails: p.fails, strict: p.strict }), [p.share, p.fails, p.strict]);
  const equal = p.fails <= 0.02;
  return (
    <Bench p={p}
      stage={<Trend series={[{ v: one.rows.map((r) => 100 * r.old), color: C.neg, name: "old version, % failed" }, { v: one.rows.map((r) => 100 * r.fresh), color: C.pos, name: "new version, % failed" }]} label="Failed orders so far, minute by minute" h={220} xName={one.stopped ? `stopped after ${one.stopped} min` : "2 hours, not stopped"} />}
      readout={[{ label: equal ? "Stopped without reason" : "Stopped in time", value: `${all.caught} of 100`, tone: equal ? "neg" : "goal" }, { label: "Usually after", value: all.caught ? `${all.minutes} min` : "–" }, { label: "Orders spoiled, on average", value: all.hurt.toFixed(1), tone: "neg" }]}
      say={equal ? "The new version is exactly as good as the old one. Whatever is stopped here is stopped by chance." : one.stopped ? "The difference became too large for chance, and the old version took over again." : "Two hours are over and nobody noticed. Next, this version would go to everybody."}
    >
      <Slider label="Share that gets the new version" min={0.01} max={0.5} step={0.01} value={p.share} show={(v) => pct(v)} onChange={(share) => set({ share })} />
      <Slider label="The new version fails for" min={0.02} max={0.5} step={0.02} value={p.fails} show={(v) => pct(v)} onChange={(fails) => set({ fails })} />
      <Slider label="Stop from this many standard errors" min={1.5} max={6} step={0.5} value={p.strict} onChange={(strict) => set({ strict })} />
      <Slider label="Look at release" min={1} max={20} step={1} value={p.run} onChange={(run) => set({ run })} />
    </Bench>
  );
}

function Weeks({ at, color }: { at: number[]; color: string }) {
  const { sx, sy, y } = useFrame();
  return <g>{at.map((t) => <path key={t} d={`M${sx(t)} ${sy(y[0]) - 2}l-5 -10h10z`} fill={color} />)}</g>;
}
/** Forty weeks in which the world, not the model, changes. */
export function DriftWatch() {
  const [p, set] = useParams({ move: "inputs" as string, speed: 1, policy: "never" as string, delay: 1 });
  const d = drift({ ...p, move: p.move as Move, policy: p.policy as Policy });
  const top = Math.max(6, ...d.error);
  const high = Math.max(...d.moved);
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3">
          <Plot x={[0, 39]} y={[0, top]} h={210} label="Error of the forecast, week by week" yLabel="error, minutes" xLabel="week"><Curve pts={d.error.map((e, t) => [t, e])} color={C.pos} /><Weeks at={d.retrained} color={C.goal} /></Plot>
          <Trend series={[{ v: d.moved.map((v) => Math.min(v, 1)), color: C.neg, name: "shift of the distances (PSI)" }, { v: d.moved.map(() => 0.2), color: C.soft }]} max={1} label="Shift of the inputs, week by week" h={110} />
        </div>
      }
      readout={[{ label: "Error since the change", value: `${d.after.toFixed(1)} min`, tone: "pos" }, { label: "Largest shift seen", value: high.toFixed(2), tone: "neg" }, { label: "Trained again", value: `${d.retrained.length} times`, tone: "goal" }]}
      say={p.move === "none" ? "Nothing changes, and the error stays. Training again only costs money." : p.policy === "never" ? (high > 0.2 ? "The distances leave the range the model knows. The shift can be seen at once, without knowing a single true time." : "The distances look as always, but the same distance now takes longer. Only the true times can show this.") : !d.retrained.length ? "The alarm you chose has not gone off once, so the old model is still in use." : "Green marks: trained again on the latest four weeks whose true times are known."}
    >
      <Choice label="From week 6 on" value={p.move as Move} options={[["none", "Nothing changes"], ["inputs", "Longer distances"], ["rule", "Slower roads"], ["both", "Both"]]} onChange={(move) => set({ move })} />
      <Choice label="Train again" value={p.policy as Policy} options={[["never", "Never"], ["calendar", "Every 8 weeks"], ["inputs", "When inputs shift"], ["error", "When the error grows"]]} onChange={(policy) => set({ policy })} />
      <Slider label="Size of the change" min={0.2} max={1.5} step={0.1} value={p.speed} onChange={(speed) => set({ speed })} />
      <Slider label="True times are known after" min={1} max={8} step={1} value={p.delay} show={(v) => `${v} ${v === 1 ? "week" : "weeks"}`} onChange={(delay) => set({ delay })} />
    </Bench>
  );
}
