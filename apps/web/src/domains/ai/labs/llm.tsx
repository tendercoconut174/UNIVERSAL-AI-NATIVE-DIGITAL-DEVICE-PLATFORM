"use client";

import { useMemo } from "react";
import { fmt } from "@/lib/utils";
import { BANDS, BUILDS, cacheSize, cleanPile, collapse, countWeights, cutScore, drawFrom, fillForms, findLines, finderScore, findNear, formOdds, FORM_STEPS, gradeAssistant, hears, layersNeeded, limited, LINES, linesOf, HANDBOOK, nameFrames, NEXT, pairsOf, QUESTIONS, readPile, rightLine, rotary, sightMap, solveSums, speak, spectrogram, trulyNear, turnBy, turnSpeed, webOf, webPile, webScore, type Cut, type Finder, type PageKind, type Sight } from "../lib/modern";
import { cosine, range, rng, sum, type Vec } from "../lib/ml";
import { Bench, C, Choice, Dot, HUES, LabButton, Handle, Note, Odds, Pixels, Plot, Seg, Slider, Toggle, Trend, useParams, Wide } from "./kit";

const pct = (v: number, d = 0) => `${fmt(v * 100, d)}%`;
const whole = (v: number) => Math.round(v).toLocaleString("en");
const big = (v: number) => (v >= 1e9 ? `${fmt(v / 1e9, 2)} billion` : v >= 1e6 ? `${fmt(v / 1e6, 1)} million` : whole(v));
const gigabytes = (v: number) => (v >= 1e9 ? `${fmt(v / 1e9, 1)} GB` : `${fmt(v / 1e6, 0)} MB`);
const pick = (vs: (string | number)[]) => vs.map((v) => [String(v), String(v)] as const);

/* ------------------------------------------------------- cheaper attention */
const LONG = 24;
export function CheapAttention() {
  const [p, set] = useParams({ kind: "window" as string, w: 4, layers: 2, tokens: 100000, kv: 32 });
  const kind = p.kind as Sight, map = sightMap(kind, p.w, LONG), known = hears(map, p.layers)[p.layers - 1], wide = p.w * 1000;
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="mx-auto w-full max-w-72"><p className="mb-1 text-sm text-bench-soft">Who looks at whom: one row per word</p><Pixels m={map} label={`Table of ${LONG} words. Bright squares are pairs that are compared.`} /></div>
          <div><p className="mb-1 text-sm text-bench-soft">What the last word has heard of after {p.layers} {p.layers === 1 ? "layer" : "layers"}</p>
            <div className="grid grid-cols-6 gap-1.5">{range(LONG).map((i) => <span key={i} className={`rounded-md border py-1.5 text-center text-sm ${known.includes(i) ? "border-goal text-goal" : "border-bench-line text-bench-soft"}`}>{i + 1}</span>)}</div>
          </div>
        </div>
      }
      readout={[{ label: "Layers until the last word hears of the first", value: layersNeeded(map), tone: "goal" }, { label: `Pairs per layer in ${whole(p.tokens)} tokens`, value: big(pairsOf(kind, wide, p.tokens)), tone: "pos" }, { label: "Memory for keys and values", value: gigabytes(cacheSize(p.tokens, p.kv, kind === "window" ? wide : Infinity)), tone: "neg" }]}
      say={kind === "full" ? "Everybody looks at all earlier words. It is exact, and the table grows with the square of the length." : kind === "window" ? "Each word sees only its neighbourhood. News from far away has to be passed on, layer by layer." : `Words 1, ${p.w + 1}, ${2 * p.w + 1} and so on are seen by all. One jump is enough to reach the beginning, but only for what these words have noted down.`}
    >
      <Wide><Choice label="Each word may look at" value={p.kind} options={[["full", "All earlier words"], ["window", "A window"], ["marks", "A window and some marks"]]} onChange={(k) => set({ kind: k })} /></Wide>
      <Slider label="Size of the window" min={2} max={8} step={1} value={p.w} show={(v) => `${v}, or ${v},000 in the long text`} onChange={(w) => set({ w })} />
      <Slider label="Layers" min={1} max={12} step={1} value={p.layers} onChange={(layers) => set({ layers })} />
      <Choice label="Length of the long text" value={String(p.tokens)} options={[["10000", "10,000"], ["100000", "100,000"], ["1000000", "1,000,000"]]} onChange={(v) => set({ tokens: +v })} />
      <Choice label="Heads with their own keys and values" value={String(p.kv)} options={[["32", "All 32"], ["8", "8, shared"], ["1", "1 for all"]]} onChange={(v) => set({ kv: +v })} />
    </Bench>
  );
}

