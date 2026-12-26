"use client";

import { useMemo } from "react";
import { clamp, mean, range, rng, softmax, type Mat } from "@/domains/ai/lib/ml";
import { answer, contest, copierStep, copyScore, cyclesFor, dreamStep, free, GOAL, headHabits, imagine, job, jobScore, learnerPass, LENGTH, LETTERS, lineOf, makeChip, makeCopier, makeDream, makeLearner, makeSparse, match, matches, middle, mixtures, over, PASSES, phrase, place, plan, rebuild, sparseStep, think, tick, truth, wakes, winner, working, world, type Board, type Copier, type Keep, type State } from "@/domains/ai/lib/research";
import { runGpt } from "@/domains/ai/lib/transformer";
import { cn, fmt } from "@/lib/utils";
import { Bar, Bench, C, Cells, Choice, Curve, Dot, Field, Handle, HUES, LabButton, Note, Odds, Plot, Points, Seg, Slider, Toggle, Transport, useParams, useSim, useTicker } from "./kit";

const pct = (v: number, d = 0) => `${fmt(v * 100, d)}%`;
/** Repeats a step until the time for one picture is used up, so that phones stay responsive. */
const forAWhile = (ms: number, more: (done: number) => boolean, step: () => void) => { const until = performance.now() + ms; for (let n = 0; more(n) && (!n || performance.now() < until); n++) step(); };

/* -------------------------------------------------- inside a transformer */
const COPY_LAST = 300;
const EXAM = (() => { const r = rng(5); return range(40).map(() => phrase(r)); })();
const measure = (c: Copier) => ({ at: c.t, good: copyScore(c.m, EXAM), habits: headHabits(c.m, EXAM) });
export function InsideAModel() {
  const [p, set] = useParams({ layers: 2, heads: 2, seed: 1, muted: "", at: 11, every: 6, playing: false });
  const [{ live: s }, step, restart] = useSim(`${p.layers}|${p.heads}|${p.seed}`, () => { const c = makeCopier(p.layers, p.heads, p.seed); return { live: { c, seen: measure(c) } }; });
  const go = (most: number) => step(({ live }) => { forAWhile(30, (n) => n < most && live.c.t < COPY_LAST, () => copierStep(live.c)); return { live: { c: live.c, seen: most === 1 || live.c.t >= COPY_LAST || live.c.t - live.seen.at >= 20 ? measure(live.c) : live.seen } }; });
  useTicker(p.playing && s.c.t < COPY_LAST, () => go(20));
  const muted = new Set(String(p.muted).split(",").filter(Boolean));
  const mute = (l: number, h: number) => muted.has(`${l + 1}.${h + 1}`);
  const flip = (k: string) => { const m = new Set(muted); if (!m.delete(k)) m.add(k); set({ muted: [...m].sort().join(",") }); };
  const text = useMemo(() => phrase(rng(21), p.every).ids, [p.every]);
  const { scores, looks } = runGpt(s.c.m, text.slice(0, -1), LENGTH - 1, mute);
  const at = Math.min(p.at, LENGTH - 2);
  const odds = softmax(Array.from(scores.v.subarray(at * scores.cols, (at + 1) * scores.cols)));
  const best = odds.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v).slice(0, 4);
  // While it trains, the measurements are taken every 20 steps, because they cost more than a step.
  const running = p.playing && s.c.t < COPY_LAST;
  const good = running && !muted.size ? s.seen.good : copyScore(s.c.m, EXAM, mute);
  const habits = running ? s.seen.habits : headHabits(s.c.m, EXAM);
  const finder = habits.reduce((a, b) => (b.after > a.after ? b : a));
  const known = at + 1 >= p.every;
  return (
    <Bench p={p} steps={s.c.t}
      stage={
        <div className="space-y-5">
          <Transport play="Train" playing={p.playing && s.c.t < COPY_LAST} disabled={s.c.t >= COPY_LAST} onPlay={(playing) => set({ playing })} onStep={() => go(1)} onReset={() => { restart(); set({ playing: false }); }} />
          <div className="space-y-1.5">
            <p className="mb-2 text-sm text-bench-soft">Tap a letter. The rows show what each head looks at from there.</p>
            <div className="grid grid-cols-[3.75rem_repeat(16,minmax(0,1fr))] items-center gap-0.5 sm:gap-1"><span className="text-sm text-bench-soft">text</span>{text.map((id, i) => <button key={i} type="button" disabled={i === LENGTH - 1} aria-pressed={i === at} aria-label={`Letter ${i + 1}: ${LETTERS[id]}`} onClick={() => set({ at: i })} className={cn("h-10 rounded font-mono font-semibold sm:text-lg", i === at ? "bg-goal text-bench" : i === at + 1 ? "border-2 border-dashed border-goal bg-bench-deep" : "bg-bench-raise")}>{LETTERS[id]}</button>)}</div>
            {looks.map((look, l) => look.shown.map((w, h) => {
              const k = `${l + 1}.${h + 1}`;
              const off = muted.has(k);
              return <div key={k} className="grid grid-cols-[3.75rem_repeat(16,minmax(0,1fr))] items-center gap-0.5 sm:gap-1"><button type="button" aria-pressed={off} aria-label={`${off ? "Switch on" : "Switch off"} head ${k}`} onClick={() => flip(k)} className={cn("min-h-9 rounded text-left text-sm font-semibold hover:underline", off && "text-bench-soft line-through")}>head {k}</button>{text.map((_, j) => { const v = j <= at && !off ? w[at * (LENGTH - 1) + j] : 0; return <span key={j} className="flex h-9 items-center justify-center rounded text-[0.65rem] tracking-tighter tabular-nums sm:text-xs" style={{ background: j <= at ? `color-mix(in oklab, ${C.pos} ${Math.round(v * 100)}%, ${C.deep})` : "transparent", color: v > 0.55 ? C.bench : C.ink }}>{v >= 0.1 && Math.round(v * 100)}</span>; })}</div>;
            }))}
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div><p className="mb-2 text-sm text-bench-soft">Its guess for the next letter{known ? `. Right: ${LETTERS[text[at + 1]]}` : ". This one cannot be known yet"}</p><Odds items={best.map((b) => ({ name: LETTERS[b.i], p: b.v, color: b.i === text[at + 1] && known ? C.goal : C.pos }))} /></div>
            <div><p className="mb-2 text-sm text-bench-soft">Habits over 40 texts: share of attention on…</p><table className="w-full text-sm"><thead><tr className="text-left text-bench-soft"><th className="pr-3 font-normal">head</th><th className="pr-3 font-normal">the letter before</th><th className="font-normal">what came next last time</th></tr></thead><tbody>{habits.map((q) => <tr key={`${q.layer}.${q.head}`} className="border-t border-bench-line"><td className="py-1.5 font-semibold">{q.layer + 1}.{q.head + 1}</td><td className="tabular-nums">{pct(q.before)}</td><td className="tabular-nums">{pct(q.after)}</td></tr>)}</tbody></table></div>
          </div>
        </div>
      }
      readout={[{ label: "Repetitions continued rightly", value: pct(good), tone: "goal" }, { label: "Training steps", value: s.c.t }, { label: "Best copying head", value: `${finder.layer + 1}.${finder.head + 1}, ${pct(finder.after)}`, tone: "pos" }]}
      say={s.c.t < 60 ? "Untrained, it guesses. Press Train." : muted.size ? `With ${[...muted].join(" and ")} switched off, it gets ${pct(good)} right. That is how you find out what a part is needed for.` : good > 0.9 ? "It copies. One head marks each letter with the letter before it, and a later head uses that mark to find where the same letter stood last time." : p.layers === 1 ? "With one layer no head can build on the work of another, and the trick stays out of reach." : "It is still learning which letters exist. The copying trick appears rather suddenly."}
    >
      <Choice label="Layers" value={String(p.layers)} options={[["1", "1"], ["2", "2"], ["3", "3"]]} onChange={(v) => set({ layers: +v, muted: "", playing: false })} />
      <Choice label="Heads per layer" value={String(p.heads)} options={[["1", "1"], ["2", "2"], ["4", "4"]]} onChange={(v) => set({ heads: +v, muted: "", playing: false })} />
      <Slider label="The text repeats after" value={p.every} min={4} max={8} step={1} show={(v) => `${v} letters`} onChange={(every) => set({ every })} />
      <Slider label="Starting weights" value={p.seed} min={1} max={6} step={1} show={(v) => `no. ${v}`} onChange={(seed) => set({ seed, playing: false })} />
    </Bench>
  );
}

