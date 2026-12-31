"use client";

import { useMemo } from "react";
import { attention, cosine, entropy, learnMerges, matmul, mean, nextToken, pick, positional, range, rng, softmax, tokenize, trainNGram, type Mat, type Vec } from "@/domains/ai/lib/ml";
import { LESSONS_QA, STORY, words } from "@/domains/ai/lib/story";
import { cn, fmt } from "@/lib/utils";
import { Bench, C, Cells, Choice, Curve, HUES, LabButton, Note, Odds, Pixels, Plot, Seg, Slider, Toggle, Transport, Wide, useParams, useTicker } from "./kit";

const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;

/* ------------------------------------------------------------ tokenization */
const FULL = learnMerges(STORY, 400);
export function Tokenizer() {
  const [p, set] = useParams({ merges: 40, text: "The lighthouse keeper lit the lamps. Unbelievable!" as string });
  const n = Math.min(p.merges, FULL.merges.length);
  const m = FULL.merges.slice(0, n);
  const tokens = tokenize(p.text, m);
  const letters = new Set(FULL.vocab.filter((v) => [...v].length === 1)).size;
  const last = m.slice(-6).reverse();
  return (
    <Bench p={p}
      stage={
        <>
          <label className="block text-sm text-bench-soft">Type anything
            <textarea value={p.text} maxLength={300} rows={2} spellCheck={false} onChange={(e) => set({ text: e.target.value })} className="mt-1.5 block w-full resize-y rounded-lg border border-bench-line bg-bench-deep p-3 text-base text-bench-ink" />
          </label>
          <p className="flex min-h-24 flex-wrap content-start gap-1 rounded-lg bg-bench-deep p-3 font-mono text-[0.95rem]" aria-label="The text cut into tokens">
            {tokens.map((t, i) => <span key={i} className="rounded px-1.5 py-0.5 text-bench" style={{ background: HUES[i % HUES.length] }}>{t.replace("_", "␣")}</span>)}
          </p>
          <div className="text-sm"><p className="mb-1.5 text-bench-soft">Latest pairs glued together</p><p className="flex flex-wrap gap-1.5 font-mono">{last.length ? last.map(([a, b], i) => <span key={i} className="rounded bg-bench-raise px-2 py-1">{a.replace("_", "␣")} + {b.replace("_", "␣")}</span>) : "none yet"}</p></div>
        </>
      }
      readout={[{ label: "Characters", value: [...p.text].length }, { label: "Tokens", value: tokens.length, tone: "goal" }, { label: "Characters per token", value: tokens.length ? fmt([...p.text].length / tokens.length, 1) : "–" }, { label: "Vocabulary", value: (letters + n).toLocaleString("en"), tone: "pos" }]}
      say={n === 0 ? "No pairs learned yet, so every letter is its own token. ␣ marks the start of a word." : "The pairs were learned from a short story about a lighthouse. Words from the story become single tokens. Words it never met fall apart into pieces."}
    >
      <Wide><Slider label="Pairs glued so far" min={0} max={FULL.merges.length} step={1} value={n} onChange={(merges) => set({ merges })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------------- self-attention */
const TOK = ["hungry", "cats", "chase", "mice"];
const X0: Mat = [[0.2, 1.2, 0, 0.3], [1.3, 0.2, 0, 1], [0, 0.1, 1.3, 0.2], [1.2, 0, 0.2, -0.8]];
const WQ: Mat = [[0.2, 1.2, 0], [1.4, 0, 0.1], [0.9, 0, 1.1], [0, 0.4, 0]];
const WK: Mat = [[1.5, 0.1, 0.2], [0, 1.2, 0.1], [0, 0.2, 1.3], [0.2, 0, 0.4]];
const WV: Mat = [[1, 0, 0.2, 0], [0, 1, 0, 0.2], [0, 0.1, 1, 0], [0.2, 0, 0, 1]];
const FEAT = ["noun", "quality", "action", "hunter"];
const START_X: Record<string, number> = Object.fromEntries(X0.flat().map((v, i) => [`x${i}`, v]));
const STEPS = [
  "Four words, each a row of numbers. The labels are ours, to make them readable. Tap a number to change it.",
  "Each row is multiplied by three learned matrices. Out come a query (what I look for), a key (what I offer) and a value (what I pass on).",
  "Every query meets every key: a dot product, divided by √3. Row = the word that asks, column = the word that answers.",
  "Softmax turns each row into shares that add up to 1.",
  "Each word collects the values of the others, weighted by its shares. Compare with step 1: “hungry” now carries “noun”, because it looked at “cats”.",
];
export function SelfAttention() {
  const [p, set] = useParams({ at: 0, causal: false, sharp: 1, playing: false });
  const [x, setX] = useParams(START_X);
  const X = X0.map((r, i) => r.map((_, j) => x[`x${i * 4 + j}`]));
  const [Q, K, V] = [matmul(X, WQ).map((r) => r.map((v) => v * p.sharp)), matmul(X, WK), matmul(X, WV)];
  const a = attention(Q, K, V, p.causal);
  useTicker(p.playing, () => (p.at >= 4 ? set({ playing: false }) : set({ at: p.at + 1 })), 0.5);
  const box = (on: boolean, title: string, body: React.ReactNode) => <figure className={cn("min-w-0 transition-opacity duration-500", !on && "opacity-15")}><figcaption className="mb-1 text-sm font-semibold">{title}</figcaption>{body}</figure>;
  return (
    <Bench p={{ ...p, ...x }}
      stage={
        <div className="space-y-4 rounded-lg bg-bench-deep p-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {box(true, "Words in, X", <Cells label="Input vectors" m={X} rows={TOK} cols={FEAT} max={1.5} size={44} onCell={(i, j) => { const v = X[i][j]; setX({ [`x${i * 4 + j}`]: v >= 1.4 ? -1 : Math.round((v + 0.5) * 10) / 10 }); }} />)}
            {box(p.at >= 4, "Words out", <Cells label="Output vectors" m={a.out} rows={TOK} cols={FEAT} max={1.5} size={44} />)}
          </div>
          <div className="grid grid-cols-3 gap-4">
            {box(p.at >= 1, "Queries, Q", <Cells label="Queries" m={Q} max={2} size={40} />)}
            {box(p.at >= 1, "Keys, K", <Cells label="Keys" m={K} max={2} size={40} />)}
            {box(p.at >= 1, "Values, V", <Cells label="Values" m={V} max={2} size={40} />)}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {box(p.at >= 2, "Scores, QKᵀ/√3", <Cells label="Scores" m={a.scores} rows={TOK} cols={TOK} max={2.5} size={44} />)}
            {box(p.at >= 3, "Shares, after softmax", <Cells label="Attention shares" m={a.weights} rows={TOK} cols={TOK} max={1} digits={2} size={44} />)}
          </div>
        </div>
      }
      say={STEPS[p.at]}
    >
      <Wide><Transport play="Play the steps" playing={p.playing} onPlay={(playing) => set(playing && p.at >= 4 ? { playing, at: 0 } : { playing })} onStep={() => set({ at: (p.at + 1) % 5 })} onReset={() => { setX(START_X); set({ at: 0, playing: false, sharp: 1, causal: false }); }} /></Wide>
      <Slider label="Step" min={0} max={4} step={1} value={p.at} onChange={(at) => set({ at, playing: false })} show={(v) => `${v + 1} of 5`} />
      <Slider label="Scale of the queries" min={0} max={4} step={0.1} value={p.sharp} onChange={(sharp) => set({ sharp })} />
      <Toggle label="Hide later words (as a language model must)" on={p.causal} onChange={(causal) => set({ causal })} />
    </Bench>
  );
}

/* -------------------------------------------------------------- multi-head */
const SENTENCES: Record<string, string[]> = {
  fox: "the quick fox saw the lazy dog and the fox ran".split(" "),
  girl: "a small girl lit the old lamp and the girl smiled".split(" "),
};
const KIND: Record<string, "noun" | "quality" | "verb" | "small"> = { quick: "quality", lazy: "quality", small: "quality", old: "quality", fox: "noun", dog: "noun", girl: "noun", lamp: "noun", saw: "verb", ran: "verb", lit: "verb", smiled: "verb" };
const HEADS = [
  { name: "The word before", why: "Query: my position minus one. Key: your position." },
  { name: "The same word", why: "Query: who I am. Key: who you are. Repeats find each other." },
  { name: "What am I describing?", why: "Qualities look for the next noun. Everything else looks at itself." },
  { name: "Who does it?", why: "Verbs look for the noun just before them. Everything else looks at itself." },
];
function headMaps(s: string[]): Mat[] {
  const near = (i: number, j: number, want: "noun", dir: 1 | -1) => (KIND[s[j]] === want && (j - i) * dir > 0 ? 6 - 1.6 * Math.abs(j - i) + 3 : 0);
  const score = [
    (i: number, j: number) => 7 * +(j === Math.max(0, i - 1)),
    (i: number, j: number) => 6 * +(s[i] === s[j]),
    (i: number, j: number) => (KIND[s[i]] === "quality" ? near(i, j, "noun", 1) : 7 * +(i === j)),
    (i: number, j: number) => (KIND[s[i]] === "verb" ? near(i, j, "noun", -1) : 7 * +(i === j)),
  ];
  return score.map((f) => s.map((_, i) => softmax(s.map((_, j) => f(i, j)))));
}
export function MultiHead() {
  const [p, set] = useParams({ text: "fox" as string, head: 0, word: 2, h0: true, h1: true, h2: true, h3: true });
  const s = SENTENCES[p.text];
  const maps = useMemo(() => headMaps(s), [s]);
  const on = [p.h0, p.h1, p.h2, p.h3];
  const X = (i: number) => 28 + i * 50.5;
  const i = Math.min(p.word, s.length - 1);
  return (
    <Bench p={p}
      stage={
        <>
          <svg viewBox="0 0 560 190" role="group" aria-label={`Where the word ${s[i]} looks, one colour per head`} className="w-full rounded-lg bg-bench-deep select-none">
            {maps.map((m, h) => on[h] && s.map((_, j) => m[i][j] > 0.04 && (j === i
              ? <circle key={`${h}${j}`} cx={X(i)} cy={138 - h * 9} r={5} fill="none" stroke={HUES[h]} strokeWidth={1 + 5 * m[i][j]} opacity={0.9} />
              : <path key={`${h}${j}`} d={`M${X(i)} 150C${X(i)} ${128 - Math.abs(i - j) * 13 - h * 7} ${X(j)} ${128 - Math.abs(i - j) * 13 - h * 7} ${X(j)} 150`} fill="none" stroke={HUES[h]} strokeWidth={1 + 6 * m[i][j]} opacity={0.35 + 0.6 * m[i][j]} />)))}
            {s.map((w, j) => (
              <g key={j} role="button" tabIndex={0} aria-label={`Look from ${w}`} className="cursor-pointer" onClick={() => set({ word: j })} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), set({ word: j }))}>
                <rect x={X(j) - 24} y={152} width={48} height={28} rx={5} fill={j === i ? C.ink : C.raise} /><text x={X(j)} y={171} textAnchor="middle" fontSize={w.length > 6 ? 12 : 14} fontWeight={600} fill={j === i ? C.bench : C.ink}>{w}</text>
              </g>
            ))}
          </svg>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {maps.map((m, h) => (
              <figure key={h} className={cn(!on[h] && "opacity-25")}>
                <Pixels m={m} signed label={`Attention of head ${h + 1}`} />
                <figcaption className="mt-1.5 text-xs leading-snug"><b style={{ color: HUES[h] }}>Head {h + 1}.</b> {HEADS[h].name}</figcaption>
              </figure>
            ))}
          </div>
        </>
      }
      say={<>Tap a word to see where it looks. Rows are the words that ask, columns the words they look at. {on.map((v, h) => v && <span key={h} className="block" style={{ color: HUES[h] }}>Head {h + 1}: {HEADS[h].why}</span>)}</>}
    >
      <Wide><Choice label="Sentence" value={p.text} options={[["fox", "The fox"], ["girl", "The girl"]]} onChange={(text) => set({ text })} /></Wide>
      {on.map((v, h) => <Toggle key={h} label={`Head ${h + 1}: ${HEADS[h].name.toLowerCase()}`} on={v} onChange={(x) => set({ [`h${h}`]: x })} />)}
    </Bench>
  );
}

