"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Play, RotateCcw, TrendingDown, TrendingUp, Equal } from "lucide-react";
import type { Calculation as Sum, CodeTask, Kind, Prediction } from "@/domains/types";
import { runCode } from "@/labs/kit/run-code";
import { useLab } from "@/labs/kit/params";
import { lastReading, listen } from "@/lib/challenge";
import { literal, withTests } from "@/lib/code-task";
import { KIND, scoreAfter } from "@/lib/guide";
import { marks, setMark, setMiss } from "@/lib/marks";
import { setPlaced, setSeen, usePlaced } from "@/lib/progress";
import { firstNumber } from "@/lib/rules";
import { cn } from "@/lib/utils";
import { StateIcon, useGuide } from "./guide";
import { assistedScore, calculationHints, codeHints, predictionHints } from "@/lib/tutor";
import { Hints } from "./tutor";

const button = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold";
const Box = ({ kind, title, children }: { kind: Kind; title: string; children: React.ReactNode }) => <section id={KIND[kind].part} data-exercise={kind} className="scroll-mt-24 border-t pt-6"><h3 className="mb-3 text-xl font-bold tracking-tight">{title}</h3>{children}</section>;

/** Reads a typed number. Accepts a comma as decimal sign, a minus sign of any kind, a percent sign and simple fractions. */
export function typed(text: string): number {
  const t = text.replace(/[−–]/g, "-").replace(/[%\s]/g, "");
  const s = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, "") : t.replace(",", ".");
  const f = /^(-?[\d.]+)\/([\d.]+)$/.exec(s);
  return f ? Number(f[1]) / Number(f[2]) : s === "" ? NaN : Number(s);
}
export const near = (got: number, want: number) => Math.abs(got - want) <= Math.max(0.02 * Math.abs(want), 1e-9);

/** One set of numbers. `onEnd` hears how many mistakes it took. */
export function Calculation({ task: c, set, onMiss, onEnd, once, hints }: { task: Sum; set: number; onMiss?: () => void; onEnd: (misses: number, hint?: number) => void; /** One attempt only, as in the starting check. */ once?: boolean; /** Tutor ladder. Absent in the starting check, where help would spoil the placing. */ hints?: boolean }) {
  const n = c.sets[set % c.sets.length];
  const [text, setText] = useState("");
  const [misses, setMisses] = useState(0);
  const [state, setState] = useState<"open" | "wrong" | "odd" | "right" | "shown">("open");
  const [hint, setHint] = useState(0);
  const over = state === "right" || state === "shown";
  const answer = () => {
    const v = typed(text);
    if (!Number.isFinite(v)) return setState("odd");
    if (near(v, c.answer(...n))) { setState("right"); return onEnd(misses, hint); }
    const m = misses + 1;
    setMisses(m);
    onMiss?.();
    if (once || m >= 3) { setState("shown"); if (once) onEnd(m); } else setState("wrong");
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!over) answer(); }}>
      <p className="text-lg">{c.ask(...n)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input aria-label="Your answer" type="text" inputMode="decimal" autoComplete="off" value={text} readOnly={over} onChange={(e) => { setText(e.target.value); if (state !== "open") setState("open"); }} className="min-h-11 w-36 rounded-md border bg-sheet px-3 text-lg tabular-nums" />
        {!over && <button type="submit" className={cn(button, "bg-ink text-page hover:bg-ink/85")}>Check</button>}
      </div>
      <p aria-live="polite" className={cn("mt-3 min-h-6", state === "right" && "text-good")}>
        {state === "odd" && "Please type a number."}
        {state === "wrong" && (misses === 1 ? "Not yet. Look at the maths of this lesson again, then have another go. About 2% off is fine." : "Still not. One more try, then you will see how it is done.")}
        {state === "right" && `Right. ${c.how(...n)}`}
        {state === "shown" && `This is how it goes: ${c.how(...n)}`}
      </p>
      {hints && !over && <Hints ladder={calculationHints(c.how(...n))} level={hint} onHint={setHint} />}
    </form>
  );
}

function CalculationTask({ slug, task }: { slug: string; task: Sum }) {
  const { trail } = useLab().spot;
  const [set, setSet] = useState(0);
  const [over, setOver] = useState(false);
  const [missed, setMissed] = useState(0);
  return (
    <Box kind="calculation" title="Work it out">
      <Calculation key={set} task={task} set={set} hints onMiss={() => { setSeen(trail); setMiss(slug, "calculation"); setMissed(missed + 1); }} onEnd={(m, hint = 0) => { setSeen(trail); setMark(slug, "calculation", assistedScore(scoreAfter(m), hint), m, hint ? { assisted: true, hint } : {}); setOver(true); }} />
      {(over || missed >= 3) && <button type="button" onClick={() => { setSet(set + 1); setOver(false); setMissed(0); }} className={cn(button, "mt-3 border text-sm hover:bg-wash")}><RotateCcw className="size-4" /> Another one, with new numbers</button>}
    </Box>
  );
}