/* --------------------------------------------------- sparse autoencoder */
const SPARSE_LAST = 3000;
export function SparseAutoencoder() {
  const [p, set] = useParams({ ideas: 5, busy: 0.1, units: 8, price: 0.35, seed: 2, x: 0.9, y: 0.3, playing: false });
  const data = useMemo(() => mixtures(p.ideas, p.busy, 2000, 1), [p.ideas, p.busy]);
  const [{ live: s }, step, restart] = useSim([p.ideas, p.busy, p.units, p.price, p.seed].join(), () => ({ live: { m: makeSparse(p.units, p.seed) } }));
  const go = (most: number) => step(({ live }) => { forAWhile(20, (n) => n < most && live.m.t < SPARSE_LAST, () => sparseStep(live.m, data.X, p.price)); return { live: { ...live } }; });
  useTicker(p.playing && s.m.t < SPARSE_LAST, () => go(40));
  const test = data.X.slice(0, 500);
  const active = test.map((x) => wakes(s.m, x));
  const lit = mean(active.map((a) => a.filter((v) => v > 0.02).length));
  const really = mean(data.on.slice(0, 500).map((a) => a.filter(Boolean).length));
  const miss = Math.sqrt(mean(test.map((x, i) => { const r = rebuild(s.m, active[i]); return (r[0] - x[0]) ** 2 + (r[1] - x[1]) ** 2; })));
  const found = matches(s.m, data);
  const clear = found.filter((f) => f.close > 0.97).length;
  const used = s.m.write.map((_, j) => active.some((a) => a[j] > 0.02));
  const probe = wakes(s.m, [p.x, p.y]);
  const back = rebuild(s.m, probe);
  const hue = (j: number) => HUES[j % HUES.length];
  return (
    <Bench p={p} steps={s.m.t}
      stage={
        <div className="grid items-start gap-5 md:grid-cols-[1.3fr_1fr]">
          <div className="space-y-3">
            <Plot x={[-1.6, 1.6]} y={[-1.4, 1.4]} w={520} h={455} axes={false} label="Two numbers inside a model, the hidden ideas and the arrows of the units">
              {data.X.slice(0, 400).map((x, i) => <Dot key={i} x={x[0]} y={x[1]} r={2.2} color={C.soft} opacity={0.55} />)}
              {data.dirs.map((d, i) => <g key={i}><Seg a={[0, 0]} b={[d[0] * 1.28, d[1] * 1.28]} dash="3 6" width={2} color={C.ink} opacity={0.6} /><Note x={d[0] * 1.4} y={d[1] * 1.3} anchor="middle" dy={4}>{String.fromCharCode(65 + i)}</Note></g>)}
              {s.m.write.map((w, j) => used[j] && <Seg key={j} a={[0, 0]} b={[w[0], w[1]]} color={hue(j)} width={3.5} arrow />)}
              <Handle x={p.x} y={p.y} label="Your probe" onMove={(q) => set({ x: clamp(q.x, -1.5, 1.5), y: clamp(q.y, -1.3, 1.3) })} />
            </Plot>
            <Transport play="Train" playing={p.playing && s.m.t < SPARSE_LAST} disabled={s.m.t >= SPARSE_LAST} onPlay={(playing) => set({ playing })} onStep={() => go(1)} onReset={() => { restart(); set({ playing: false }); }} />
          </div>
          <div><p className="mb-2 text-sm text-bench-soft">Units that wake for the lime point</p><Odds max={1.6} items={probe.map((v, j) => ({ name: `unit ${j + 1}`, p: v, note: used[j] ? fmt(v) : "asleep", color: hue(j) }))} /><p className="mt-3 text-sm text-bench-soft">Rebuilt from them: {fmt(back[0])}, {fmt(back[1])}. Really: {fmt(p.x)}, {fmt(p.y)}</p></div>
        </div>
      }
      readout={[{ label: "Ideas found", value: `${clear} of ${p.ideas}`, tone: "goal" }, { label: "Units awake per example", value: fmt(lit, 1), tone: "pos" }, { label: "Ideas really present", value: fmt(really, 1) }, { label: "Typical error", value: fmt(miss, 2), tone: "neg" }]}
      say={s.m.t === 0 ? "The dashed lines are the hidden ideas. The model behind the data mixes them into only two numbers. The units have to find them again." : clear === p.ideas ? "Every idea has a unit of its own. Move the lime point along a dashed line: one unit wakes and names it." : p.price < 0.05 ? "The rebuilding is nearly perfect, but the units mean nothing by themselves. Nobody asked them to be quiet." : p.units < p.ideas ? "There are fewer units than ideas, so some units have to serve two." : s.m.t < 1500 ? "The arrows are turning towards the dashed lines." : "Some ideas are still mixed up."}
    >
      <Slider label="Price for being awake" value={p.price} min={0} max={1.5} step={0.05} onChange={(price) => set({ price, playing: false })} />
      <Slider label="Units" value={p.units} min={2} max={12} step={1} onChange={(units) => set({ units, playing: false })} />
      <Slider label="Ideas squeezed into two numbers" value={p.ideas} min={3} max={8} step={1} onChange={(ideas) => set({ ideas, playing: false })} />
      <Slider label="How often each idea is present" value={p.busy} min={0.05} max={0.6} step={0.05} show={pct} onChange={(busy) => set({ busy, playing: false })} />
    </Bench>
  );
}

