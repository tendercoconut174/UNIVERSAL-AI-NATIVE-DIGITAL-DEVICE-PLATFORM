"use client";

import { useMemo } from "react";
import { ArrowUp, Plus, X } from "lucide-react";
import { clamp, mean, pca, range, rng, std, transpose, type Mat, type Vec } from "@/domains/ai/lib/ml";
import { foresee, jepaStep, known, look, makeJepa, move, picture, readPlace, SIDE, type Rules } from "@/domains/ai/lib/jepa";
import { average, deliver, HOUSES, WIDTH, type Part, type Robot } from "@/domains/ai/lib/robot";
import { cn, fmt } from "@/lib/utils";
import { Bench, C, Choice, Dot, Handle, LabButton, Pixels, Plot, Seg, Slider, Toggle, Transport, Trend, useParams, useSim, useTicker } from "./kit";

const pct = (v: number) => `${fmt(v * 100, 0)}%`;

/* ---------------------------------------------------------------- JEPA lab */
const asGrid = (v: Vec): Mat => range(SIDE).map((i) => v.slice(i * SIDE, (i + 1) * SIDE));
/** Where the ball is, as a colour: left to right blue to orange, top to bottom dark to light. */
const colour = (x: number, y: number) => `color-mix(in oklab, color-mix(in oklab, ${C.pos} ${Math.round(((x - 1) / 7) * 100)}%, ${C.neg}), ${C.ink} ${Math.round(((y - 1) / 7) * 65)}%)`;
const LAST = 1500;
export function JepaLab() {
  const [p, set] = useParams({ goal: "summary" as string, dim: 4, slow: true, guard: true, told: true, flicker: 0.1, rate: -2.5, seed: 1, playing: false, x: 3, y: 3, dx: 2, dy: 2 });
  const rules: Rules = { goal: p.goal as Rules["goal"], dim: p.dim, slow: p.slow, guard: p.guard, told: p.told, flicker: p.flicker, lr: 10 ** p.rate };
  const [{ live: s }, step, restart] = useSim(JSON.stringify([rules, p.seed]), () => ({ live: { m: makeJepa(rules, p.seed), t: 0, loss: [] as number[] } }));
  const go = (most: number) => step(({ live: a }) => {
    const until = performance.now() + 25;
    const from = a.t;
    let sum = 0;
    do { sum += jepaStep(a.m, rules); a.t++; } while (a.t < LAST && a.t - from < most && performance.now() < until);
    a.loss = [...a.loss.slice(-399), sum / (a.t - from)];
    return { live: a };
  });
  useTicker(p.playing && s.t < LAST, () => go(10), 30);
  // Fresh pictures that were never trained on. Half of them fit the reading of the ball's place, the rest test it.
  const exam = useMemo(() => { const r = rng(9); const moves = range(300).map(() => move(r)); return { moves, at: moves.map((q) => [q.x, q.y]), to: moves.map((q) => [q.x + q.dx, q.y + q.dy]), before: moves.map((q) => picture(q.x, q.y, p.flicker, r)) }; }, [p.flicker]);
  const pixels = p.goal === "pixels";
  const Z = look(s.m.eye, exam.before);
  const T = pixels || !p.slow ? Z : look(s.m.slowEye, exam.before);
  const readZ = readPlace(Z.slice(0, 150), exam.at.slice(0, 150));
  const readT = readPlace(T.slice(0, 150), exam.at.slice(0, 150));
  const push = exam.moves.map((q) => (p.told ? [q.dx / 2, q.dy / 2] : [0, 0]));
  const ahead = pixels ? null : foresee(s.m, Z, push);
  const spread = mean(transpose(Z).map(std));
  const flat = spread < 0.15;
  const axes = pca(Z, 2);
  const seen = (z: Vec) => axes.axes.map((a) => a.reduce((t, v, i) => t + v * (z[i] - axes.mid[i]), 0));
  const dots = Z.slice(0, 220).map(seen);
  const lim = Math.max(0.5, ...dots.flat().map(Math.abs)) * 1.15;
  const [x2, y2] = [clamp(p.x + p.dx, 1, 8), clamp(p.y + p.dy, 1, 8)];
  const shot = useMemo(() => { const r = rng(77); return [picture(p.x, p.y, p.flicker, r), picture(x2, y2, p.flicker, r)]; }, [p.x, p.y, x2, y2, p.flicker]);
  const z = look(s.m.eye, [shot[0]])[0];
  const act = p.told ? [(x2 - p.x) / 2, (y2 - p.y) / 2] : [0, 0];
  const guess = foresee(s.m, [z], [act])[0];
  const truth = look(p.slow && !pixels ? s.m.slowEye : s.m.eye, [shot[1]])[0];
  const [from, to, really] = [seen(z), pixels ? null : seen(guess), seen(truth)];
  const place = pixels ? null : readT(guess);
  const knows = known(Z.slice(150), exam.at.slice(150), readZ);
  const foresees = ahead ? known(ahead.slice(150), exam.to.slice(150), readT) : 0;
  return (
    <Bench p={p} steps={s.t}
      stage={
        <div className="space-y-4">
          <Transport play="Train" playing={p.playing && s.t < LAST} disabled={s.t >= LAST} onPlay={(playing) => set({ playing })} onStep={() => go(1)} onReset={() => { restart(); set({ playing: false }); }} />
          <div className="grid gap-4 md:grid-cols-[1fr_1.5fr]">
            <div className="grid grid-cols-2 gap-3">
              <figure><Pixels m={asGrid(shot[0])} label="The picture before the push" /><figcaption className="mt-1.5 text-xs text-bench-soft">Before: all the model sees</figcaption></figure>
              <figure><Pixels m={asGrid(shot[1])} label="The picture after the push" /><figcaption className="mt-1.5 text-xs text-bench-soft">After: seen only by the target encoder</figcaption></figure>
              <div className="col-span-2"><Plot x={[0, 9]} y={[9, 0]} w={360} h={330} axes={false} label="The room from above. Drag the ball and where it is pushed to.">
                <Seg a={[p.x, p.y]} b={[x2, y2]} color={C.soft} arrow dash="4 4" />
                {place && !flat && s.t > 0 && <><Dot x={clamp(place[0], 0, 9)} y={clamp(place[1], 0, 9)} r={13} color="transparent" ring={C.goal} /><Dot x={clamp(place[0], 0, 9)} y={clamp(place[1], 0, 9)} r={3} color={C.goal} /></>}
                <Handle x={p.x} y={p.y} label="The ball" color={C.ink} onMove={(q) => set({ x: clamp(q.x, 1, 8), y: clamp(q.y, 1, 8) })} />
                <Handle x={x2} y={y2} label="Where it is pushed to" color={C.pos} onMove={(q) => set({ dx: clamp(clamp(q.x, 1, 8) - p.x, -2.5, 2.5), dy: clamp(clamp(q.y, 1, 8) - p.y, -2.5, 2.5) })} />
              </Plot><p className="mt-1.5 text-xs text-bench-soft">Drag the white ball or the orange target. Lime: where the prediction says it will be.</p></div>
            </div>
            <div>
              <Plot x={[-lim, lim]} y={[-lim, lim]} w={520} h={470} axes={false} label="Summaries of 220 pictures">
                {dots.map((d, i) => <Dot key={i} x={d[0]} y={d[1]} r={4.5} color={colour(exam.at[i][0], exam.at[i][1])} opacity={0.75} />)}
                {to && <Seg a={[from[0], from[1]]} b={[to[0], to[1]]} color={C.goal} width={3} arrow />}
                <Dot x={from[0]} y={from[1]} r={7} color={C.ink} ring={C.bench} /><Dot x={really[0]} y={really[1]} r={8} color="transparent" ring={C.pos} />
              </Plot>
              <p className="mt-1.5 text-xs text-bench-soft">Each dot is the summary ({p.dim} numbers{p.dim > 2 && ", drawn along the two directions that vary most"}) of one picture. Colour is the ball&apos;s true place, which the model is never told. Arrow: prediction. Orange ring: the truth.</p>
            </div>
          </div>
          <Trend series={[{ v: s.loss, color: C.pos }]} label="Prediction error during training" h={110} xName="prediction error while training" />
        </div>
      }
      readout={[{ label: "Training steps", value: s.t }, { label: "Prediction error", value: s.loss.length ? fmt(s.loss[s.loss.length - 1], 3) : "none yet", tone: "pos" }, { label: "Spread of the summaries", value: fmt(spread) }, { label: "Place of the ball readable", value: pct(knows), tone: "goal" }, { label: "Next place foreseen", value: pixels ? "only as pixels" : pct(foresees), tone: "goal" }]}
      say={s.t === 0 ? "Untrained. The summaries are whatever random weights make of the pictures." : flat && !pixels ? "Collapse. Every picture now gets the same summary. The prediction error is almost zero and the model knows nothing. That is why the error alone cannot tell you whether this works." : pixels ? "This version must paint the next picture. It learns too, but it is also graded on flicker that nobody can foresee, so its error cannot fall below that noise." : !p.told ? "The predictor is not told about the push. The best it can do is to bet on the middle of all the places the ball might go." : "Nobody told the model that there is a ball. If the colours sort themselves out, it has found out by itself what matters for predicting."}
    >
      <Choice label="What must be predicted?" value={p.goal} options={[["summary", "The summary (JEPA)"], ["pixels", "Every pixel"]]} onChange={(goal) => set({ goal })} />
      <Slider label="Numbers in a summary" min={2} max={8} step={1} value={p.dim} onChange={(dim) => set({ dim })} />
      <Toggle label="Target encoder is a slow copy" on={p.slow} onChange={(slow) => set({ slow })} />
      <Toggle label="Guard that keeps summaries apart" on={p.guard} onChange={(guard) => set({ guard })} />
      <Toggle label="Predictor is told about the push" on={p.told} onChange={(told) => set({ told })} />
      <Slider label="Flicker in the pictures" min={0} max={0.6} step={0.05} value={p.flicker} onChange={(flicker) => set({ flicker })} />
    </Bench>
  );
}