/* -------------------------------------------------------- turned positions */
export function TurnedPositions() {
  const [p, set] = useParams({ place: 5, gap: 3, pair: 0, stretch: 1 });
  const dim = 8, q = [1, 0], k = [0.8, 0.6], speed = turnSpeed(p.pair, dim, p.stretch), a = turnBy(q, p.place * speed), b = turnBy(k, (p.place + p.gap) * speed);
  const long = range(dim).map((i) => +(i % 2 === 0)), at = (d: number) => cosine(rotary(long, p.place, p.stretch), rotary(long, p.place + d, p.stretch));
  const score = (u: Vec, v: Vec) => u[0] * v[0] + u[1] * v[1];
  return (
    <Bench p={p}
      stage={
        <div className="grid gap-5 sm:grid-cols-2">
          <Plot x={[-1.25, 1.25]} y={[-1.25, 1.25]} w={320} h={320} label="Query and key, turned by their places">
            <Seg a={[0, 0]} b={[q[0], q[1]]} color={C.pos} dash="4 4" opacity={0.5} /><Seg a={[0, 0]} b={[k[0], k[1]]} color={C.neg} dash="4 4" opacity={0.5} />
            <Seg a={[0, 0]} b={[a[0], a[1]]} color={C.pos} width={3.5} arrow /><Seg a={[0, 0]} b={[b[0], b[1]]} color={C.neg} width={3.5} arrow />
            <Note x={a[0]} y={a[1]} color={C.pos} dx={6} dy={-6}>query</Note><Note x={b[0]} y={b[1]} color={C.neg} dx={6} dy={14}>key</Note>
          </Plot>
          <Trend label="Likeness of two equal words, by the distance between them" h={220} min={-1} max={1.05} series={[{ v: range(41).map(at), color: C.goal, name: "all four pairs together" }]} xName="distance: 0 to 40 words" />
        </div>
      }
      readout={[{ label: "Score of this query and key", value: fmt(score(a, b), 3), tone: "goal" }, { label: "Before turning", value: fmt(score(q, k), 3) }, { label: "Turn per word", value: `${fmt((speed * 180) / Math.PI, 2)}°`, tone: "pos" }]}
      say="The dashed arrows are the words themselves. Each is turned by its place. The score depends on the angle between the two, and so only on how far apart the words stand."
    >
      <Slider label="Place of the query" min={0} max={200} step={1} value={p.place} onChange={(place) => set({ place })} />
      <Slider label="The key stands later by" min={0} max={40} step={1} value={p.gap} show={(v) => `${v} words`} onChange={(gap) => set({ gap })} />
      <Choice label="Pair of numbers" value={String(p.pair)} options={[["0", "1st, fast"], ["1", "2nd"], ["2", "3rd"], ["3", "4th, slow"]]} onChange={(v) => set({ pair: +v })} />
      <Choice label="Slow all turning down by" value={String(p.stretch)} options={[["1", "1"], ["4", "4"], ["16", "16"]]} onChange={(v) => set({ stretch: +v })} />
    </Bench>
  );
}