/* --------------------------------------------------- continual learning */
const JOBS = ["Job 1", "Job 2", "Job 3"];
export function ContinualLearning() {
  const [p, set] = useParams({ keep: "nothing" as string, memory: 20, hold: 3, seed: 1, playing: false });
  const how = { keep: p.keep as Keep, memory: p.memory, hold: 10 ** p.hold };
  const [{ live: s }, step, restart] = useSim([p.keep, p.keep === "replay" && p.memory, p.keep === "anchor" && p.hold, p.seed].join(), () => ({ live: { l: makeLearner(p.seed) } }));
  const go = (most: number) => step(({ live }) => { forAWhile(25, (n) => n < most && live.l.t < 3 * PASSES, () => learnerPass(live.l, how)); return { live: { ...live } }; });
  const done = s.l.t >= 3 * PASSES;
  useTicker(p.playing && !done, () => go(4));
  const now = Math.min(2, Math.floor(s.l.t / PASSES));
  const score = range(3).map((k) => jobScore(s.l.net, k));
  const pts = useMemo(() => range(3).map((k) => job(k, 120, k + 1)), []);
  return (
    <Bench p={p} steps={s.l.t}
      stage={
        <div className="space-y-4">
          <Transport play="Learn" playing={p.playing && !done} disabled={done} onPlay={(playing) => set({ playing })} onStep={() => go(1)} onReset={() => { restart(); set({ playing: false }); }} />
          <Plot x={[-1, 1]} y={[-1, 1]} w={840} h={330} axes={false} label="Three jobs side by side, and what the network answers everywhere">
            <Field f={(x, y) => 2 * answer(s.l.net, x, y) - 1} n={64} />
            {pts.map((q, k) => <Points key={k} pts={q} r={3.6} faint={k !== now || done} />)}
            {[-0.31, 0.31].map((x) => <Seg key={x} a={[x, -1]} b={[x, 1]} dash="4 6" color={C.ink} />)}
            {JOBS.map((n, k) => <Note key={n} x={-0.62 + 0.62 * k} y={0.9} anchor="middle" size={15} color={k === now && !done ? C.goal : C.ink}>{n}{k === now && !done && s.l.t > 0 ? ", learning" : ""}</Note>)}
          </Plot>
          <div className="grid gap-6 md:grid-cols-2">
            <div><p className="mb-2 text-sm text-bench-soft">Right answers on new points, now</p><Odds items={score.map((v, k) => ({ name: JOBS[k], p: v, color: k < now || done ? C.neg : C.pos }))} /></div>
            <div><p className="mb-2 text-sm text-bench-soft">The record: right answers after each job, in percent</p>{s.l.table.length ? <Cells m={s.l.table.map((r) => r.map((v) => v * 100))} max={130} digits={0} rows={s.l.table.map((_, i) => `after ${i + 1}`)} cols={JOBS} size={64} label="Accuracy on every job after each stage" color={(v) => `color-mix(in oklab, ${C.pos} ${Math.round(clamp((v - 50) * 2, 0, 100))}%, ${C.raise})`} /> : <p className="text-sm">Nothing learned yet.</p>}</div>
          </div>
        </div>
      }
      readout={[...score.map((v, k) => ({ label: JOBS[k], value: pct(v), tone: (k === now && !done ? "pos" : "neg") as "pos" | "neg" })), { label: "Average", value: pct(mean(score)), tone: "goal" }]}
      say={s.l.t === 0 ? "One network, three jobs, one after the other. While it learns a job, it does not see the others." : !done ? `It is learning job ${now + 1}. Watch the map of the earlier jobs.` : p.keep === "nothing" ? "The last job is learned, the first is largely gone. Nothing told the network that the old weights were still needed." : p.keep === "replay" ? `${p.memory} remembered points per job were enough to hold on to ${score.filter((v) => v > 0.8).length} of 3 jobs.` : p.hold > 2.5 ? "The first job is kept. But weights that must not move cannot learn much that is new." : "The springs are too weak to hold the first job."}
    >
      <Choice label="Protection against forgetting" value={p.keep} options={[["nothing", "None"], ["replay", "Rehearse old points"], ["anchor", "Hold important weights"]]} onChange={(keep) => set({ keep, playing: false })} />
      {p.keep === "replay" ? <Slider label="Points remembered per job" value={p.memory} min={1} max={60} step={1} onChange={(memory) => set({ memory, playing: false })} /> : p.keep === "anchor" ? <Slider label="Strength of the springs" value={p.hold} min={0} max={4} step={0.5} show={(v) => fmt(10 ** v, 0)} onChange={(hold) => set({ hold, playing: false })} /> : <Slider label="Starting weights" value={p.seed} min={1} max={6} step={1} show={(v) => `no. ${v}`} onChange={(seed) => set({ seed, playing: false })} />}
    </Bench>
  );
}

