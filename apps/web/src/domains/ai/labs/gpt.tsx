"use client";

import { useMemo, useState } from "react";
import { Timer } from "lucide-react";
import { cosine, entropy, norm, pick, range, rng, softmax, type Mat, type Vec } from "@/domains/ai/lib/ml";
import { table, take, times, level, type Tensor } from "@/domains/ai/lib/tensor";
import { textOf, type Text, type TextName } from "@/domains/ai/lib/texts";
import { gptLoss, gptStep, keepOdds, loads, makeGpt, optimizer, Reader, runGpt, sizeOf, type Gpt, type Plan, type Taste } from "@/domains/ai/lib/transformer";
import { cn, fmt } from "@/lib/utils";
import { Bench, C, Cells, Choice, Curve, HUES, LabButton, Note, Odds, Plot, Slider, Toggle, Transport, Trend, Wide, useParams, useSim, useTicker } from "./kit";

const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const bits = (v: number) => `${fmt(v)} bits`;
const pretty = (t: string[]) => t.join(" ").replace(/ ([.,?!:])/g, "$1");

const LIMIT = 1500;
const exam = (m: Gpt, text: Text) => [gptLoss(m, text.train.slice(0, 600)), gptLoss(m, text.test.slice(0, 600))];
/** A model that really trains, a few steps per picture, so that the page stays quick on any device. */
function useGpt(text: Text, plan: Omit<Plan, "vocab">, rate: number, balance = 0) {
  const all = { ...plan, vocab: text.vocab.length };
  // Everything that changes lives in one object. A second tick before the next picture then continues from the first.
  const [{ live }, step, restart] = useSim(JSON.stringify([all, text.train.length]), () => {
    const m = makeGpt(all);
    return { live: { m, o: optimizer(m), r: rng(plan.seed), t: 0, seen: [] as number[], fresh: [] as number[], load: [] as number[][], now: exam(m, text) } };
  });
  const train = (most: number) => step(({ live: a }) => {
    const until = performance.now() + 25;
    for (let i = 0; i < most && a.t < LIMIT && (i === 0 || performance.now() < until); i++) {
      const did = gptStep(a.m, a.o, text.train, { lr: 10 ** rate, batch: 8, balance }, a.r);
      a.t++;
      if (did.load.length) a.load = [...a.load.slice(-149), did.load[0]];
      if (a.t % 10 === 0) {
        a.now = exam(a.m, text);
        a.seen = [...a.seen, a.now[0]];
        a.fresh = [...a.fresh, a.now[1]];
      }
    }
    return { live: a };
  });
  return { ...live, train, restart };
}
type Trained = ReturnType<typeof useGpt>;
function Training({ g, playing, set }: { g: Trained; playing: boolean; set: (p: { playing: boolean }) => void }) {
  useTicker(playing && g.t < LIMIT, () => g.train(20), 30);
  return <Transport play="Train" playing={playing && g.t < LIMIT} disabled={g.t >= LIMIT} onPlay={(v) => set({ playing: v })} onStep={() => g.train(1)} onReset={() => { g.restart(); set({ playing: false }); }} />;
}
const Losses = ({ g }: { g: Trained }) => <Trend series={[{ v: g.seen, color: C.pos, name: "text it learns from" }, { v: g.fresh, color: C.neg, name: "text it has never seen" }]} label="Surprise per token during training" h={130} xName="training" />;
/** Clickable tokens of a text. */
function Tokens({ names, at, onPick, color, label }: { names: string[]; at?: number; onPick?: (i: number) => void; color?: (i: number) => string | undefined; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {names.map((w, i) => (
        <button key={i} type="button" aria-pressed={i === at} onClick={() => onPick?.(i)} style={color?.(i) ? { background: color(i), color: C.bench } : undefined}
          className={cn("min-h-9 rounded-md px-2.5 text-sm font-semibold", i === at ? "outline-3 -outline-offset-1 outline-goal" : "", !color?.(i) && "bg-bench-raise hover:bg-bench-line")}>{w}</button>
      ))}
    </div>
  );
}
function Typed({ value, onChange, label, unknown }: { value: string; onChange: (v: string) => void; label: string; unknown: string[] }) {
  return (
    <label className="block text-sm"><span className="mb-1.5 block text-bench-soft">{label}</span>
      <input data-setting={label} data-value={value} value={value} onChange={(e) => onChange(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} className="h-11 w-full rounded-md border border-bench-line bg-bench-deep px-3 text-base text-bench-ink" />
      {unknown.length > 0 && <span className="mt-1 block text-pos">Left out, because the model has never read it: {unknown.slice(0, 5).join(", ")}</span>}
    </label>
  );
}
/** Reads a guess about the next token out of any row of the stream. */
const readOut = (m: Gpt, x: Tensor) => table(times(m.plan.norm === false ? x : level(x, m.n), m.out)).map((r) => softmax(r));
const best = (p: Vec) => p.indexOf(Math.max(...p));

/* --------------------------------------------------------- transformer lab */
const STATIONS = [["vectors", "1 Vectors"], ["qkv", "2 Q, K, V"], ["scores", "3 Scores"], ["shares", "4 Attention"], ["heads", "5 All heads"], ["stream", "6 Residual stream"], ["guess", "7 Prediction"]] as const;
export function TransformerLab() {
  const [p, set] = useParams({ text: "sentences" as string, layers: 2, heads: 2, dim: 16, skip: true, norm: true, places: true, rate: -2, seed: 1, playing: false, view: "shares" as string, layer: 1, head: 1, at: 5, typed: "the queen washed her" as string });
  const text = useMemo(() => textOf(p.text as TextName), [p.text]);
  const g = useGpt(text, { dim: p.dim, heads: p.heads, layers: p.layers, span: 16, seed: p.seed, skip: p.skip, norm: p.norm, places: p.places }, p.rate);
  const typed = text.cut(`. ${p.typed}`);
  const ids = typed.ids.slice(0, 12);
  const names = ids.map((i) => text.vocab[i]);
  const n = ids.length;
  const at = Math.min(p.at, n - 1);
  const [l, h] = [Math.min(p.layer, p.layers) - 1, Math.min(p.head, p.heads) - 1];
  const run = runGpt(g.m, ids, 16);
  const look = run.looks[l];
  const d = p.dim / p.heads;
  const slice = (t: Tensor): Mat => table(t).map((r) => r.slice(h * d, (h + 1) * d));
  const square = (all: Float64Array[], head: number): Mat => range(n).map((i) => range(n).map((j) => (j <= i ? all[head][i * 16 + j] : NaN)));
  const [raw, shares] = [square(look.raw, h), square(look.shown, h)];
  const target = shares[at].slice(0, at + 1).reduce((b, v, j, a) => (v > a[b] ? j : b), 0);
  const [Q, K] = [slice(look.q), slice(look.k)];
  const product = Q[at].map((q, i) => q * K[target][i]);
  const hide = (v: number) => (Number.isNaN(v) ? C.deep : `color-mix(in srgb, ${C.pos} ${Math.round(v * 100)}%, ${C.raise})`);
  const stops = [["start", run.start], ...run.looks.flatMap((x, i) => [[`attention ${i + 1}`, x.mid], [`network ${i + 1}`, x.end]])] as [string, Tensor][];
  const lens = stops.map(([, x]) => readOut(g.m, x)[at]);
  const final = lens[lens.length - 1];
  const top = final.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v).slice(0, 7);
  const cell = Math.max(12, Math.min(26, 300 / p.dim));
  const place = table(take(g.m.places, range(n)));
  const says: Record<string, string> = {
    vectors: `Every token is looked up in a table and becomes ${p.dim} numbers. ${p.places ? "A second vector, one for each position, is added." : "Position vectors are switched off: these rows no longer say where a word stands."} Both tables are learned.`,
    qkv: `Three learned tables turn each row into a question (Q), a label (K) and a message (V). With ${p.heads} head${p.heads > 1 ? "s" : ""}, each head gets ${d} of the ${p.dim} numbers.`,
    scores: `Score of “${names[at]}” for “${names[target]}”: question times label, added up, divided by √${d}. Dark squares are later words, which may not be read.`,
    shares: `Softmax turns each row of scores into shares that add up to 1. “${names[at]}” listens most to “${names[target]}” (${pct(shares[at][target])}).`,
    heads: "Every head of every layer has its own tables, so each can look for something different. Tap one to open it.",
    stream: `What the model would guess after “${names[at]}” if it had to stop at each point. ${p.skip ? "Each part only adds to the row, so the guess sharpens step by step." : "Without shortcuts, each part replaces the row, and what was known before is lost unless it is copied."}`,
    guess: `The last row is compared with every one of the ${text.vocab.length} words. Before training these odds are close to a lottery.`,
  };
  return (
    <Bench p={p} steps={g.t}
      stage={
        <div className="space-y-4">
          <Training g={g} playing={p.playing} set={set} />
          <Typed label="Your text" value={p.typed} onChange={(v) => set({ typed: v })} unknown={typed.unknown} />
          <Tokens label="Tokens. Tap one to follow it." names={names} at={at} onPick={(i) => set({ at: i })} />
          <Choice label="Follow it through the model" value={p.view} options={STATIONS} onChange={(view) => set({ view })} />
          <div className="min-h-80 overflow-x-auto rounded-lg bg-bench-deep p-4">
            {p.view === "vectors" && <div className="grid gap-5 lg:grid-cols-3">{([["word vector", table(take(g.m.words, ids))], ...(p.places ? [["position vector", place]] : []), ["what goes in", table(run.start)]] as [string, Mat][]).map(([name, m]) => <figure key={name}><figcaption className="mb-2 text-sm text-bench-soft">{name}</figcaption><Cells label={name} m={m} rows={names} max={1} size={cell} show={false} mark={(i) => i === at} /></figure>)}</div>}
            {p.view === "qkv" && <div className="grid gap-5 sm:grid-cols-3">{([["Q: what am I looking for?", Q], ["K: what do I have to offer?", K], ["V: what do I pass on?", slice(look.v)]] as [string, Mat][]).map(([name, m]) => <figure key={name}><figcaption className="mb-2 text-sm text-bench-soft">{name}</figcaption><Cells label={name} m={m} rows={names} size={d > 8 ? 20 : 32} show={d <= 8} mark={(i) => i === at} /></figure>)}</div>}
            {p.view === "scores" && <div className="space-y-4"><Cells label="Scores before the softmax" m={raw.map((r) => r.map((v) => (Number.isNaN(v) ? 0 : v)))} rows={names} cols={names} size={40} onCell={(i) => set({ at: i })} mark={(i, j) => i === at && j === target} /><p className="font-mono text-[0.8rem] leading-relaxed text-bench-soft">({product.map((v) => fmt(v)).join(" + ")}) ÷ √{d} = <b className="text-goal">{fmt(raw[at][target])}</b></p></div>}
            {p.view === "shares" && <Cells label="Attention shares" m={shares.map((r) => r.map((v) => (Number.isNaN(v) ? 0 : v)))} digits={2} rows={names} cols={names} max={1} size={40} onCell={(i) => set({ at: i })} color={hide} mark={(i, j) => i === at && j === target} />}
            {p.view === "heads" && <div className="space-y-5">{run.looks.map((x, i) => <div key={i}><p className="mb-2 text-sm text-bench-soft">Layer {i + 1}</p><div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{range(p.heads).map((q) => <button key={q} type="button" aria-label={`Open head ${q + 1} of layer ${i + 1}`} onClick={() => set({ layer: i + 1, head: q + 1, view: "shares" })} className={cn("rounded-md p-1.5 hover:bg-bench-raise", i === l && q === h && "bg-bench-raise")}><Cells label={`Head ${q + 1}`} m={square(x.shown, q)} size={20} show={false} max={1} color={hide} /></button>)}</div></div>)}</div>}
            {p.view === "stream" && <table className="w-full text-sm"><thead><tr className="text-left text-bench-soft"><th className="py-1 pr-4 font-normal">after</th><th className="pr-4 font-normal">first guess</th><th className="pr-4 text-right font-normal">sure</th><th className="text-right font-normal">size of the row</th></tr></thead><tbody>{stops.map(([name, x], i) => <tr key={name} className="border-t border-bench-line"><td className="py-2 pr-4">{name}</td><td className="pr-4 font-semibold text-goal">{text.vocab[best(lens[i])]}</td><td className="pr-4 text-right tabular-nums">{pct(Math.max(...lens[i]))}</td><td className="text-right tabular-nums">{fmt(norm(table(x)[at]))}</td></tr>)}</tbody></table>}
            {p.view === "guess" && <div className="space-y-3"><p className="text-sm text-bench-soft">After “{pretty(names.slice(0, at + 1))}”</p><Odds items={top.map((o, i) => ({ name: text.vocab[o.i], p: o.v, color: i ? C.soft : C.goal }))} /></div>}
          </div>
          <Losses g={g} />
        </div>
      }
      readout={[{ label: "Training steps", value: g.t }, { label: "Surprise, text it learns from", value: bits(g.now[0]), tone: "pos" }, { label: "Surprise, new text", value: bits(g.now[1]), tone: "neg" }, { label: "Learned numbers", value: sizeOf(g.m).toLocaleString("en") }, { label: "Next word", value: text.vocab[best(final)], tone: "goal" }]}
      say={says[p.view]}
    >
      <Slider label="Layer shown" min={1} max={p.layers} step={1} value={l + 1} onChange={(layer) => set({ layer })} />
      <Slider label="Head shown" min={1} max={p.heads} step={1} value={h + 1} onChange={(head) => set({ head })} />
      <Slider label="Layers in the model" min={1} max={3} step={1} value={p.layers} onChange={(layers) => set({ layers })} />
      <Choice label="Heads" value={String(p.heads)} options={[["1", "1"], ["2", "2"], ["4", "4"], ["8", "8"]]} onChange={(v) => set({ heads: +v })} />
      <Choice label="Numbers per token" value={String(p.dim)} options={[["8", "8"], ["16", "16"], ["24", "24"], ["32", "32"]]} onChange={(v) => set({ dim: +v })} />
      <Choice label="Reads" value={p.text} options={[["sentences", "Simple sentences"], ["story", "A short story"]]} onChange={(v) => set({ text: v, typed: v === "story" ? "every evening the keeper climbed the" : "the queen washed her" })} />
      <Toggle label="Shortcuts around each part" on={p.skip} onChange={(skip) => set({ skip })} />
      <Toggle label="Normalization" on={p.norm} onChange={(v) => set({ norm: v })} />
      <Toggle label="Position vectors" on={p.places} onChange={(places) => set({ places })} />
      <Slider label="Learning rate" min={-3.5} max={-0.5} step={0.25} value={p.rate} show={(v) => fmt(10 ** v, 4)} onChange={(rate) => set({ rate })} />
    </Bench>
  );
}