/* --------------------------------------------------------- size of a model */
export function ModelSize() {
  const [p, set] = useParams({ base: "gpt2" as string, width: 1, layers: 1, bits: 16 });
  const b = BUILDS[p.base], build = { ...b, width: b.width * p.width, ff: b.ff * p.width, layers: b.layers * p.layers }, parts = countWeights(build), total = sum(parts.map((x) => x.n));
  return (
    <Bench p={p}
      stage={<div><p className="mb-2 text-sm text-bench-soft">Where the weights are</p><Odds items={parts.filter((x) => x.n).map((x, i) => ({ name: x.name, p: x.n / total, note: `${big(x.n)}`, color: HUES[i] }))} /></div>}
      readout={[{ label: "Weights in total", value: whole(total), tone: "goal" }, { label: "Memory for the weights", value: gigabytes((total * p.bits) / 8), tone: "neg" }, { label: "Operations per token, about", value: big(2 * total), tone: "pos" }]}
      say={`${build.layers} layers, ${whole(build.width)} numbers per word, ${build.heads} heads, ${whole(build.vocab)} tokens in the vocabulary. The feed-forward layers hold ${pct(parts[2].n / total)} of all weights.`}
    >
      <Wide><Choice label="Start from" value={p.base} options={[["gpt2", "GPT-2 small"], ["llama2", "Llama 2 7B"], ["llama3", "Llama 3 8B"]]} onChange={(base) => set({ base })} /></Wide>
      <Choice label="Width" value={String(p.width)} options={[["1", "As it is"], ["2", "Double"], ["4", "Four times"]]} onChange={(v) => set({ width: +v })} />
      <Choice label="Layers" value={String(p.layers)} options={[["1", "As it is"], ["2", "Double"], ["4", "Four times"]]} onChange={(v) => set({ layers: +v })} />
      <Wide><Choice label="Bits per weight" value={String(p.bits)} options={pick([32, 16, 8, 4])} onChange={(v) => set({ bits: +v })} /></Wide>
    </Bench>
  );
}