const WAYS = [["up", "It goes up", TrendingUp], ["same", "It stays the same", Equal], ["down", "It goes down", TrendingDown]] as const;
type Way = (typeof WAYS)[number][0];
const wayOf = (a: string, b: string): Way => { const [x, y] = [firstNumber(a), firstNumber(b)]; return Math.abs(x - y) <= 0.02 * Math.max(Math.abs(x), Math.abs(y)) ? "same" : y > x ? "up" : "down"; };

/** Say first what will happen, then let the bench decide. */
function PredictionTask({ slug, task: x }: { slug: string; task: Prediction }) {
  const { setUp, reset, spot: { trail } } = useLab();
  const reading = useSyncExternalStore(listen, lastReading, () => null);
  const [phase, setPhase] = useState<"idle" | "set" | "moved" | "over">("idle");
  const [pick, setPick] = useState<Way | null>(null);
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [hint, setHint] = useState(0);
  const at = (want: Record<string, unknown>) => reading?.slug === slug && Object.entries(want).every(([k, v]) => reading.params[k] === undefined || reading.params[k] === v);
  const value = reading?.slug === slug ? reading.results.find((r) => r[0] === x.what)?.[1] : undefined;
  const ready = phase === "set" && at(x.start) && value !== undefined;
  const settled = phase === "moved" && at({ ...x.start, ...x.change }) ? value : undefined;
  // The bench may need a moment to work it out. The first value that stays is the result.
  useEffect(() => {
    if (settled === undefined || !pick) return;
    const t = setTimeout(() => {
      const right = wayOf(before, settled) === pick;
      setAfter(settled);
      setPhase("over");
      const bench = { what: x.what, pick, before, after: settled };
      const help = hint ? { assisted: true, hint } : {};
      if (right) setMark(slug, "prediction", assistedScore(marks.get()[slug]?.prediction?.misses ? 0.6 : 1, hint), 0, { bench, ...help }); else setMiss(slug, "prediction", { bench, ...help });
    }, 700);
    return () => clearTimeout(t);
  }, [settled, before, pick, slug, x.what, hint]);
  const begin = () => { reset(); setUp(x.start); setPick(null); setHint(0); setPhase("set"); setSeen(trail); };
  const really = wayOf(before, after);
  return (
    <Box kind="prediction" title="Predict, then see">
      <p className="text-lg">{x.ask}</p>
      {phase === "idle" && <button type="button" onClick={begin} className={cn(button, "mt-3 bg-ink text-page hover:bg-ink/85")}>Set up the bench</button>}
      {phase !== "idle" && (
        <>
          <p className="mt-2 text-soft">{x.what}: <b className="text-ink tabular-nums">{phase === "set" ? value ?? "…" : before}</b>{phase === "over" && <> → <b className="text-ink tabular-nums" data-after>{after}</b></>}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {WAYS.map(([w, name, Icon]) => <button key={w} type="button" data-way={w} disabled={!ready} onClick={() => { setPick(w); setBefore(value!); setPhase("moved"); setUp(x.change); }} className={cn(button, "border", ready && "hover:bg-wash", pick === w && phase !== "over" && "border-ink", phase === "over" && w === really && "border-good bg-good/10", phase === "over" && w === pick && w !== really && "border-bad text-soft line-through")}><Icon className="size-4" /> {name}</button>)}
          </div>
          <p aria-live="polite" className="mt-3 min-h-6">{phase === "moved" && "The bench is working it out…"}{phase === "over" && `${pick === really ? "You saw it coming." : "Not this time."} ${x.because}`}</p>
          {phase === "over" && pick !== really && <button type="button" onClick={begin} className={cn(button, "mt-3 border text-sm hover:bg-wash")}><RotateCcw className="size-4" /> Set it up again</button>}
          {phase !== "over" && <Hints ladder={predictionHints(x)} level={hint} onHint={setHint} />}
        </>
      )}
    </Box>
  );
}