/* ----------------------------------------------------- positional encoding */
export function Positional() {
  const [p, set] = useParams({ pos: 20, dim: 32, use: true, swap: false });
  const N = 60;
  const M = useMemo(() => range(N).map((i) => positional(i, p.dim)), [p.dim]);
  const sim = M.map((r) => cosine(r, M[p.pos]));
  const E: Record<string, Vec> = { dog: [1, 0, 0.2], bites: [0, 1, 0.1], man: [0.3, 0.1, 1] };
  const order = p.swap ? ["man", "bites", "dog"] : ["dog", "bites", "man"];
  const enc = order.map((w, i) => (p.use ? E[w].map((v, k) => v + 0.9 * positional(i, 4)[k]) : E[w]));
  const out = attention(enc, enc, enc).out[order.indexOf("bites")];
  return (
    <Bench p={p}
      stage={
        <>
          <div className="relative">
            <Pixels m={M[0].map((_, d) => M.map((r) => r[d]))} signed label="Every column is the fingerprint of one position" className="h-44" />
            <span className="pointer-events-none absolute inset-y-0 border-2 border-goal" style={{ left: `${(p.pos / N) * 100}%`, width: `${100 / N}%` }} />
            <p className="mt-1.5 flex justify-between text-xs text-bench-soft"><span>position 0</span><span>each column is one position, each row one dimension</span><span>59</span></p>
          </div>
          <Plot x={[0, N - 1]} y={[-0.4, 1.05]} h={170} xLabel="position" yLabel={`likeness to position ${p.pos}`} label="How similar each position is to the chosen one">
            <Curve pts={sim.map((v, i) => [i, v])} color={C.pos} /><Seg a={[p.pos, -1]} b={[p.pos, 1]} color={C.goal} />
          </Plot>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-bench-deep p-4">
            <p className="text-lg font-semibold">{order.join(" ")}</p>
            <div className="w-52"><Cells label="What bites knows after attention" m={[out]} rows={["bites →"]} max={1.2} digits={3} size={46} /></div>
          </div>
        </>
      }
      say={p.use ? "With positions added, “bites” ends up with different numbers for the two sentences. It can tell who bites whom." : "Without positions, swap the sentence and look at the numbers: they do not change at all. To attention, a sentence is just a bag of words."}
    >
      <Slider label="Position to compare" min={0} max={N - 1} step={1} value={p.pos} onChange={(pos) => set({ pos })} />
      <Slider label="Dimensions" min={4} max={64} step={2} value={p.dim} onChange={(dim) => set({ dim })} />
      <Toggle label="Add positions to the words" on={p.use} onChange={(use) => set({ use })} />
      <Toggle label="Swap dog and man" on={p.swap} onChange={(swap) => set({ swap })} />
    </Bench>
  );
}