/* ----------------------------------------------------------- drawing words */
export function DrawWords() {
  const [p, set] = useParams({ ask: "open" as string, temp: 1, k: 12, top: 1, min: 0, seed: 1 });
  const next = NEXT[p.ask], odds = limited(next.words.map((w) => w[1]), { temp: p.temp, k: p.k, top: p.top, min: p.min }), left = odds.filter((v) => v > 0).length;
  const r = rng(p.seed), drawn = range(200).map(() => drawFrom(odds, r)), silly = drawn.filter((i) => i > 8).length;
  return (
    <Bench p={p}
      stage={
        <>
          <p className="text-sm text-bench-soft">“{next.text} …”</p>
          <Odds items={next.words.map(([name], i) => ({ name, p: odds[i], color: odds[i] ? (i > 8 ? C.pos : C.goal) : C.line, note: odds[i] ? pct(odds[i], odds[i] < 0.1 ? 1 : 0) : "crossed out" }))} />
          <p className="text-sm text-bench-soft">Twelve draws: <span className="text-bench-ink">{drawn.slice(0, 12).map((i) => next.words[i][0]).join(", ")}</span></p>
        </>
      }
      readout={[{ label: "Words that can still be drawn", value: `${left} of 12`, tone: "goal" }, { label: "Different words in 200 draws", value: new Set(drawn).size, tone: "neg" }, { label: "Nonsense in 200 draws", value: silly, tone: "pos" }]}
      say={left === 1 ? "Only one word is left. The model will say the same thing every time." : silly ? "Now and then a nonsense word is drawn. In a long text that happens again and again, and the model has to continue from it." : "The nonsense words are out, and there is still a choice."}
    >
      <Wide><Choice label="Beginning of the sentence" value={p.ask} options={[["open", "Many good words"], ["sure", "One right word"]]} onChange={(ask) => set({ ask })} /></Wide>
      <Slider label="Temperature" min={0.1} max={3} step={0.1} value={p.temp} onChange={(temp) => set({ temp })} />
      <Slider label="Top-k: keep the best" min={1} max={12} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Slider label="Top-p: stop when together they reach" min={0.1} max={1} step={0.05} value={p.top} show={(v) => pct(v)} onChange={(top) => set({ top })} />
      <Slider label="Min-p: at least this share of the best" min={0} max={0.5} step={0.05} value={p.min} show={(v) => pct(v)} onChange={(min) => set({ min })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Draw again</LabButton>
    </Bench>
  );
}

/* ---------------------------------------------------------- cleaning a pile */
const KINDS: [PageKind, string][] = [["article", "Articles"], ["copy", "Copies"], ["spam", "Adverts"], ["exam", "Pages with the exam"]];
const pile = webPile();
export function CleanData() {
  const [p, set] = useParams({ alike: 2, spam: false, exam: false, budget: 1500 });
  const kept = useMemo(() => cleanPile(pile, { alike: p.alike, spam: p.spam, exam: p.exam }), [p.alike, p.spam, p.exam]);
  const [fresh, exam, unseen] = useMemo(() => readPile(kept, p.budget, [pile.fresh, pile.exam, pile.unseen]), [kept, p.budget]);
  const count = (k: PageKind, l = kept) => l.filter((x) => x.kind === k).length;
  return (
    <Bench p={p}
      stage={
        <>
          <div><p className="mb-2 text-sm text-bench-soft">What is left of the pile of {pile.pages.length} pages</p><Odds max={90} items={KINDS.map(([k, name], i) => ({ name, p: count(k), color: HUES[[2, 1, 0, 3][i]], note: `${count(k)} of ${count(k, pile.pages)}` }))} /></div>
          <div><p className="mb-2 text-sm text-bench-soft">Surprise after training, in bits per word (less is better)</p><Odds max={6} items={[{ name: "New text", p: fresh, note: fmt(fresh), color: C.goal }, { name: "The exam", p: exam, note: fmt(exam), color: C.pos }, { name: "A new exam", p: unseen, note: fmt(unseen), color: C.neg }]} /></div>
        </>
      }
      readout={[{ label: "Pages kept", value: kept.length }, { label: "Surprise at new text", value: `${fmt(fresh)} bits`, tone: "goal" }, { label: "The exam looks easier than a new one by", value: `${fmt(unseen - exam)} bits`, tone: "pos" }]}
      say={p.alike < 0.3 ? "This filter is far too strict. Pages that share a few phrases count as copies, and most articles are gone." : p.exam ? "The exam pages are out. Now the exam measures the same as a new one: what the model can do, not what it has read." : count("spam") || p.alike > 1 ? "The model may read only a fixed number of words. Every copy and every advert takes the place of something new." : "Cleaner text, better model, for the same number of words. But the exam is still in the pile."}
    >
      <Wide><Choice label="Remove copies" value={String(p.alike)} options={[["2", "No"], ["1", "Exact copies"], ["0.7", "Alike by 70%"], ["0.1", "Alike by 10%"]]} onChange={(v) => set({ alike: +v })} /></Wide>
      <Toggle label="Remove adverts" on={p.spam} onChange={(spam) => set({ spam })} />
      <Toggle label="Remove pages with exam questions" on={p.exam} onChange={(exam) => set({ exam })} />
      <Wide><Choice label="Words the model may read" value={String(p.budget)} options={[["1000", "1,000"], ["1500", "1,500"], ["3000", "3,000"]]} onChange={(v) => set({ budget: +v })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------------ step by step */
export function StepByStep() {
  const [p, set] = useParams({ long: 6, slip: 0.05, depth: 2, votes: 1 });
  const s = useMemo(() => solveSums({ long: p.long, slip: p.slip, depth: p.depth, votes: p.votes }), [p.long, p.slip, p.depth, p.votes]);
  return (
    <Bench p={p}
      stage={
        <>
          <Odds items={[{ name: "Answer at once", p: s.direct, note: pct(s.direct), color: C.pos }, { name: "Step by step", p: s.written, note: pct(s.written), color: C.neg }, ...(p.votes > 1 ? [{ name: `Vote of ${p.votes}`, p: s.voted, note: pct(s.voted), color: C.goal }] : [])]} />
          <div><p className="mb-1 text-sm text-bench-soft">One of the 2,000 tasks: {s.example.ask}</p>
            <ol className="grid gap-x-6 font-mono text-sm sm:grid-cols-2">{s.example.steps.map((x, i) => <li key={i} className={x.ok ? "" : "text-pos"}>{i + 1}. {x.say}{x.ok ? "" : "  (slip)"}</li>)}</ol>
            <p className="mt-1 text-sm text-bench-soft">Right answer: {s.example.right}</p></div>
        </>
      }
      readout={[{ label: "Right at once", value: pct(s.direct), tone: "pos" }, { label: "Right step by step", value: pct(s.written), tone: "neg" }, { label: "Right with a vote", value: pct(s.voted), tone: "goal" }, { label: "Steps written per task", value: p.long * p.votes }]}
      say={p.long <= p.depth ? "The task is so short that it fits into the head. Writing it down gains nothing." : p.slip >= 0.2 ? "With so many slips, nearly every chain contains one, and the wrong answers outvote the right one." : p.votes > 1 ? "Wrong chains go wrong in different ways, right ones agree. So the most frequent answer is usually right." : "Answering at once, the solver has to guess everything that does not fit into its head. On paper, each step is easy."}
    >
      <Slider label="Sums in the task" min={1} max={12} step={1} value={p.long} onChange={(long) => set({ long })} />
      <Slider label="Sums that fit into the head" min={1} max={6} step={1} value={p.depth} onChange={(depth) => set({ depth })} />
      <Slider label="Chance of a slip at each sum" min={0} max={0.3} step={0.05} value={p.slip} show={(v) => pct(v)} onChange={(slip) => set({ slip })} />
      <Choice label="Chains that vote" value={String(p.votes)} options={pick([1, 3, 7, 15])} onChange={(v) => set({ votes: +v })} />
    </Bench>
  );
}

/* ----------------------------------------------------------- forced formats */
export function ForcedForm() {
  const [p, set] = useParams({ force: false, shown: false, temp: 1, at: 0 });
  const o = { temp: p.temp, shown: p.shown, force: p.force }, now = formOdds(p.at, o), all = useMemo(() => fillForms({ temp: p.temp, shown: p.shown, force: p.force }), [p.temp, p.shown, p.force]);
  return (
    <Bench p={p}
      stage={
        <>
          <div><p className="mb-2 text-sm text-bench-soft">Order: “two large red shirts”. What the model may write at step {p.at + 1}, {now.say}:</p>
            <Odds items={now.options.map((x) => ({ name: x.t.trim(), p: x.p, note: x.p ? pct(x.p) : "not allowed", color: x.fits ? C.goal : C.pos }))} /></div>
          <div><p className="mb-1 text-sm text-bench-soft">Four of the 500 answers</p><pre className="overflow-x-auto rounded-lg bg-bench-deep p-3 font-mono text-[0.8rem] leading-relaxed whitespace-pre-wrap">{all.first.join("\n")}</pre></div>
        </>
      }
      readout={[{ label: "Fit the schema", value: pct(all.valid), tone: "goal" }, { label: "Fit, and are also right", value: pct(all.right), tone: "neg" }]}
      say={p.force ? "Green is what the schema allows. Everything else is crossed out before the draw, so the form is always right. The content need not be." : p.shown ? "An example helps a lot, but there is no guarantee. One slip in eight steps is enough to break the whole answer." : "Orange pieces break the form: friendly words, other names, “large” for “L”. A program cannot read such an answer."}
    >
      <Toggle label="Enforce the schema" on={p.force} onChange={(force) => set({ force })} />
      <Toggle label="Show an example in the prompt" on={p.shown} onChange={(shown) => set({ shown })} />
      <Choice label="Temperature" value={String(p.temp)} options={pick([0.3, 1, 1.5])} onChange={(v) => set({ temp: +v })} />
      <Slider label="Look at step" min={1} max={FORM_STEPS} step={1} value={p.at + 1} onChange={(v) => set({ at: v - 1 })} />
    </Bench>
  );
}

/* ------------------------------------------------------------- graph search */
export function GraphSearch() {
  const [p, set] = useParams({ m: 3, wide: 5, levels: true, x: 0.45, y: -0.5 });
  const web = webOf(p.m), score = useMemo(() => webScore(web, p.wide, p.levels), [web, p.wide, p.levels]);
  const q = [p.x, p.y], f = findNear(web, q, p.wide, p.levels), near = trulyNear(web.pts, q, 5), hit = near.filter((i) => f.best.slice(0, 5).includes(i)).length;
  const links = useMemo(() => web.links[0].flatMap((js, i) => js.filter((j) => j > i || !web.links[0][j].includes(i)).map((j) => [i, j])), [web]);
  return (
    <Bench p={p}
      stage={
        <Plot x={[-1.05, 1.05]} y={[-1.05, 1.05]} w={520} h={440} axes={false} label="1,500 points linked to their neighbours, and the way of the search">
          {links.map(([i, j]) => <Seg key={`${i}-${j}`} a={web.pts[i] as [number, number]} b={web.pts[j] as [number, number]} color={C.line} width={0.7} />)}
          {web.pts.map((a, i) => <Dot key={i} x={a[0]} y={a[1]} r={web.top[i] === 2 ? 3.6 : web.top[i] ? 2.4 : 1.4} color={web.top[i] === 2 ? C.ink : C.soft} />)}
          {f.paths.map((path, l) => path.slice(1).map((b, i) => (l || i < path.length ? <Seg key={`${l}-${i}`} a={web.pts[path[i]] as [number, number]} b={web.pts[b] as [number, number]} color={[C.neg, C.pos, C.pos][l]} width={l ? 2.6 : 1.6} /> : null)))}
          {f.best.slice(0, 5).map((i) => <Dot key={`b${i}`} x={web.pts[i][0]} y={web.pts[i][1]} r={5} color={C.goal} />)}
          <Handle x={p.x} y={p.y} label="The question" color={C.goal} onMove={(v) => set({ x: v.x, y: v.y })} />
        </Plot>
      }
      readout={[{ label: "Points looked at", value: `${f.looked} of 1,500`, tone: "pos" }, { label: "Of the 5 nearest, found", value: `${hit} of 5`, tone: "goal" }, { label: "Found in 80 searches", value: pct(score.found, 1), tone: "goal" }, { label: "Looked at on average", value: fmt(score.looked, 0) }]}
      say={p.m === 1 ? "With a single link per point, the web falls apart into islands. The search gets stuck on the first one." : p.levels ? "Orange is the way over the upper levels: few points, long jumps. Blue is the careful search on the ground." : "Without the upper levels, the search has to walk the whole way in small steps."}
    >
      <Slider label="Links per point" min={1} max={6} step={1} value={p.m} onChange={(m) => set({ m })} />
      <Choice label="Candidates kept during the search" value={String(p.wide)} options={pick([5, 10, 30])} onChange={(v) => set({ wide: +v })} />
      <Toggle label="Upper levels with long links" on={p.levels} onChange={(levels) => set({ levels })} />
    </Bench>
  );
}

/* --------------------------------------------------------- cutting documents */
export function CutDocuments() {
  const [p, set] = useParams({ how: "words" as string, size: 10, lap: 0, title: false, k: 1, ask: 0 });
  const o: Cut = { how: p.how as Cut["how"], size: p.size, lap: Math.min(p.lap, p.size - 1), title: p.title }, s = cutScore(o, p.k), q = QUESTIONS[p.ask], answer = linesOf(HANDBOOK[q.page].text)[q.line];
  return (
    <Bench p={p}
      stage={
        <>
          <div><p className="mb-1 text-sm text-bench-soft">{q.q} <span className="text-bench-ink">The sentence needed: “{answer}”</span></p>
            <ul className="space-y-2">{s.best[p.ask].map((i) => <li key={i} className={`rounded-lg border p-2.5 text-sm ${s.pieces[i].text.includes(answer) ? "border-goal" : "border-bench-line"}`}>{s.pieces[i].text}</li>)}</ul></div>
          <div><p className="mb-1.5 text-sm text-bench-soft">All {QUESTIONS.length} questions. Green: the whole sentence was found</p>
            <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-14">{s.hits.map((h, i) => <button key={i} type="button" onClick={() => set({ ask: i })} aria-label={`Question ${i + 1}: ${h ? "found" : "not found"}`} aria-pressed={i === p.ask} className={`min-h-10 rounded-md border text-sm ${h ? "border-goal text-goal" : "border-pos text-pos"} ${i === p.ask ? "bg-bench-raise" : ""}`}>{i + 1}</button>)}</div></div>
        </>
      }
      readout={[{ label: "Whole answer found", value: `${s.hits.filter(Boolean).length} of ${QUESTIONS.length}`, tone: "goal" }, { label: "Pieces in the index", value: s.pieces.length }, { label: "Words sent per question", value: fmt(s.sent, 0), tone: "pos" }]}
      say={p.how === "words" ? (p.size <= 15 ? "Such short pieces cut through sentences. The half that matches the question is often not the half with the answer." : o.lap ? "The pieces overlap, so a sentence cut by one border is whole in the next piece." : "Longer pieces cut fewer sentences, but each one mixes several subjects and costs more words.") : p.how === "lines" ? (p.title ? "Single sentences with their heading: short, and each says what it is about." : "“It weighs 310 grams.” What does? Alone, such a sentence cannot be found.") : "One piece for each section, as the author divided the text."}
    >
      <Wide><Choice label="Cut" value={p.how} options={[["words", "After a number of words"], ["lines", "After each sentence"], ["pages", "At each heading"]]} onChange={(how) => set({ how })} /></Wide>
      {p.how === "words" && <><Choice label="Words per piece" value={String(p.size)} options={pick([10, 25, 60])} onChange={(v) => set({ size: +v })} /><Choice label="Words that overlap" value={String(p.lap)} options={pick([0, 5, 15])} onChange={(v) => set({ lap: +v })} /></>}
      <Toggle label="Put the heading in front of each piece" on={p.title} onChange={(title) => set({ title })} />
      <Choice label="Pieces to send" value={String(p.k)} options={pick([1, 3])} onChange={(v) => set({ k: +v })} />
    </Bench>
  );
}

/* --------------------------------------------------------------- reranking */
export function Rerank() {
  const [p, set] = useParams({ how: "meaning" as string, again: 0, ask: 11 });
  const how = p.how as Finder, q = QUESTIONS[p.ask], order = findLines(q.q, how, p.again), right = rightLine(q), s = finderScore(how, p.again);
  return (
    <Bench p={p}
      stage={
        <>
          <p className="text-sm text-bench-soft">Question: <span className="text-bench-ink">{q.q}</span></p>
          <ol className="space-y-1.5">{order.slice(0, 5).map((i, n) => <li key={i} className={`flex gap-3 rounded-lg border p-2.5 text-sm ${i === right ? "border-goal text-goal" : "border-bench-line"}`}><b className="tabular-nums">{n + 1}</b>{LINES[i].text}</li>)}</ol>
          <div><p className="mb-1.5 text-sm text-bench-soft">Place of the right sentence for each question. Tap one to see it</p>
            <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-14">{s.places.map((n, i) => <button key={i} type="button" onClick={() => set({ ask: i })} aria-label={`Question ${i + 1}: place ${n}`} aria-pressed={i === p.ask} className={`min-h-10 rounded-md border text-sm ${n === 1 ? "border-goal text-goal" : "border-pos text-pos"} ${i === p.ask ? "bg-bench-raise" : ""}`}>{n}</button>)}</div></div>
        </>
      }
      readout={[{ label: "Right sentence in first place", value: `${s.first} of ${QUESTIONS.length}`, tone: "goal" }, { label: "Among the first three", value: `${s.top} of ${QUESTIONS.length}`, tone: "neg" }, { label: "Sentences read carefully", value: p.again }]}
      say={p.again ? "The careful reader sees question and sentence together. It notices a wrong product, or a sentence that has no answer of the right kind." : how === "words" ? "Exact words: strong on product numbers, blind to “mend” when you ask for “fix”." : how === "meaning" ? "Meaning: it knows that “fix” and “mend” are related, but all products look the same to it." : "Both lists are merged by place. What stands high in both moves up."}
    >
      <Wide><Choice label="Search by" value={p.how} options={[["words", "Exact words"], ["meaning", "Meaning"], ["both", "Both, merged"]]} onChange={(h) => set({ how: h })} /></Wide>
      <Wide><Choice label="Rerank: read the best ones again, with care" value={String(p.again)} options={[["0", "No"], ["2", "The first 2"], ["5", "The first 5"]]} onChange={(v) => set({ again: +v })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------------- grading answers */
export function GradeRag() {
  const [p, set] = useParams({ k: 1, floor: 0, loose: true });
  const g = gradeAssistant({ k: p.k, floor: p.floor, loose: p.loose });
  return (
    <Bench p={p}
      stage={
        <>
          <Odds items={[{ name: "Recall", p: g.recall, note: pct(g.recall), color: C.neg }, { name: "Faithful", p: g.faithful, note: pct(g.faithful), color: C.pos }, { name: "Right", p: g.right, note: pct(g.right), color: C.goal }]} />
          <ul className="max-h-96 space-y-2 overflow-y-auto pr-1" tabIndex={0} aria-label="All questions and answers">{g.marks.map((m) => <li key={m.q} className={`rounded-lg border p-2.5 text-sm ${m.right ? "border-goal" : "border-pos"}`}><b>{m.q}</b><br />{m.claims.length ? m.claims.map((c, i) => <span key={i} className={c.covered ? "" : "text-pos underline decoration-dotted"}>{c.t} </span>) : m.answer}<span className="block text-xs text-bench-soft">{m.known ? `right sentence in place ${m.place}` : "not in the handbook"} · {m.right ? "right" : "wrong"}</span></li>)}</ul>
        </>
      }
      readout={[{ label: "Recall: right sentence was sent", value: pct(g.recall), tone: "neg" }, { label: "Faithful: claims covered by the source", value: pct(g.faithful), tone: "pos" }, { label: "Right answers", value: pct(g.right), tone: "goal" }]}
      say={p.loose ? "Underlined claims stand in no passage. They sound helpful, and nobody can check them." : p.floor === 0 ? "Everything it says is in the handbook. But it also answers when the handbook has nothing on the question." : g.recall < 1 ? "Some answers fail because the right sentence was never sent. That is a fault of the search." : p.floor > 0.7 ? "It is too careful now, and gives up on a question that it could have answered." : "The search finds it, the answer sticks to it, and strange questions are turned down."}
    >
      <Choice label="Sentences sent" value={String(p.k)} options={pick([1, 3, 10])} onChange={(v) => set({ k: +v })} />
      <Choice label="Say “I cannot find that”" value={String(p.floor)} options={[["0", "Never"], ["0.5", "If the match is poor"], ["0.8", "Unless it is good"]]} onChange={(v) => set({ floor: +v })} />
      <Wide><Toggle label="The model likes to add something" on={p.loose} onChange={(loose) => set({ loose })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------------------- hearing */
export function Hearing() {
  const [p, set] = useParams({ word: "aeiou" as string, noise: 0, wide: 30 });
  const spec = useMemo(() => spectrogram(speak(p.word, p.noise), p.wide), [p.word, p.noise, p.wide]), frames = nameFrames(spec), top = Math.max(...spec.flat());
  const picture = [...range(BANDS.length)].reverse().map((b) => spec.map((col) => col[b])), said = p.word.replaceAll("-", "");
  return (
    <Bench p={p}
      stage={
        <>
          <div><p className="mb-1 text-sm text-bench-soft">Spectrogram: time runs to the right, low pitches at the bottom, bright means loud</p><Pixels m={picture} top={top} label={`Spectrogram of the spoken vowels ${said}`} /></div>
          <div><p className="mb-1 text-sm text-bench-soft">The best letter for each column. A dash means silence</p><p className="font-mono text-base break-all">{frames}</p></div>
          <p className="text-sm text-bench-soft">Repeats joined, dashes dropped: <b className="font-mono text-lg text-goal">{collapse(frames) || "nothing"}</b></p>
        </>
      }
      readout={[{ label: "Spoken", value: said }, { label: "Heard", value: collapse(frames) || "nothing", tone: collapse(frames) === said ? "goal" : "pos" }, { label: "Columns", value: spec.length }]}
      say={collapse(frames) === said ? "Each vowel has two strong pitches of its own, and you can see them as two bright lines." : p.word === "aa" ? "Two a's without a pause look exactly like one long a. Joining the repeats makes one of them." : p.wide < 20 ? "The pieces of sound are so short that the pitch is blurred. A little noise is enough to confuse the letters." : p.wide > 100 ? "The pieces are so long that neighbouring letters run into each other." : "The noise hides the two lines in some columns, and wrong letters slip in between."}
    >
      <Wide><Choice label="Say" value={p.word} options={[["aeiou", "a e i o u"], ["aia", "a i a"], ["aa", "a a, run together"], ["a-a", "a a, apart"]]} onChange={(word) => set({ word })} /></Wide>
      <Choice label="Noise" value={String(p.noise)} options={[["0", "None"], ["1.5", "Some"], ["3", "A lot"]]} onChange={(v) => set({ noise: +v })} />
      <Choice label="Length of each piece of sound" value={String(p.wide)} options={[["8", "8 ms"], ["30", "30 ms"], ["250", "250 ms"]]} onChange={(v) => set({ wide: +v })} />
    </Bench>
  );
}