/* ------------------------------------------------------ planning by search */
const EMPTY: Board = range(9).map(() => 0);
const POSITIONS: Record<string, Board> = { empty: EMPTY, block: [-1, -1, 0, 0, 1, 0, 0, 0, 0], win: [1, 1, 0, -1, -1, 0, 0, 0, 0], trap: [-1, 0, 0, 0, 1, 0, 0, 0, -1] };
const MATCHES = 40;
export function Planning() {
  const [p, set] = useParams({ start: "empty" as string, games: 200, curious: 1, seed: 1, playing: false });
  const [g, step] = useSim(p.start, () => ({ b: POSITIONS[p.start] }));
  const [{ live: record }, count, clear] = useSim(`${p.games}|${p.curious}`, () => ({ live: { n: 0, held: 0 } }));
  // Your marks are noughts. The computer plays crosses and thinks whenever it is its turn.
  const turn = free(g.b).length % 2 === free(POSITIONS[p.start]).length % 2 ? 1 : -1;
  const end = over(g.b);
  const ideas = useMemo(() => (end || turn !== 1 ? [] : think(g.b, 1, p.games, p.curious, rng(p.seed))), [g.b, end, turn, p.games, p.curious, p.seed]);
  useTicker(p.playing && record.n < MATCHES, () => count(({ live: a }) => { forAWhile(25, () => a.n < MATCHES, () => { a.held += match(1, p.games, p.curious, 100 + a.n); a.n++; }); return { live: { ...a } }; }));
  const best = ideas[0];
  const line = lineOf(g.b);
  const all = Math.max(1, ideas.reduce((s, i) => s + i.n, 0));
  const real = best && truth(g.b, 1);
  const kept = best ? -truth(place(g.b, best.move, 1), -1) === real : true;
  const play = (i: number, who: number) => step((s) => ({ b: place(s.b, i, who) }));
  return (
    <Bench p={p} steps={record.n}
      stage={
        <div className="grid items-start gap-6 sm:grid-cols-2">
          <div>
            <div className="grid grid-cols-3 gap-2">{g.b.map((v, i) => {
              const idea = ideas.find((q) => q.move === i);
              return <button key={i} type="button" disabled={!!v || end || turn === 1} onClick={() => play(i, -1)} aria-label={`Square ${i + 1}: ${v === 1 ? "cross" : v ? "nought" : idea ? `computer considers it, ${Math.round((idea.n / all) * 100)}% of its attention` : "empty"}`} className={cn("relative flex aspect-square flex-col items-center justify-center rounded-lg bg-bench-deep", line?.includes(i) && "ring-3 ring-goal", !v && turn === -1 && !end && "hover:bg-bench-raise")}>
                {v ? <span className={cn("text-6xl font-bold", v === 1 ? "text-pos" : "text-neg")} aria-hidden>{v === 1 ? "×" : "○"}</span> : idea && <><span className="absolute inset-x-0 bottom-0 rounded-b-lg bg-pos/45" style={{ height: `${(idea.n / all) * 100}%` }} /><span className="relative text-lg font-bold tabular-nums">{pct(idea.n / all)}</span><span className="relative text-xs text-bench-soft tabular-nums">value {fmt(idea.value)}</span></>}
              </button>;
            })}</div>
            <div className="mt-4 flex flex-wrap gap-2"><LabButton primary disabled={end || turn !== 1} onClick={() => best && play(best.move, 1)}>Computer moves</LabButton><LabButton onClick={() => step(() => ({ b: POSITIONS[p.start] }))}>New game</LabButton></div>
            <p className="mt-3 min-h-12 text-lg" role="status">{end ? (winner(g.b) === 1 ? "The computer wins." : winner(g.b) ? "You win." : "A draw.") : turn === 1 ? `The computer thinks: ${p.games} games played in its head.` : "Your move. You are ○."}</p>
          </div>
          <div className="space-y-4"><div><p className="mb-2 text-sm text-bench-soft">Where the imagined games went</p>{ideas.length ? <Odds items={ideas.slice(0, 9).map((q) => ({ name: `square ${q.move + 1}`, p: q.n / all, note: `${q.n}` }))} /> : <p className="text-sm">It is not thinking now.</p>}</div>
            <div className="border-t border-bench-line pt-4"><p className="mb-2 text-sm text-bench-soft">How strong is it with these settings? {MATCHES} games against an opponent that never errs. The best possible result is a draw.</p><Transport play="Measure" playing={p.playing && record.n < MATCHES} disabled={record.n >= MATCHES} onPlay={(playing) => set({ playing })} onReset={() => { clear(); set({ playing: false }); }} /></div>
          </div>
        </div>
      }
      readout={[{ label: "Its choice", value: best ? `square ${best.move + 1}` : "–", tone: "pos" }, { label: "Does it keep the best result?", value: best ? (kept ? "yes" : "no") : "–", tone: kept ? "goal" : "neg" }, { label: "Games not lost", value: record.n ? `${record.held} of ${record.n}` : "–", tone: "goal" }]}
      say={p.games <= 9 ? "With so few imagined games it hardly sees beyond the next move." : p.curious < 0.2 ? "Without curiosity it sticks to the first move that went well, and never finds out that another is better." : p.curious > 2.5 ? "It is so curious that it wastes games on moves it already knows to be bad." : "It plays to the end in its head, at first at random. Moves that turn out well are looked at more often and more deeply."}
    >
      <Slider label="Games in its head per move" value={p.games} min={5} max={1500} step={5} onChange={(games) => set({ games, playing: false })} />
      <Slider label="Curiosity" value={p.curious} min={0} max={4} step={0.1} onChange={(curious) => set({ curious, playing: false })} />
      <Choice label="Position" value={p.start} options={[["empty", "Empty board"], ["block", "It must block"], ["win", "It can win"], ["trap", "A trap"]]} onChange={(start) => set({ start })} />
      <Slider label="Luck of the imagined games" value={p.seed} min={1} max={9} step={1} show={(v) => `no. ${v}`} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

/* ---------------------------------------------------------- world models */
const DREAM_LAST = 1500;
const HOME: State = [-0.75, -0.65, 0, 0];
const LIMIT = 60;
export function WorldModel() {
  const [p, set] = useParams({ tries: 600, ahead: 4, fan: 3, today: 3, real: false, seed: 1, playing: false });
  const [{ live: s }, step, restart] = useSim([p.tries, p.fan, p.seed].join(), () => ({ live: { d: makeDream(p.tries, p.fan, p.seed) } }));
  const [{ live: run }, move, again] = useSim([p.tries, p.ahead, p.fan, p.today, p.real, p.seed].join(), () => ({ live: { r: rng(p.seed + 50), path: [HOME] as State[], idea: null as ReturnType<typeof plan> | null } }));
  const trained = s.d.t >= DREAM_LAST;
  const at = run.path[run.path.length - 1];
  const there = Math.hypot(at[0] - GOAL[0], at[1] - GOAL[1]) < 0.12;
  const stop = there || run.path.length > LIMIT;
  const go = (most: number) => {
    if (!trained) return step(({ live }) => { forAWhile(20, (n) => n < most && live.d.t < DREAM_LAST, () => dreamStep(live.d)); return { live: { ...live } }; });
    move(({ live: a }) => {
      const here = a.path[a.path.length - 1];
      if (a.path.length > LIMIT || Math.hypot(here[0] - GOAL[0], here[1] - GOAL[1]) < 0.12) return;
      const idea = plan(p.real ? (q, u) => world(q, u, p.today) : (q, u) => imagine(s.d, q, u), here, p.ahead, 60, a.r);
      return { live: { ...a, idea, path: [...a.path, world(here, idea.push, p.today)] } };
    });
  };
  useTicker(p.playing && !stop, () => go(60), trained ? 8 : 30);
  // How far a dream of eight steps strays from what then really happens.
  const off = useMemo(() => {
    if (!trained) return NaN;
    const r = rng(4);
    return mean(range(100).map(() => { let a: State = [r() * 1.4 - 0.7, r() * 1.4 - 0.7, 0, 0]; let b = a; const t = r() * 2 * Math.PI; const u = [Math.cos(t), Math.sin(t)]; range(8).forEach(() => { a = world(a, u, p.today); b = imagine(s.d, b, u); }); return Math.hypot(a[0] - b[0], a[1] - b[1]); }));
  }, [trained, s.d, p.today]);
  const xy = (path: State[]) => path.map((q) => [q[0], q[1]] as [number, number]);
  return (
    <Bench p={p} steps={s.d.t + run.path.length - 1}
      stage={
        <div className="grid items-start gap-5 md:grid-cols-[1.35fr_1fr]">
          <div className="space-y-3">
            <Plot x={[-1.05, 1.05]} y={[-1.05, 1.05]} w={520} h={460} axes={false} label="The room from above with the puck, its goal and the plans it imagines">
              {range(9).map((i) => range(9).map((j) => { const [x, y] = [-0.8 + i * 0.2, -0.8 + j * 0.2]; const q = world([x, y, 0, 0], [0, 0], p.today); return <Seg key={`${i}.${j}`} a={[x, y]} b={[x + q[2] * 3, y + q[3] * 3]} color={C.neg} opacity={0.6} width={1.5} />; }))}
              {run.idea?.others.map((o, i) => <Curve key={i} pts={xy(o)} color={C.soft} width={1} opacity={0.5} />)}
              {run.idea && <Curve pts={xy(run.idea.path)} color={C.goal} width={3} dash="5 5" />}
              <Curve pts={xy(run.path)} color={C.pos} width={3} />
              <Dot x={GOAL[0]} y={GOAL[1]} r={26} color="transparent" ring={C.goal} /><Note x={GOAL[0]} y={GOAL[1]} anchor="middle" dy={4} color={C.goal}>goal</Note>
              <Dot x={at[0]} y={at[1]} r={10} color={C.pos} ring={C.bench} />
            </Plot>
            <p className="text-xs text-bench-soft">Orange: the real path. Grey: plans it imagines. Lime dashes: the best one. Blue: the draught in the room, which it is never told about.</p>
          </div>
          <div className="space-y-4">
            <Transport play={trained ? "Drive" : "Learn, then drive"} playing={p.playing && !stop} disabled={stop} onPlay={(playing) => set({ playing })} onStep={() => go(1)} onReset={() => { restart(); again(); set({ playing: false }); }} />
            <ol className="space-y-3 text-sm leading-relaxed"><li className={cn(s.d.t > 0 && "text-bench-soft")}><b>1. Try things out.</b> {p.tries} random pushes in the real room.</li><li className={cn(trained && "text-bench-soft")}><b>2. Learn a model of the room.</b> A small network predicts how each push changes the speed. {pct(s.d.t / DREAM_LAST)} done.</li><li><b>3. Plan inside the model.</b> Before every step it imagines 60 plans, takes the first push of the best one, looks again and plans anew.</li></ol>
          </div>
        </div>
      }
      readout={[{ label: "Moves so far", value: run.path.length - 1, tone: "pos" }, { label: "Reached the goal?", value: there ? "yes" : stop ? "no" : "–", tone: "goal" }, { label: "Dream off after 8 steps", value: Number.isNaN(off) ? "–" : fmt(off), tone: "neg" }]}
      say={!trained ? "It does not know the room yet." : there ? `It arrived after ${run.path.length - 1} moves, ${p.real ? "planning with the true laws of the room" : "guided only by its own model of the room"}.` : stop ? "It gave up after 60 moves. Its plans end well in the dream, but not in the room." : p.fan !== p.today ? "The draught has changed since it learned. Its dreams are out of date." : "Ready to drive."}
    >
      <Slider label="Pushes to learn from" value={p.tries} min={20} max={1000} step={20} onChange={(tries) => set({ tries, playing: false })} />
      <Slider label="Steps it thinks ahead" value={p.ahead} min={1} max={30} step={1} onChange={(ahead) => set({ ahead, playing: false })} />
      <Slider label="Draught while it learned" value={p.fan} min={0} max={4} step={0.5} onChange={(fan) => set({ fan, playing: false })} />
      <Slider label="Draught today" value={p.today} min={0} max={4} step={0.5} onChange={(today) => set({ today, playing: false })} />
      <Toggle label="Let it plan with the true laws instead" on={p.real} onChange={(real) => set({ real, playing: false })} />
    </Bench>
  );
}

/* ------------------------------------------------------------- AI chips */
export function ChipLab() {
  const [p, set] = useParams({ size: 4, rows: 6, seed: 1, playing: false });
  const [W, X] = useMemo(() => { const r = rng(p.seed); const m = (a: number, b: number): Mat => range(a).map(() => range(b).map(() => Math.round(r() * 8 - 4))); return [m(p.size, p.size), m(p.rows, p.size)]; }, [p.size, p.rows, p.seed]);
  const [{ live: c }, step, restart] = useSim(`${p.size}|${p.rows}|${p.seed}`, () => ({ live: makeChip(W, X) }));
  const total = cyclesFor(p.size, p.rows);
  const go = () => step(({ live }) => { if (live.t < total) tick(live); return { live: { ...live } }; });
  const done = c.t >= total;
  useTicker(p.playing && !done, go, 3);
  const sums = p.size * p.size * p.rows;
  const hue = (k: number) => (k < 0 ? C.raise : HUES[k % HUES.length]);
  const cell = 74;
  const last = c.t - 1;
  return (
    <Bench p={p} steps={c.t}
      stage={
        <div className="grid items-start gap-6 md:grid-cols-[1.2fr_1fr]">
          <div>
            <svg viewBox={`0 0 ${p.size * cell + 74} ${p.size * cell + 40}`} role="img" aria-label="The grid of multipliers in this clock tick" className="block h-auto w-full rounded-lg bg-bench-deep">
              {range(p.size).map((i) => { const k = last >= 0 ? working(c, i, 0, last) : -1; return <text key={i} x={58} y={20 + (i + 0.5) * cell + 5} textAnchor="end" fontSize={16} fontWeight={700} fill={k < 0 ? C.line : hue(k)}>{k < 0 ? "·" : `${X[k][i]} →`}</text>; })}
              {range(p.size).map((i) => range(p.size).map((j) => { const k = last >= 0 ? working(c, i, j, last) : -1; const x = 66 + j * cell; const y = 20 + i * cell; return <g key={`${i}.${j}`}><rect x={x} y={y} width={cell - 6} height={cell - 6} rx={8} fill={hue(k)} opacity={k < 0 ? 0.6 : 1} /><text x={x + 34} y={y + 25} textAnchor="middle" fontSize={13} fill={k < 0 ? C.soft : C.bench}>{k < 0 ? `weight ${W[i][j]}` : `${c.right[i][j]} × ${W[i][j]}`}</text>{k >= 0 && <text x={x + 34} y={y + 52} textAnchor="middle" fontSize={19} fontWeight={700} fill={C.bench}>{c.down[i][j]}</text>}</g>; }))}
            </svg>
            <p className="mt-2 text-xs text-bench-soft">Every cell keeps one weight. Numbers of X march to the right, running totals fall down. One colour is one row of X.</p>
          </div>
          <div className="space-y-4">
            <Transport play="Run the clock" playing={p.playing && !done} disabled={done} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} />
            <div><p className="mb-2 text-sm text-bench-soft">Finished so far: X · W</p><div className="max-h-72 overflow-y-auto"><Cells m={c.out} max={1e6} rows={X.map((_, k) => `row ${k + 1}`)} digits={0} size={44} label="The product so far" color={() => C.raise} /></div></div>
          </div>
        </div>
      }
      readout={[{ label: "Clock ticks", value: `${c.t} of ${total}`, tone: "goal" }, { label: "One multiplier alone would need", value: sums }, { label: "Cells busy, on average", value: c.t ? pct(c.busy / (c.t * p.size ** 2)) : "–", tone: "pos" }, { label: "Sums per number fetched", value: c.reads ? fmt(c.busy / c.reads, 1) : "–", tone: "neg" }]}
      say={!c.t ? "Press One step and follow the first number of X on its way." : !done ? "The rows enter slanted, one tick later per line, so that each number meets the right running total." : `${sums} multiplications in ${total} ticks. ${p.rows < p.size * 2 ? "Much of that time the grid was filling and emptying. Longer batches would use it better." : "With this many rows, the filling and emptying hardly counts."}`}
    >
      <Slider label="Side of the grid" value={p.size} min={2} max={6} step={1} show={(v) => `${v} × ${v}`} onChange={(size) => set({ size, playing: false })} />
      <Slider label="Rows of X in the batch" value={p.rows} min={1} max={40} step={1} onChange={(rows) => set({ rows, playing: false })} />
    </Bench>
  );
}

/* --------------------------------------------------------- benchmarking */
const TIMES = 400;
export function Benchmarks() {
  const [p, set] = useParams({ a: 0.7, b: 0.73, questions: 100, leak: 0, tries: 1, paired: true, draw: 0 });
  const sat = useMemo(() => contest({ a: p.a, b: p.b, questions: p.questions, leak: p.leak, tries: p.tries, paired: p.paired }, TIMES, 1), [p.a, p.b, p.questions, p.leak, p.tries, p.paired]);
  const one = sat[p.draw % TIMES];
  const better = p.b > p.a ? "B" : p.a > p.b ? "A" : null;
  const winsB = mean(sat.map((q) => +(q.b > q.a)));
  const winsA = mean(sat.map((q) => +(q.a > q.b)));
  const [lo, hi] = middle(sat.map((q) => q.b - q.a));
  const bins = (k: "a" | "b") => { const n = range(40).map(() => 0); sat.forEach((q) => { n[clamp(Math.floor((q[k] - 0.4) / 0.015), 0, 39)] += 1 / TIMES; }); return n; };
  const [A, B] = [bins("a"), bins("b")];
  const top = Math.max(...A, ...B) * 1.2;
  const wrong = better === "A" ? winsB : better === "B" ? winsA : null;
  const cheat = p.leak > 0 || p.tries > 1;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-4">
          <Plot x={[0.4, 1]} y={[0, top]} w={840} h={320} xLabel="share of right answers" label="Results of 400 repeated exams for both models">
            {A.map((v, i) => <Bar key={`a${i}`} x={0.4 + (i + 0.5) * 0.015} width={0.015} y={v} color={C.neg} opacity={0.65} />)}
            {B.map((v, i) => <Bar key={`b${i}`} x={0.4 + (i + 0.5) * 0.015} width={0.015} y={v} color={C.pos} opacity={0.6} />)}
            {([["A", p.a, one.a, C.neg], ["B", p.b, one.b, C.pos]] as const).map(([n, skill, got, color], k) => <g key={n}><Seg a={[skill, 0]} b={[skill, top]} dash="4 5" color={color} width={2} /><Dot x={got} y={top * (0.93 - k * 0.12)} r={8} color={color} ring={C.ink} /><Note x={got} y={top * (0.93 - k * 0.12)} dx={14} dy={5} color={color}>{`${n} scores ${pct(got, 1)}`}</Note></g>)}
          </Plot>
          <p className="text-xs text-bench-soft">Dots: the exam of today. Bars: 400 exams of the same kind. Dashed: what each model can really do. In life you see only the dots.</p>
          <div className="flex flex-wrap items-center gap-4"><LabButton primary onClick={() => set({ draw: p.draw + 1 })}>Sit another exam</LabButton><p className="text-lg" role="status">Today {one.a === one.b ? "it is a tie" : <><b>{one.b > one.a ? "B" : "A"}</b> tops the table</>}.</p></div>
        </div>
      }
      readout={[{ label: "B tops the table in", value: pct(winsB), tone: "pos" }, { label: "A tops the table in", value: pct(winsA), tone: "neg" }, { label: "Lead of B, 95 of 100 exams", value: `${fmt(lo * 100, 1)} to ${fmt(hi * 100, 1)} points` }]}
      say={cheat && winsB > 0.5 && better !== "B" ? "B tops the table without being better. The exam was not fair, and the table does not say so." : wrong !== null && wrong > 0.15 ? `The worse model comes out on top in ${pct(wrong)} of the exams. With ${p.questions} questions, this difference is mostly noise.` : wrong !== null && !cheat ? "Now the better model wins nearly every time. The table can be believed." : "Compare the bars with the dashed lines: only those are the truth."}
    >
      <Slider label="Skill of A" value={p.a} min={0.5} max={0.9} step={0.01} show={pct} onChange={(a) => set({ a })} />
      <Slider label="Skill of B" value={p.b} min={0.5} max={0.9} step={0.01} show={pct} onChange={(b) => set({ b })} />
      <Slider label="Questions in the exam" value={p.questions} min={20} max={1000} step={20} onChange={(questions) => set({ questions })} />
      <Slider label="Questions B has seen in training" value={p.leak} min={0} max={0.5} step={0.05} show={pct} onChange={(leak) => set({ leak })} />
      <Slider label="Attempts of B, only the best is reported" value={p.tries} min={1} max={20} step={1} onChange={(tries) => set({ tries })} />
      <Toggle label="Both get the same questions" on={p.paired} onChange={(paired) => set({ paired })} />
    </Bench>
  );
}