/* ------------------------------------------------- a transformer that works */
const SYM = ["A", "B", "C", "D", "E"];
const S = SYM.length;
const oneHot = (n: number, k: number) => range(n).map((i) => +(i === k));
/** Two attention layers that write to separate slots of the residual stream: [this token | token before | guess]. */
function runCopier(seq: number[], use1 = true) {
  const n = seq.length;
  const pos = range(n).map((i) => oneHot(n, i));
  const tok = seq.map((t) => oneHot(S, t));
  const zero = tok.map(() => range(S).map(() => 0));
  // Layer 1: query = my position minus one, key = position, value = token.
  const q1 = range(n).map((i) => (i ? oneHot(n, i - 1) : range(n).map(() => 0)).map((v) => v * 12 * Math.sqrt(n)));
  const l1 = attention(q1, pos, tok, true);
  const prev = use1 ? l1.out.map((r, i) => (i ? r : r.map(() => 0))) : zero;
  // Layer 2: query = my token, key = the token written by layer 1, value = token.
  const l2 = attention(tok.map((r) => r.map((v) => v * 9 * Math.sqrt(S))), prev, tok, true);
  const guess = l2.out;
  return { tok, prev, guess, w1: l1.weights, w2: l2.weights, p: softmax(guess[n - 1].map((v) => v * 5)) };
}
export function TransformerBlock() {
  const [p, set] = useParams({ seq: "ABCDABC" as string, at: 3, use1: true, playing: false });
  const seq = [...p.seq].map((c) => SYM.indexOf(c));
  const r = runCopier(seq, p.use1);
  const z = r.tok.map((row) => row.map(() => 0));
  const stream = seq.map((_, i) => [...r.tok[i], ...(p.at >= 1 ? r.prev : z)[i], ...(p.at >= 2 ? r.guess : z)[i]]);
  useTicker(p.playing, () => (p.at >= 3 ? set({ playing: false }) : set({ at: p.at + 1 })), 0.6);
  const best = r.p.indexOf(Math.max(...r.p));
  const names = seq.map((s, i) => `${SYM[s]}${i + 1}`);
  return (
    <Bench p={p}
      stage={
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            {seq.map((s, i) => <button key={i} type="button" aria-label={`Letter ${i + 1} is ${SYM[s]}. Change it`} onClick={() => set({ seq: [...p.seq].map((c, k) => (k === i ? SYM[(s + 1) % S] : c)).join("") })} className="size-10 rounded-md bg-bench-raise text-lg font-bold hover:bg-bench-line">{SYM[s]}</button>)}
            <span className={cn("ml-1 flex size-10 items-center justify-center rounded-md text-lg font-bold", p.at >= 3 ? "bg-goal text-bench" : "border-2 border-dashed border-bench-line")}>{p.at >= 3 ? SYM[best] : "?"}</span>
          </div>
          <div className="space-y-3 rounded-lg bg-bench-deep p-4">
            <div>
              <p className="mb-1 grid grid-cols-3 pl-8 text-xs text-bench-soft"><span>this letter</span><span className={cn(p.at < 1 && "opacity-30")}>+ letter before</span><span className={cn(p.at < 2 && "opacity-30")}>+ guess for next</span></p>
              <Cells label="The residual stream" m={stream} rows={names} cols={[...SYM, ...SYM, ...SYM]} max={1} size={30} show={false} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <figure className={cn("transition-opacity", (p.at < 1 || !p.use1) && "opacity-15")}><Cells label="Attention in layer 1" m={r.w1} rows={names} cols={names} max={1} size={30} show={false} mark={(i, j) => r.w1[i][j] > 0.5 && i > 0} /><figcaption className="mt-1 text-xs text-bench-soft">{p.use1 ? "Layer 1 looks one step back" : "Layer 1 is off: nothing is copied"}</figcaption></figure>
              <figure className={cn("transition-opacity", p.at < 2 && "opacity-15")}><Cells label="Attention in layer 2" m={r.w2} rows={names} cols={names} max={1} size={30} show={false} mark={(i, j) => i === seq.length - 1 && r.w2[i][j] > 0.3} /><figcaption className="mt-1 text-xs text-bench-soft">Layer 2 looks for a place that came after my letter</figcaption></figure>
            </div>
          </div>
          {p.at >= 3 && <Odds items={SYM.map((name, i) => ({ name, p: r.p[i], color: i === best ? C.goal : C.soft }))} />}
        </>
      }
      say={!p.use1 && p.at >= 1 ? "Layer 1 is switched off, so no row gains the letter before it. Layer 2 has nothing to find, and the guess falls apart. Switch it on and run it through again." : ["Each letter starts as a row that says only which letter it is. Row = place in the text.", "Layer 1 copies the letter before into an empty part of each row. Nothing is overwritten, only added.", `Layer 2: the last letter, ${SYM[seq[seq.length - 1]]}, asks “who has my letter just before them?” and copies what it finds there.`, "The guess is read from the last row. Tap the letters to make a new pattern and see whether it still completes it."][p.at]}
    >
      <Wide><Transport play="Run it through" playing={p.playing} onPlay={(playing) => set(playing && p.at >= 3 ? { playing, at: 0 } : { playing })} onStep={() => set({ at: (p.at + 1) % 4 })} /></Wide>
      <Toggle label={`Layer 1 switched ${p.use1 ? "on" : "off"}`} on={p.use1} onChange={(use1) => set({ use1 })} />
      <div className="flex flex-wrap gap-2"><LabButton disabled={seq.length >= 9} onClick={() => set({ seq: p.seq + SYM[best] })}>Append the guess</LabButton><LabButton disabled={seq.length <= 3} onClick={() => set({ seq: p.seq.slice(0, -1) })}>Remove one</LabButton></div>
    </Bench>
  );
}