/** A small function to write. The tests really run it, in a worker. */
function CodeExercise({ slug, task: x }: { slug: string; task: CodeTask }) {
  const { trail } = useLab().spot;
  const [mine, setMine] = useState(x.start);
  const [rows, setRows] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [misses, setMisses] = useState(0);
  const [seenAnswer, setSeenAnswer] = useState(false);
  const [hint, setHint] = useState(0);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const passed = rows?.length === x.tests.length && rows.every((r) => r === "ok");
  const run = () => {
    stop.current?.();
    setBusy(true);
    setSeen(trail);
    stop.current = runCode(withTests(mine, x), 5, (r) => {
      setBusy(false);
      const got = x.tests.map((_, i) => r.rows.find((q) => q.label === String(i))?.value ?? "no result");
      setError(r.error ?? "");
      setRows(r.error ? null : got);
      if (!r.error && got.every((g) => g === "ok")) setMark(slug, "code", seenAnswer ? 0.25 : assistedScore(Math.max(0.6, scoreAfter(misses)), hint), 0, hint || seenAnswer ? { assisted: true, hint: seenAnswer ? 3 : hint } : {});
      else { setMisses(misses + 1); setMiss(slug, "code", hint ? { assisted: true, hint } : {}); }
    });
  };
  return (
    <Box kind="code" title="Write it yourself">
      <p className="text-lg">{x.task}</p>
      <textarea aria-label="Your code" value={mine} spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={Math.min(18, Math.max(5, mine.split("\n").length + 1))} onChange={(e) => setMine(e.target.value)} className="mt-3 block w-full resize-y rounded-lg bg-bench p-4 font-mono text-base leading-relaxed text-bench-ink sm:text-[0.88rem]" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={run} className={cn(button, "bg-ink text-page hover:bg-ink/85")}><Play className="size-4" /> {busy ? "Running…" : "Run the tests"}</button>
        {misses >= 2 && !seenAnswer && !passed && <button type="button" onClick={() => { setSeenAnswer(true); setMine(x.solution); setRows(null); }} className={cn(button, "border hover:bg-wash")}>Show one solution</button>}
      </div>
      <div aria-live="polite" className="mt-3">
        {error && <p className="font-mono text-sm text-bad">{error}</p>}
        {rows && <ul className="space-y-1.5 font-mono text-sm">{x.tests.map(([args, want], i) => <li key={i} className={cn("break-words", rows[i] === "ok" ? "text-good" : "text-bad")}>{rows[i] === "ok" ? "✓" : "✗"} {x.name}({args.map((a) => literal(a).replace(/^\((.*=>.*)\)$/, "$1")).join(", ")}) → {rows[i] === "ok" ? JSON.stringify(want) : `${rows[i]}, but should be ${JSON.stringify(want)}`}</li>)}</ul>}
        {passed && <p className="mt-3 text-good">All tests pass. {seenAnswer ? "Now try to write it once without looking." : "You could build this part yourself."}</p>}
      </div>
      {!passed && !seenAnswer && <Hints ladder={codeHints(x)} level={hint} onHint={(level) => { setHint(level); if (level >= 3) { setSeenAnswer(true); setMine(x.solution); setRows(null); } }} />}
      <p className="mt-3 text-sm text-soft">JavaScript. It runs on your device.</p>
    </Box>
  );
}

export function Exercises({ slug, calculation, prediction, code }: { slug: string; calculation?: Sum; prediction?: Prediction; code?: CodeTask }) {
  return (
    <div className="space-y-10">
      {calculation && <CalculationTask slug={slug} task={calculation} />}
      {prediction && <PredictionTask slug={slug} task={prediction} />}
      {code && <CodeExercise slug={slug} task={code} />}
    </div>
  );
}

/** What has been shown so far in this lesson, and what is still open. */
export function Mastery({ slug }: { slug: string }) {
  const g = useGuide();
  const all = marks.use();
  const placed = usePlaced().includes(slug);
  const me = g.st.get(slug)!;
  const kinds = g.at(slug).shows;
  const got = (k: Kind) => all[slug]?.[k]?.score ?? 0;
  const percent = Math.round(me.mastery * 100);
  return (
    <div data-mastery={me.state}>
      <p className="flex items-center gap-2 text-lg font-semibold"><StateIcon state={me.state} className="size-5" />{me.state === "mastered" ? "Mastered" : me.state === "learned" ? "Done, not yet mastered" : "Not done yet"}<span className="font-normal text-soft">{percent}%</span></p>
      <div className="mt-2 h-2.5 overflow-hidden rounded bg-wash" role="img" aria-label={`Understanding shown: ${percent}%`}><div className="h-full bg-good" style={{ width: `${percent}%` }} /></div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">{kinds.map((k) => <li key={k}><a href={`#${KIND[k].part}`} className="inline-flex min-h-8 items-center gap-1.5 underline-offset-4 hover:underline">{got(k) >= 0.6 ? <Check className="size-4 text-good" aria-label="Shown" /> : <span className="size-2 rounded-full border border-ink" aria-label="Open" />}{KIND[k].name}</a></li>)}</ul>
      <p className="mt-3 text-[0.95rem] text-soft">All of this is optional. From 85% on, the lesson counts as mastered. {placed || me.state === "learned" || me.state === "mastered" ? (placed && <button type="button" onClick={() => setPlaced([slug], false)} className="underline underline-offset-4 hover:text-ink">Do not take it as known</button>) : <button type="button" onClick={() => setPlaced([slug])} className="underline underline-offset-4 hover:text-ink">I know this already</button>}</p>
    </div>
  );
}