/* ----------------------------------------------------------------- LLM lab */
/** Writes with a cache. When the context is full, the older half is forgotten and the rest is read again. */
function write(m: Gpt, start: number[], count: number, o: Taste, seed: number): { ids: number[]; forgot: number } {
  const r = rng(seed);
  const span = m.plan.span;
  const ids = [...start];
  let from = Math.max(0, ids.length - span);
  let reader = new Reader(m);
  let scores = new Float64Array(m.plan.vocab);
  for (const i of ids.slice(from)) scores = reader.read(i) as typeof scores;
  for (let c = 0; c < count; c++) {
    ids.push(pick(keepOdds(scores, o).p, r));
    if (reader.at >= span) {
      reader = new Reader(m);
      from = ids.length - Math.max(1, span / 2);
      for (const i of ids.slice(from)) scores = reader.read(i) as typeof scores;
    } else scores = reader.read(ids[ids.length - 1]) as typeof scores;
  }
  return { ids, forgot: from };
}
/** Multiplications for each new token: with a cache, and when everything is read again. */
function bill(vocab: number, span: number): { one: number; all: number }[] {
  const c = new Reader(makeGpt({ vocab, dim: 24, heads: 4, layers: 1, span, seed: 1 }));
  const total = range(span).map(() => { c.read(0); return c.work; });
  return total.map((all, i) => ({ one: all - (i ? total[i - 1] : 0), all }));
}
const VIEWS = [["tokens", "1 Tokens"], ["next", "2 Next token"], ["write", "3 Write"], ["cache", "4 Cache"]] as const;
export function LanguageLab() {
  const [p, set] = useParams({ merges: 100, span: 16, temp: 0.8, k: 40, top: 1, rate: -2, seed: 1, playing: false, view: "next" as string, typed: "the keeper climbed the" as string, at: 1, luck: 1 });
  const text = useMemo(() => textOf("story", p.merges), [p.merges]);
  const g = useGpt(text, { dim: 24, heads: 4, layers: 1, span: p.span, seed: p.seed }, p.rate);
  const [clock, setClock] = useState<[number, number] | null>(null);
  const typed = text.cut(p.typed);
  const ids = typed.ids.length ? typed.ids : [0];
  const show = (i: number) => text.vocab[i].replace("_", "·");
  const join = (v: number[]) => v.map((i) => text.vocab[i]).join("").replace(/_([.,?!:])/g, "$1").replace(/_/g, " ").trim();
  const reader = new Reader(g.m);
  let scores = new Float64Array(text.vocab.length);
  for (const i of ids.slice(-p.span)) scores = reader.read(i) as typeof scores;
  const plain = softmax(Array.from(scores));
  const kept = keepOdds(scores, p);
  const order = plain.map((_, i) => i).sort((a, b) => plain[b] - plain[a]);
  const at = Math.min(p.at, ids.length - 1);
  const E = table(g.m.words);
  const near = E.map((v, i) => ({ i, s: cosine(v, E[ids[at]]) })).filter((x) => x.i !== ids[at]).sort((a, b) => b.s - a.s).slice(0, 6);
  const mine = { temp: p.temp, k: p.k, top: p.top };
  const styles: [string, Taste][] = [["Always the favourite (greedy)", { temp: 0.01, k: 1, top: 1 }], ["Pure odds", { temp: 1, k: 1e9, top: 1 }], ["Your settings", mine], ["Very hot (temperature 2)", { temp: 2, k: 1e9, top: 1 }]];
  const work = useMemo(() => bill(text.vocab.length, p.span), [text, p.span]);
  const sums = [work.reduce((t, w) => t + w.one, 0), work.reduce((t, w) => t + w.all, 0)];
  const race = () => {
    const a = performance.now();
    for (const _ of range(5)) { const c = new Reader(g.m); for (const i of range(p.span)) c.read(i % text.vocab.length); void _; }
    const b = performance.now();
    for (const _ of range(5)) { for (const n of range(p.span)) { const c = new Reader(g.m); for (const i of range(n + 1)) c.read(i % text.vocab.length); } void _; }
    setClock([(b - a) / 5, (performance.now() - b) / 5]);
  };
  const says: Record<string, string> = {
    tokens: `${p.merges ? `The ${p.merges} most common pairs were glued together, one after another.` : "Without gluing, every letter is a token."} The dot marks the start of a word. Longer tokens mean fewer steps for the same text, and a larger table to learn.`,
    next: "Grey is what the model believes. Lime is what is left to draw from after your temperature, top-k and top-p.",
    write: "All four texts come from the same model and the same prompt. Only the way of drawing the next token differs.",
    cache: "To write one more token, only that token needs new keys and values. The older ones are kept. The bars count real multiplications.",
  };
  return (
    <Bench p={p} steps={g.t}
      stage={
        <div className="space-y-4">
          <Training g={g} playing={p.playing} set={set} />
          <Typed label="Prompt" value={p.typed} onChange={(v) => set({ typed: v })} unknown={typed.unknown} />
          <Choice label="Look at" value={p.view} options={VIEWS} onChange={(view) => set({ view })} />
          <div className="min-h-72 rounded-lg bg-bench-deep p-4">
            {p.view === "tokens" && <div className="space-y-5"><Tokens label="Tokens of the prompt" names={ids.map((i) => `${show(i)}  ${i}`)} at={at} onPick={(i) => set({ at: i })} /><div><p className="mb-2 text-sm text-bench-soft">Learned vectors most like that of “{show(ids[at])}”</p><Odds items={near.map((x) => ({ name: show(x.i), p: Math.max(0, x.s), color: C.neg, note: fmt(x.s) }))} /></div><p className="text-sm text-bench-soft">The story is {text.train.length + text.test.length} tokens long in this cutting. The table has {text.vocab.length} entries.</p></div>}
            {p.view === "next" && <ul className="space-y-2">{order.slice(0, 9).map((i) => <li key={i} className={cn("grid grid-cols-[5.5rem_1fr_3rem] items-center gap-3 text-sm", !kept.keep[i] && "opacity-45")}><span className="truncate font-semibold">{show(i)}</span><span className="space-y-0.5"><span className="block h-2 rounded-sm bg-bench-soft" style={{ width: pct(plain[i]) }} /><span className="block h-2 rounded-sm bg-goal" style={{ width: pct(kept.p[i]) }} /></span><span className="text-right tabular-nums">{kept.keep[i] ? pct(kept.p[i]) : "cut"}</span></li>)}</ul>}
            {p.view === "write" && <div className="space-y-4">{styles.map(([name, o]) => { const w = write(g.m, ids, 40, o, p.luck * 31); return <div key={name}><p className="text-sm text-bench-soft">{name}</p><p className="font-serif text-lg leading-relaxed"><span className="text-bench-soft">{join(ids)}</span><span>{" "}{join(w.ids.slice(ids.length))}</span></p></div>; })}<LabButton onClick={() => set({ luck: p.luck + 1 })}>Draw again</LabButton></div>}
            {p.view === "cache" && <div className="space-y-4"><Plot x={[0.4, p.span + 0.6]} y={[0, work[p.span - 1].all * 1.1]} h={240} xLabel="tokens written so far" yLabel="multiplications for the next one" label="Work for each new token with and without a cache"><Curve pts={work.map((w, i) => [i + 1, w.all])} color={C.pos} width={3} /><Curve pts={work.map((w, i) => [i + 1, w.one])} color={C.goal} width={3} /><Note x={1} y={work[p.span - 1].all} color={C.pos}>orange: read everything again</Note><Note x={1} y={work[p.span - 1].all * 0.9} color={C.goal}>lime: keep keys and values</Note></Plot><div className="flex flex-wrap items-center gap-3 text-sm"><LabButton onClick={race}><Timer /> Time both on this device</LabButton>{clock && <span>With cache <b className="text-goal">{fmt(clock[0])} ms</b>, without <b className="text-pos">{fmt(clock[1])} ms</b></span>}</div></div>}
          </div>
          <Losses g={g} />
        </div>
      }
      readout={p.view === "cache" ? [{ label: "Multiplications with cache", value: sums[0].toLocaleString("en"), tone: "goal" }, { label: "Without", value: sums[1].toLocaleString("en"), tone: "pos" }, { label: "Saved", value: `${fmt(sums[1] / sums[0], 1)}×` }, { label: "Numbers kept in the cache", value: (p.span * 48).toLocaleString("en") }]
        : [{ label: "Training steps", value: g.t }, { label: "Surprise per token, new text", value: bits(g.now[1]), tone: "neg" }, { label: "Surprise per letter, new text", value: bits(g.now[1] / text.letters), tone: "neg" }, { label: "Tokens still in the draw", value: kept.keep.filter(Boolean).length, tone: "goal" }, { label: "Uncertainty of the draw", value: bits(entropy(kept.p)) }]}
      say={says[p.view]}
    >
      <Slider label="Temperature" min={0.05} max={3} step={0.05} value={p.temp} onChange={(temp) => set({ temp })} />
      <Slider label="Top-k: keep at most" min={1} max={40} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Slider label="Top-p: keep until they add up to" min={0.05} max={1} step={0.05} value={p.top} show={pct} onChange={(top) => set({ top })} />
      <Slider label="Letter pairs glued into tokens" min={0} max={400} step={50} value={p.merges} onChange={(merges) => set({ merges })} />
      <Choice label="Context length" value={String(p.span)} options={[["4", "4"], ["8", "8"], ["16", "16"], ["32", "32"]]} onChange={(v) => { setClock(null); set({ span: +v }); }} />
      <Slider label="Learning rate" min={-3.5} max={-0.5} step={0.25} value={p.rate} show={(v) => fmt(10 ** v, 4)} onChange={(rate) => set({ rate })} />
    </Bench>
  );
}