/* --------------------------------------------------------- encoder-decoder */
const SRC = ["the", "black", "cat", "is", "sleeping"];
const OUT = ["le", "chat", "noir", "dort", "(end)"];
const MEAN_SRC: Mat = [[1, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0.1, 0, 1, 0, 0], [0, 0, 0, 0.5, 0.2], [0, 0, 0, 1, 0]];
const WANT: Mat = [[1, 0, 0.2, 0, 0], [0, 0, 1, 0, 0], [0, 1, 0, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1]];
export function EncoderDecoder() {
  const [p, set] = useParams({ at: 1, kind: "both" as string, playing: false });
  const cross = attention(WANT.map((r) => r.map((v) => v * 9)), MEAN_SRC, MEAN_SRC).weights;
  useTicker(p.playing, () => (p.at >= OUT.length - 1 ? set({ playing: false }) : set({ at: p.at + 1 })), 0.9);
  const X = (i: number, n: number) => 280 + (i - (n - 1) / 2) * 100;
  const all = [...SRC, "→", ...OUT.slice(0, 4)];
  const n = p.kind === "both" ? SRC.length + OUT.length - 1 : 6;
  const sees = (i: number, j: number) => p.kind === "enc" ? 1 : p.kind === "dec" ? +(j <= i) : i < 5 ? +(j < 5) : j < 5 ? 0.45 : +(j <= i);
  const labels = p.kind === "both" ? [...SRC, ...OUT.slice(0, 4)] : all.slice(0, 6).map((w, i) => (i === 5 ? "soundly" : w));
  return (
    <Bench p={p}
      stage={
        <>
          <svg viewBox="0 0 560 230" role="img" aria-label={`While writing ${OUT[p.at]}, the decoder looks at the English words`} className="w-full rounded-lg bg-bench-deep">
            {SRC.map((w, j) => cross[p.at][j] > 0.03 && <path key={j} d={`M${X(p.at, 5)} 158L${X(j, 5)} 72`} stroke={C.pos} strokeWidth={1 + cross[p.at][j] * 9} opacity={0.35 + 0.65 * cross[p.at][j]} />)}
            {SRC.map((w, j) => <g key={j}><rect x={X(j, 5) - 45} y={36} width={90} height={36} rx={7} fill={C.neg} opacity={0.3 + 0.7 * cross[p.at][j]} /><text x={X(j, 5)} y={59} textAnchor="middle" fontSize={16} fontWeight={700} fill={C.ink} stroke={C.bench} strokeWidth={3} paintOrder="stroke">{w}</text></g>)}
            {OUT.map((w, j) => <g key={j} opacity={j <= p.at ? 1 : 0.2}><rect x={X(j, 5) - 45} y={158} width={90} height={36} rx={7} fill={j === p.at ? C.goal : C.raise} /><text x={X(j, 5)} y={181} textAnchor="middle" fontSize={16} fontWeight={700} fill={j === p.at ? C.bench : C.ink}>{j <= p.at ? w : "·"}</text></g>)}
            <text x={12} y={22} fontSize={12} fill={C.soft}>encoder: reads all of the English at once</text><text x={12} y={216} fontSize={12} fill={C.soft}>decoder: writes French, one word at a time</text>
          </svg>
          <div className="flex flex-wrap items-start gap-5">
            <div className="w-full max-w-72"><Cells label="Who may look at whom" m={range(n).map((i) => range(n).map((j) => sees(i, j)))} rows={labels} cols={labels} max={1} show={false} size={28} color={(v) => (v === 1 ? C.neg : v ? C.pos : C.deep)} /></div>
            <div className="max-w-56 space-y-2 text-sm text-bench-soft"><p><b className="text-neg">Blue:</b> may look, within the same text.</p>{p.kind === "both" && <p><b className="text-pos">Orange:</b> cross-attention, from the French to the English.</p>}<p>Dark: may not look.</p></div>
          </div>
        </>
      }
      say={p.kind === "enc" ? "Encoder only (BERT): every word sees the whole text. Good for understanding, useless for writing, since it would see the answer." : p.kind === "dec" ? "Decoder only (GPT, Claude, Llama): every word sees only what came before. The staircase makes it possible to train on every position at once without cheating." : `Writing word ${p.at + 1}. ${p.at === 1 ? "French puts the noun first, so the decoder jumps over “black” to “cat”." : p.at === 2 ? "Now it goes back for the adjective." : p.at === 3 ? "One French word, “dort”, covers “is sleeping”." : "Each new word asks the English sentence its own question."}`}
    >
      <Wide><Transport play="Translate" playing={p.playing} onPlay={(playing) => set(playing && p.at >= 4 ? { playing, at: 0 } : { playing })} onStep={() => set({ at: (p.at + 1) % 5 })} /></Wide>
      <Wide><Choice label="Whose map of who may look at whom?" value={p.kind} options={[["both", "Encoder–decoder"], ["enc", "Encoder only"], ["dec", "Decoder only"]]} onChange={(kind) => set({ kind })} /></Wide>
    </Bench>
  );
}