/* --------------------------------------------------------------- agent lab */
const PARTS: Record<Part, [string, string]> = { look: ["Look", "sees the squares around it"], remember: ["Remember", "adds what it sees to a map"], plan: ["Plan", "chooses a goal and a way"], act: ["Act", "takes one step"], check: ["Check", "compares where it is with where it meant to be"] };
export function AgentLab() {
  const [p, set] = useParams({ parts: "look,remember,plan,act,check" as string, planner: "search" as string, sight: 1, slip: 0, phone: false, house: "rooms" as string, luck: 1, at: 0, playing: false });
  const parts = p.parts ? (p.parts.split(",") as Part[]) : [];
  const robot: Robot = useMemo(() => ({ parts: p.parts ? (p.parts.split(",") as Part[]) : [], planner: p.planner as Robot["planner"], sight: p.sight, slip: p.slip, phone: p.phone }), [p.parts, p.planner, p.sight, p.slip, p.phone]);
  const run = useMemo(() => deliver(HOUSES[p.house], robot, rng(p.luck * 17)), [p.house, robot, p.luck]);
  const many = useMemo(() => { const r = rng(3); const all = range(60).map(() => deliver(HOUSES[p.house], robot, r)); const good = all.filter((q) => q.done); return { done: average(all.map((q) => +q.done)), cost: good.length ? average(good.map((q) => q.cost)) : null }; }, [p.house, robot]);
  const last = run.turns.length - 1;
  const at = Math.min(p.at, last);
  useTicker(p.playing && at < last, () => set({ at: at + 1 }), 6);
  const t = run.turns[at];
  const real = HOUSES[p.house].replace("S", ".");
  const edit = (next: Part[]) => set({ parts: next.join(","), at: 0, playing: false });
  const rows = real.length / WIDTH;
  const xy = (c: number) => [c % WIDTH, Math.floor(c / WIDTH)];
  const board = (cells: string, mind: boolean) => (
    <svg viewBox={`0 0 ${WIDTH} ${rows}`} role="img" aria-label={mind ? "The building as the robot believes it to be" : "The real building"} className="block w-full rounded-lg bg-bench-deep">
      {[...cells].map((c, i) => { const [x, y] = xy(i); const key = c === "K" && !(t.key && !mind); return <g key={i}><rect x={x + 0.04} y={y + 0.04} width={0.92} height={0.92} rx={0.1} fill={c === "#" ? C.soft : c === "?" ? C.deep : C.raise} stroke={c === "?" ? C.line : "none"} strokeWidth={0.03} />{(key || c === "D" || c === "P") && <text x={x + 0.5} y={y + 0.62} textAnchor="middle" fontSize={0.36} fontWeight={700} fill={c === "P" ? C.goal : C.pos}>{c === "K" ? "key" : c === "D" ? (t.key ? "open" : "door") : "box"}</text>}</g>; })}
      {mind && t.path.length > 0 && <path d={`M${xy(t.thinks).map((v) => v + 0.5).join(" ")}` + t.path.map((c) => `L${xy(c).map((v) => v + 0.5).join(" ")}`).join("")} fill="none" stroke={C.goal} strokeWidth={0.1} strokeDasharray="0.2 0.14" />}
      {(() => { const [x, y] = xy(mind ? t.thinks : t.at); return <circle cx={x + 0.5} cy={y + 0.5} r={0.24} fill={mind ? "none" : C.ink} stroke={mind ? C.ink : C.bench} strokeWidth={0.09} />; })()}
    </svg>
  );
  const lost = t.at !== t.thinks;
  return (
    <Bench p={p} steps={at + 1}
      stage={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2"><Transport play="Run" playing={p.playing && at < last} onPlay={(playing) => set(playing && at >= last ? { playing, at: 0 } : { playing })} onStep={() => set({ at: Math.min(last, at + 1) })} onReset={() => set({ at: 0, playing: false })} /><LabButton onClick={() => set({ luck: p.luck + 1, at: 0 })}>Another try</LabButton></div>
          <p className="rounded-lg bg-bench-raise p-3 text-sm">Task: <b>find the key, open the door, fetch the box.</b> At most 150 turns.</p>
          <div data-setting="Every turn" data-value={parts.map((q) => PARTS[q][0]).join(", ")}>
            <p className="mb-2 text-sm text-bench-soft">What the agent does in every turn, in this order</p>
            <ol className="space-y-1.5">
              {parts.map((q, i) => (
                <li key={q} className="grid grid-cols-[1.4rem_1fr_auto] items-center gap-2 rounded-lg bg-bench-deep py-1 pr-1 pl-3 text-sm">
                  <span className="text-bench-soft tabular-nums">{i + 1}</span><span><b>{PARTS[q][0]}</b> <span className="text-bench-soft">{PARTS[q][1]}</span></span>
                  <span className="flex"><button type="button" aria-label={`Move ${PARTS[q][0]} up`} disabled={i === 0} onClick={() => { const n = [...parts]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; edit(n); }} className="flex size-9 items-center justify-center rounded hover:bg-bench-raise disabled:opacity-30"><ArrowUp className="size-4" /></button><button type="button" aria-label={`Remove ${PARTS[q][0]}`} onClick={() => edit(parts.filter((x) => x !== q))} className="flex size-9 items-center justify-center rounded hover:bg-bench-raise"><X className="size-4" /></button></span>
                </li>
              ))}
            </ol>
            <div className="mt-2 flex flex-wrap gap-2">{(Object.keys(PARTS) as Part[]).filter((q) => !parts.includes(q)).map((q) => <LabButton key={q} onClick={() => edit([...parts, q])}><Plus /> {PARTS[q][0]}</LabButton>)}</div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <figure>{board(real, false)}<figcaption className="mt-1.5 text-xs text-bench-soft">The real building</figcaption></figure>
            <figure>{board(t.known, true)}<figcaption className={cn("mt-1.5 text-xs", lost ? "text-pos" : "text-bench-soft")}>{lost ? "What it believes. It is wrong about where it is." : "What it believes: its map, its place and its plan"}</figcaption></figure>
          </div>
          <div className="rounded-lg bg-bench-deep p-4 text-sm" aria-live="off">
            <p className="mb-2 text-bench-soft">Turn {t.turns} of {run.cost}</p>
            <ul className="min-h-32 space-y-1">{t.did.map((d, i) => <li key={i} className="grid grid-cols-[5.5rem_1fr] gap-2"><b>{d.part === "phone" ? "Phone" : PARTS[d.part][0]}</b><span>{d.says}</span></li>)}{!t.did.length && <li>It does nothing at all.</li>}</ul>
            <Slider label="Turn" min={0} max={Math.max(1, last)} step={1} value={at} show={() => String(t.turns)} onChange={(v) => set({ at: v, playing: false })} />
          </div>
        </div>
      }
      readout={[{ label: "This delivery", value: run.done ? `done in ${run.cost} turns` : "not delivered", tone: run.done ? "goal" : "pos" }, { label: "Delivered in 60 tries", value: pct(many.done), tone: "goal" }, { label: "Turns when it succeeds", value: many.cost === null ? "–" : fmt(many.cost, 0) }]}
      say={!parts.includes("act") ? "Without acting, nothing in the world ever changes." : !parts.includes("look") && !p.phone ? "It never looks, so it plans in the dark." : !parts.includes("plan") ? "Without a plan it takes a random step every time." : !parts.includes("remember") && !p.phone ? "It forgets everything outside its view. It keeps rediscovering the same rooms." : p.slip > 0 && !parts.includes("check") ? "It slips but never checks. From the first slip on, it lives on a map that no longer fits." : p.planner === "straight" ? "It always steps closer to what it wants. The first wall in between traps it." : "A complete loop. Each part covers for a weakness of the others. Take one away and see which."}
    >
      <Choice label="Building" value={p.house} options={[["rooms", "Four rooms"], ["open", "Open hall"], ["maze", "Maze"]]} onChange={(house) => set({ house, at: 0 })} />
      <Choice label="How it plans" value={p.planner} options={[["search", "Searches its map"], ["straight", "Straight at the goal"], ["wander", "Wanders"]]} onChange={(planner) => set({ planner, at: 0 })} />
      <Slider label="How far it sees" min={1} max={4} step={1} value={p.sight} show={(v) => `${v} square${v > 1 ? "s" : ""}`} onChange={(sight) => set({ sight, at: 0 })} />
      <Slider label="Chance to slip" min={0} max={0.5} step={0.05} value={p.slip} show={pct} onChange={(slip) => set({ slip, at: 0 })} />
      <Toggle label="Tool: phone the office for the floor plan (10 turns)" on={p.phone} onChange={(phone) => set({ phone, at: 0 })} />
    </Bench>
  );
}