/* ----------------------------------------------------------------- MoE lab */
const COLORS = [...HUES, "#ff8fa3", "#c9b79c"];
const SAMPLES = ["the king washed his sword", "she ate rice with milk", "the train from paris arrived in tokyo", "the dog chased the ball in the garden"];
export function ExpertsLab() {
  const [p, set] = useParams({ experts: 4, top: 1, balance: 0, rate: -2, seed: 1, playing: false, line: 0, at: 2 });
  const text = useMemo(() => textOf("sentences"), []);
  const top = Math.min(p.top, p.experts);
  const g = useGpt(text, { dim: 16, heads: 2, layers: 1, span: 16, seed: p.seed, experts: p.experts, top }, p.rate, p.balance);
  const ids = text.cut(`. ${SAMPLES[p.line]}`).ids;
  const run = runGpt(g.m, ids, 16).looks[0];
  const [liked, share] = [table(run.liked!), table(run.share!)];
  const at = Math.min(p.at, ids.length - 1);
  const sample = text.test.slice(0, 480);
  const wide = runGpt(g.m, sample, 16).looks[0];
  const load = loads(wide.share!);
  // Which words each expert is called for most, counted over text the model has never seen.
  const calls = range(p.experts).map(() => new Map<number, number>());
  table(wide.share!).forEach((row, i) => row.forEach((v, e) => { if (v > 0) calls[e].set(sample[i], (calls[e].get(sample[i]) ?? 0) + 1); }));
  const often = new Map<number, number>();
  sample.forEach((i) => often.set(i, (often.get(i) ?? 0) + 1));
  const all = sizeOf(g.m);
  const one = sizeOf(g.m) - p.experts * (g.m.blocks[0].experts[0].a.v.length + g.m.blocks[0].experts[0].b.v.length + g.m.blocks[0].experts[0].up.v.length);
  const active = one + ((all - one) * top) / p.experts;
  const steps = g.load;
  return (
    <Bench p={p} steps={g.t}
      stage={
        <div className="space-y-4">
          <Training g={g} playing={p.playing} set={set} />
          <div className="space-y-3 rounded-lg bg-bench-deep p-4">
            <p className="text-sm text-bench-soft">Colour: the expert that has most to say about each word. Tap a word.</p>
            <Tokens label="Words of the sentence, coloured by expert" names={ids.map((i) => text.vocab[i])} at={at} onPick={(i) => set({ at: i })} color={(i) => COLORS[best(share[i])]} />
            <Odds items={liked[at].map((v, e) => ({ name: `Expert ${e + 1}`, p: v, color: share[at][e] > 0 ? COLORS[e] : C.line, note: share[at][e] > 0 ? pct(share[at][e]) : "asleep" }))} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg bg-bench-deep p-4"><p className="mb-2 text-sm text-bench-soft">Share of the work, and the words each expert is called for</p>
              <ul className="space-y-2 text-sm">{load.map((v, e) => { const mine = [...calls[e]].filter(([, c]) => c > 1).map(([i, c]) => ({ i, c: c / often.get(i)! , n: c })).sort((a, b) => b.c * Math.sqrt(b.n) - a.c * Math.sqrt(a.n)).slice(0, 5); return <li key={e} className="grid grid-cols-[2.6rem_1fr] items-start gap-3"><b style={{ color: COLORS[e] }} className="tabular-nums">{pct(v)}</b><span><span className="mb-1 block h-2.5 rounded-sm" style={{ width: `${Math.max(1, v * 100)}%`, background: COLORS[e] }} />{mine.length ? mine.map((x) => text.vocab[x.i]).join(", ") : <span className="text-bench-soft">hardly ever called</span>}</span></li>; })}</ul>
            </div>
            <div className="space-y-4">
              <Trend series={range(p.experts).map((e) => ({ v: steps.map((l) => l[e] ?? 0), color: COLORS[e] }))} label="Share of the tokens sent to each expert over the last training steps" h={150} max={1} xName="last 150 steps: share of tokens per expert" />
              <Losses g={g} />
            </div>
          </div>
        </div>
      }
      readout={[{ label: "Training steps", value: g.t }, { label: "Surprise, new text", value: bits(g.now[1]), tone: "neg" }, { label: "Busiest expert", value: pct(Math.max(...load)), tone: "pos" }, { label: "Fair share", value: pct(1 / p.experts) }, { label: "Learned numbers", value: all.toLocaleString("en") }, { label: "Used per token", value: Math.round(active).toLocaleString("en"), tone: "goal" }]}
      say={g.t === 0 ? "An untrained router. Its choices mean nothing yet. Train it and watch the experts divide the vocabulary among themselves." : Math.max(...load) > 1.7 / p.experts ? "One expert does far more than its part. On real hardware the others would wait for it. Raise the balance cost." : "Nobody told the experts which words are theirs. The router and the experts worked it out while learning to predict the next word."}
    >
      <Slider label="Experts" min={2} max={8} step={1} value={p.experts} onChange={(experts) => set({ experts })} />
      <Slider label="Awake per token (top-k)" min={1} max={4} step={1} value={top} onChange={(v) => set({ top: v })} />
      <Slider label="Cost for uneven work" min={0} max={0.5} step={0.05} value={p.balance} onChange={(balance) => set({ balance })} />
      <Slider label="Starting weights" min={1} max={9} step={1} value={p.seed} onChange={(seed) => set({ seed })} />
      <Wide><Choice label="Sentence" value={String(p.line)} options={SAMPLES.map((s, i) => [String(i), s] as const)} onChange={(v) => set({ line: +v })} /></Wide>
    </Bench>
  );
}