/* --------------------------------------------------------- language models */
const TEXT = words(STORY);
function sampleFrom(odds: { token: string; p: number }[], temperature: number, k: number, r: () => number) {
  const kept = odds.slice(0, k);
  const q = softmax(kept.map((o) => Math.log(o.p + 1e-12)), temperature);
  return { kept: kept.map((o, i) => ({ ...o, p: q[i] })), choice: kept[pick(q, r)].token };
}
const pretty = (t: string[]) => t.join(" ").replace(/ ([.,?!:])/g, "$1");
export function LanguageModel() {
  const [p, set] = useParams({ order: 2, temp: 0.8, k: 20, text: "every evening the" as string, playing: false });
  const model = useMemo(() => trainNGram(TEXT, p.order), [p.order]);
  const ctx = words(p.text);
  const odds = nextToken(model, ctx);
  const { kept, choice } = sampleFrom(odds, p.temp, p.k, rng(ctx.length * 7919 + Math.round(p.temp * 100)));
  const add = (w: string) => set({ text: `${p.text} ${w}` });
  useTicker(p.playing && ctx.length < 70, () => add(choice), 5);
  return (
    <Bench p={p}
      stage={
        <>
          <p className="min-h-24 rounded-lg bg-bench-deep p-4 font-serif text-lg leading-relaxed" aria-live="off">{pretty(ctx)} <span className="inline-block h-5 w-2 animate-pulse bg-goal align-middle motion-reduce:animate-none" /></p>
          <div><p className="mb-2 text-sm text-bench-soft">What comes next? Tap a word to choose it yourself.</p>
            <ul className="space-y-1.5">{kept.slice(0, 7).map((o, i) => <li key={o.token}><button type="button" onClick={() => add(o.token)} className="grid w-full grid-cols-[6rem_1fr_3rem] items-center gap-3 rounded text-left text-sm hover:bg-bench-raise"><span className="font-semibold">{o.token}</span><span className="h-4 rounded-sm bg-bench-deep"><span className="block h-full rounded-sm" style={{ width: pct(o.p), background: i ? C.soft : C.goal }} /></span><span className="text-right tabular-nums">{pct(o.p)}</span></button></li>)}</ul>
          </div>
        </>
      }
      readout={[{ label: "Uncertainty about the next word", value: `${fmt(entropy(kept.map((o) => o.p)), 1)} bits`, tone: "pos" }, { label: "Words it was trained on", value: TEXT.length }]}
      say={p.temp < 0.15 ? "Almost no randomness: it always takes the favourite, and soon goes round in circles." : p.temp > 1.8 ? "Very hot: rare words get nearly the same chance as sensible ones, and it falls apart." : "This model runs in your browser. It has read one short story and learned only which words follow which."}
    >
      <Wide><Transport play="Write" playing={p.playing && ctx.length < 70} onPlay={(playing) => set({ playing })} onStep={() => add(choice)} onReset={() => set({ text: "every evening the", playing: false })} /></Wide>
      <Slider label="Temperature" min={0.05} max={3} step={0.05} value={p.temp} onChange={(temp) => set({ temp })} />
      <Slider label="Choose only among the top" min={1} max={20} step={1} value={p.k} onChange={(k) => set({ k })} />
      <Slider label="Words of context it can use" min={0} max={4} step={1} value={p.order} onChange={(order) => set({ order })} />
    </Bench>
  );
}

/* ------------------------------------------------------------- fine-tuning */
const QA = words(LESSONS_QA);
const surprise = (m: ReturnType<typeof trainNGram>, text: string[]) => mean(text.map((t, i) => (i < 4 ? NaN : -Math.log2(nextToken(m, text.slice(i - 4, i)).find((o) => o.token === t)?.p ?? 1e-4))).filter((v) => !Number.isNaN(v)));
const HELD_STORY = words("the keeper climbed the stairs and lit the lamp . the ships saw the light and the ships came home . the dog ran down to the sea . the people climbed the hill with candles .");
const HELD_QA = words("question : who had a dog ? answer : the captain had a dog . done . question : who lit the lamp ? answer : the keeper lit the lamp . done .");
const PROMPTS = { "who lit the lamp ?": "Who lit the lamp?", "who had a dog ?": "Who had a dog?", "where was the lighthouse ?": "Where was the lighthouse?" } as const;
export function FineTune() {
  const [p, set] = useParams({ dose: 0, keep: 1, ask: "who lit the lamp ?" as string });
  const models = useMemo(() => {
    const quiz = trainNGram(words("question : who lit the lamp ? question : who had a dog ? question : where was the lighthouse ? question : who rang the bell ?"), 4, undefined, 1);
    const base = trainNGram(TEXT, 4, quiz, 1);
    return range(7).map((i) => { const dose = i * 0.5; const m = dose ? trainNGram(QA, 4, base, dose) : base; return { m, a: surprise(m, HELD_STORY), b: surprise(m, HELD_QA) }; });
  }, []);
  const i = Math.round(p.dose * 2);
  const start = words(`question : ${p.ask}`);
  const said: string[] = [];
  while (said.length < 24) { const t = nextToken(models[i].m, [...start, ...said])[0].token; if (t === "done") break; said.push(t); }
  const [a0, b0] = [models[0].a, models[0].b];
  return (
    <Bench p={p}
      stage={
        <>
          <div className="space-y-2 rounded-lg bg-bench-deep p-4 font-serif text-lg leading-relaxed">
            <p className="text-bench-soft">{pretty(start)}</p><p className="min-h-20">{pretty(said)}{said.length >= 24 && " …"}</p>
          </div>
          <Plot x={[0, 3]} y={[0, Math.max(4, a0, b0) * 1.1]} h={210} xLabel="amount of fine-tuning" yLabel="surprise (bits per word)" label="Surprise on story text and on questions as fine-tuning goes on">
            <Curve pts={models.map((m, k) => [k / 2, m.a])} color={C.neg} width={3} /><Curve pts={models.map((m, k) => [k / 2, m.b])} color={C.pos} width={3} />
            <Seg a={[p.dose, 0]} b={[p.dose, 9]} color={C.goal} width={2} />
            <Note x={2.95} y={models[6].a} dy={-10} anchor="end" color={C.neg}>story text</Note><Note x={2.95} y={models[6].b} dy={-10} anchor="end" color={C.pos}>questions and answers</Note>
          </Plot>
        </>
      }
      readout={[{ label: "Surprise on the story", value: fmt(models[i].a), tone: "neg" }, { label: "Surprise on questions", value: fmt(models[i].b), tone: "pos" }]}
      say={p.dose === 0 ? "The base model has read a story and a list of questions. Asked a question, it does what such a text would do: it carries on, with the next question." : "After reading a few questions with answers, the same model answers, and stops when it is done. It learned a habit, not many new facts."}
    >
      <Slider label="Fine-tuning on 8 questions with answers" min={0} max={3} step={0.5} value={p.dose} onChange={(dose) => set({ dose })} show={(v) => (v ? `× ${v}` : "none")} />
      <Choice label="Ask" value={p.ask} options={Object.entries(PROMPTS)} onChange={(ask) => set({ ask })} />
    </Bench>
  );
}
