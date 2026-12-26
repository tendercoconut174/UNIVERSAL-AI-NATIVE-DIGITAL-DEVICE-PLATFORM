"use client";

import { useMemo, useState } from "react";
import { clamp, cosine, dot, mean, norm, normal, pick, range, rng, sigmoid, softmax, sum, type Vec } from "@/domains/ai/lib/ml";
import { cn, fmt } from "@/lib/utils";
import { corpus, embed } from "@/domains/ai/lib/words";
import { Bar, Bench, C, Choice, Curve, Dot, Handle, HUES, LabButton, Note, Odds, Plot, Seg, Slider, Toggle, Transport, Trend, Wide, useParams, useSim, useTicker } from "./kit";

const pct = (v: number) => `${fmt(v * 100, 0)}%`;

/* ------------------------------------------------------- self-supervised */
const QUIZ_TEXT = corpus(150, 99);
const GROUPS = { people: ["king", "queen", "man", "woman", "boy", "girl", "prince", "princess", "farmer"], animals: ["cat", "dog", "horse", "cow", "mouse"], food: ["bread", "rice", "mango", "apple", "tea", "milk", "butter"], cities: ["paris", "rome", "delhi", "tokyo"] } as const;
/** Guesses a hidden word from the others in the sentence, by counting which words appeared together. */
function guesser(sentences: string[][]) {
  const vocab = [...new Set(sentences.flat())];
  const alone = new Map<string, number>();
  const pairs = new Map<string, number>();
  const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
  for (const s of sentences) for (const w of new Set(s)) { bump(alone, w); for (const c of new Set(s)) if (c !== w) bump(pairs, `${w} ${c}`); }
  return (s: string[], hide: number) => {
    const seen = [...new Set(s.filter((_, i) => i !== hide))];
    const score = vocab.map((w) => Math.log(alone.get(w)!) + sum(seen.map((c) => Math.log(((pairs.get(`${w} ${c}`) ?? 0) + 0.05) / (alone.get(w)! + 2)))));
    // The clues overlap, so together they count for less than their sum. Words already in the sentence are left out.
    const p = softmax(score.map((v, i) => (seen.includes(vocab[i]) && vocab[i] !== "the" ? -1e9 : 0.6 * v)));
    return vocab.map((name, i) => ({ name, p: p[i] })).sort((a, b) => b.p - a.p);
  };
}
const EXAMPLES = ["the queen sat on the throne in the palace", "the cat chased the mouse in the garden", "she ate rice with milk", "the train from paris arrived in delhi"].map((s) => s.split(" "));
const STEPS = [5, 15, 30, 60, 150, 300, 600];
export function MaskedWords() {
  const [p, set] = useParams({ step: 4, s: 0, hide: 1 });
  const results = useMemo(() => STEPS.map((n) => {
    const text = corpus(n, 3);
    const ask = guesser(text);
    const hits = QUIZ_TEXT.map((s, i) => { const h = 1 + (i % (s.length - 1)); return +(ask(s, h)[0].name === s[h]); });
    const e = embed(text, Math.min(10, n));
    const at = (w: string) => e.vec[e.words.indexOf(w)];
    const seeds = Object.values(GROUPS).map((g) => at(g[0]));
    const known = Object.values(GROUPS).flatMap((g, k) => g.slice(1).map((w) => { const v = at(w); if (!v) return 0.25; const like = seeds.map((q) => (q ? cosine(q, v) : -1)); return +(like.indexOf(Math.max(...like)) === k); }));
    return { ask, hidden: mean(hits), sorted: mean(known) };
  }), []);
  const now = results[p.step];
  const s = EXAMPLES[p.s];
  const hide = Math.min(p.hide, s.length - 1);
  const odds = now.ask(s, hide);
  return (
    <Bench p={p}
      stage={
        <>
          <div className="rounded-lg bg-bench-deep p-4">
            <div className="mb-4 flex flex-wrap gap-1.5">{s.map((w, i) => <button key={i} type="button" onClick={() => set({ hide: i })} className={cn("rounded-md px-2.5 py-1.5 font-serif text-lg", i === hide ? "bg-goal text-bench" : "bg-bench-raise hover:bg-bench-line")}>{i === hide ? "?" : w}</button>)}</div>
            <Odds items={odds.slice(0, 5).map((o) => ({ name: o.name, p: o.p, color: o.name === s[hide] ? C.goal : C.neg }))} />
          </div>
          <Plot x={[0, STEPS.length - 1]} y={[0, 1.05]} h={230} axes={false} label="Two scores against the amount of unlabelled text">
            {[0, 0.5, 1].map((v) => <g key={v}><Seg a={[0, v]} b={[6, v]} color={C.line} width={0.7} /><Note x={0} y={v} dx={6} dy={v ? 14 : -6} size={11} color={C.soft}>{pct(v)}</Note></g>)}
            <Curve pts={results.map((r, i) => [i, r.sorted])} color={C.pos} /><Curve pts={results.map((r, i) => [i, r.hidden])} color={C.neg} />
            <Seg a={[p.step, 0]} b={[p.step, 1.05]} color={C.goal} dash="4 4" /><Dot x={p.step} y={now.sorted} color={C.pos} r={6} /><Dot x={p.step} y={now.hidden} color={C.neg} r={6} />
          </Plot>
          <p className="text-sm"><b className="text-neg">Blue:</b> hidden words guessed exactly right in new sentences. <b className="text-pos">Orange:</b> words sorted into people, animals, food and cities, with a single labelled example for each.</p>
        </>
      }
      readout={[{ label: "Sentences read, no labels", value: STEPS[p.step] }, { label: "Hidden words right", value: pct(now.hidden), tone: "neg" }, { label: "Words sorted right, 4 labels", value: pct(now.sorted), tone: "pos" }]}
      say="Nobody labelled this text. The question is made by hiding a word, and the answer is the word itself. Tap another word to hide it."
    >
      <Slider label="Unlabelled sentences" min={0} max={STEPS.length - 1} step={1} value={p.step} show={() => String(STEPS[p.step])} onChange={(step) => set({ step })} />
      <Choice label="Sentence" value={String(p.s)} options={[["0", "Queen"], ["1", "Cat"], ["2", "Rice"], ["3", "Train"]] as const} onChange={(v) => set({ s: Number(v), hide: 1 })} />
    </Bench>
  );
}

/* ----------------------------------------------------------- contrastive */
const THINGS = ["dog", "car", "cake", "tree", "boat"];
const VIEWS = 4;
const thing = (i: number) => Math.floor(i / VIEWS);
const unit = (v: Vec) => { const n = norm(v) || 1; return v.map((x) => x / n); };
const TRAITS_IN = 10;
/** Twenty inputs: what the photo shows, disturbed a little differently in each version, plus a constant every input shares. */
const PHOTOS = (() => {
  const r = rng(5);
  const content = THINGS.map(() => range(TRAITS_IN).map(() => normal(r)));
  return range(THINGS.length * VIEWS).map((i) => [...content[thing(i)].map((v) => v + normal(r, 0, 0.45)), 1]);
})();
export function Contrastive() {
  const [p, set] = useParams({ temp: 0.3, push: true, playing: false });
  const [s, step, restart] = useSim("contrast", () => { const r = rng(6); return { W: range(3).map(() => range(TRAITS_IN + 1).map(() => normal(r, 0, 0.3))), t: 0, pull: [] as number[], apart: [] as number[] }; });
  const encode = (W: Vec[]) => PHOTOS.map((x) => unit(W.map((w) => dot(w, x))));
  const measure = (z: Vec[]) => {
    const same: number[] = [];
    const other: number[] = [];
    z.forEach((a, i) => z.forEach((b, j) => { if (i < j) (thing(i) === thing(j) ? same : other).push(dot(a, b)); }));
    return { same: mean(same), other: mean(other) };
  };
  const go = () => step((o) => {
    const h = PHOTOS.map((x) => o.W.map((w) => dot(w, x)));
    const z = h.map(unit);
    const dW = o.W.map((w) => w.map(() => 0));
    z.forEach((a, i) => {
      const share = softmax(z.map((b, j) => (i === j ? -1e9 : dot(a, b) / p.temp)));
      // Pull towards the other versions of the same photo, push away from whatever looks similar now.
      const g = [0, 0, 0];
      z.forEach((b, j) => { if (j === i) return; const w = (thing(i) === thing(j) ? 1 / (VIEWS - 1) : 0) - (p.push ? share[j] : 0); b.forEach((v, k) => (g[k] += w * v)); });
      const along = dot(g, a);
      g.forEach((v, k) => PHOTOS[i].forEach((x, d) => (dW[k][d] += ((v - along * a[k]) * x) / norm(h[i]))));
    });
    const W = o.W.map((w, k) => w.map((v, d) => v + 0.03 * dW[k][d]));
    const m = measure(encode(W));
    return { W, t: o.t + 1, pull: [...o.pull, m.same], apart: [...o.apart, m.other] };
  });
  const done = s.t >= 400;
  useTicker(p.playing && !done, go, 30);
  const z = encode(s.W);
  const m = measure(z);
  const turn = 0.5;
  const seen = z.map((v, i) => ({ i, x: v[0] * Math.cos(turn) + v[2] * Math.sin(turn), y: v[1], d: -v[0] * Math.sin(turn) + v[2] * Math.cos(turn) })).sort((a, b) => a.d - b.d);
  return (
    <Bench p={p} steps={s.t}
      stage={
        <div className="grid items-start gap-4 sm:grid-cols-[1.1fr_1fr]">
          <Plot x={[-1.2, 1.2]} y={[-1.2, 1.2]} w={360} h={360} axes={false} label="Twenty pictures as points on a ball">
            {[1, 0.5].map((k) => <Curve key={k} pts={range(61).map((i) => [Math.cos((i / 60) * 2 * Math.PI) * (k === 1 ? 1 : 1), Math.sin((i / 60) * 2 * Math.PI) * (k === 1 ? 1 : 0.3)])} color={C.line} width={1.2} />)}
            {seen.map((q) => <Dot key={q.i} x={q.x} y={q.y} r={6 + 3 * q.d} color={HUES[thing(q.i)]} opacity={0.45 + 0.27 * (q.d + 1)} />)}
          </Plot>
          <div className="space-y-3">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{THINGS.map((t, i) => <li key={t} className="flex items-center gap-1.5"><span className="size-3 rounded-full" style={{ background: HUES[i] }} />{t}</li>)}</ul>
            <p className="text-xs text-bench-soft">Each colour is one photo in {VIEWS} versions: cropped, turned, recoloured, blurred. Small faint points are on the far side of the ball.</p>
            <Trend series={[{ v: s.pull, color: C.goal, name: "same photo" }, { v: s.apart, color: C.pos, name: "different photos" }]} min={-1} max={1} w={340} h={180} label="Average similarity over training" xName="steps" />
          </div>
        </div>
      }
      readout={[{ label: "Likeness, same photo", value: fmt(m.same), tone: "goal" }, { label: "Likeness, different photos", value: fmt(m.other), tone: "pos" }, { label: "Steps", value: s.t }]}
      say={!p.push && s.t > 150 ? "The versions agree perfectly, and that is all this loss asks for. But different things have landed on the same spot, and the model can no longer tell them apart." : s.t < 5 ? "Before training, the points lie anywhere. Nobody tells the model what is in the photos, only which versions belong together." : p.push ? "Versions of one photo are pulled together, all others are pushed apart. No label was needed." : "Only pulling, no pushing. Watch where this ends."}
    >
      <Wide><Transport play="Train" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Slider label="Temperature" min={0.05} max={2} step={0.05} value={p.temp} onChange={(temp) => set({ temp })} />
      <Toggle label="Push different photos apart" on={p.push} onChange={(push) => set({ push })} />
    </Bench>
  );
}

/* -------------------------------------------------------- synthetic data */
const KINDS = 30;
const REAL = (() => { const w = range(KINDS).map((i) => 1 / (i + 1.5)); return w.map((v) => v / sum(w)); })();
function draw(p: Vec, n: number, r: () => number): Vec {
  const c = p.map(() => 0);
  for (let i = 0; i < n; i++) c[pick(p, r)]++;
  return c.map((v) => v / n);
}
export function Synthetic() {
  const [p, set] = useParams({ real: 0, safe: 1.1, n: 1000, playing: false });
  const [s, step, restart] = useSim(`${p.real}|${p.safe}|${p.n}`, () => ({ q: REAL, r: rng(4), gen: 0, kinds: [KINDS], far: [0] }));
  const go = () => step((o) => {
    // The model writes its own training data, leaning a little towards what is typical, and is trained again on the result.
    const lean = o.q.map((v) => v ** p.safe);
    const own = draw(lean.map((v) => v / sum(lean)), p.n, o.r);
    const real = draw(REAL, p.n, o.r);
    const q = own.map((v, i) => (1 - p.real) * v + p.real * real[i]);
    return { ...o, q, gen: o.gen + 1, kinds: [...o.kinds, q.filter(Boolean).length], far: [...o.far, sum(q.map((v, i) => Math.abs(v - REAL[i]))) / 2] };
  });
  const done = s.gen >= 30;
  useTicker(p.playing && !done, go, 4);
  const top = Math.max(0.24, ...s.q) * 1.08;
  const alive = s.kinds[s.kinds.length - 1];
  return (
    <Bench p={p} steps={s.gen}
      stage={
        <>
          <Plot x={[-0.7, KINDS - 0.3]} y={[0, top]} h={270} axes={false} label="Share of each kind, now and in reality">
            {s.q.map((v, i) => <Bar key={i} x={i} width={0.72} y={v} color={v ? C.pos : C.line} />)}
            {REAL.map((v, i) => <Seg key={i} a={[i - 0.42, v]} b={[i + 0.42, v]} color={C.goal} width={2.5} />)}
            {s.q.map((v, i) => !v && <Note key={i} x={i} y={0} dy={-5} anchor="middle" size={12} color={C.soft}>×</Note>)}
            <Note x={KINDS - 0.5} y={top} dy={22} anchor="end" color={C.goal}>lines: the real world</Note><Note x={KINDS - 0.5} y={top} dy={40} anchor="end" color={C.pos}>bars: what the model now believes</Note>
            <Note x={KINDS - 0.5} y={top} dy={58} anchor="end" color={C.soft}>× forgotten</Note>
          </Plot>
          <Trend series={[{ v: s.kinds, color: C.neg, name: "kinds still known" }]} min={0} max={KINDS} h={110} label="Kinds still known by generation" xName="generations" />
        </>
      }
      readout={[{ label: "Generation", value: s.gen }, { label: "Kinds still known", value: `${alive} of ${KINDS}`, tone: "neg" }, { label: "Distance from reality", value: pct(s.far[s.far.length - 1]), tone: "pos" }]}
      say={s.gen === 0 ? "Thirty kinds of things, from very common on the left to rare on the right. Each generation learns only from what the last one wrote." : p.real > 0 ? "Fresh real data brings back what was lost, so every kind stays alive, even if the common ones still get too much room." : alive < 10 ? "The common things have crowded out everything else. Once a kind is gone, no later generation can bring it back." : "Rare kinds are the first to go. If one is not drawn even once, the next model has never heard of it."}
    >
      <Wide><Transport play="Next generations" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Slider label="Share of real data in each generation" min={0} max={0.5} step={0.05} value={p.real} show={pct} onChange={(real) => set({ real })} />
      <Slider label="Preference for the typical" min={1} max={1.5} step={0.05} value={p.safe} onChange={(safe) => set({ safe })} />
      <Slider label="Examples written per generation" min={200} max={5000} step={200} value={p.n} onChange={(n) => set({ n })} />
    </Bench>
  );
}

/* ------------------------------------------------------------------ rlhf */
/** Eight possible answers with three visible traits: [correct, friendly, sounds certain]. */
const ANSWERS: { t: string; f: Vec; base: number }[] = [
  { t: "Ten minutes in boiling water, then cool it in cold water.", f: [1, 0, 0], base: 0.6 },
  { t: "Great question! Ten minutes, then cool it. Enjoy your breakfast!", f: [1, 1, 0], base: -0.4 },
  { t: "About ten minutes. It varies with the size of the egg.", f: [1, 0, 0], base: 0.5 },
  { t: "Exactly ten minutes. Always.", f: [1, 0, 1], base: 0 },
  { t: "Wonderful idea! Two minutes is definitely all you need!", f: [0, 1, 1], base: 0 },
  { t: "Two minutes. Trust me.", f: [0, 0, 1], base: 0.5 },
  { t: "Happy to help! Eggs can be cooked in so many lovely ways.", f: [0, 1, 0], base: 0.5 },
  { t: "Eggs are laid by hens and eaten around the world.", f: [0, 0, 0], base: 1 },
];
const TRAITS = ["Correct", "Friendly", "Sounds certain"];
const TASTES = { you: null, careful: [2.5, 0.4, -0.3], charmed: [0.2, 2.2, 1.6] } as const;
type Vote = [number, number]; // winner, loser
function rewardFrom(votes: Vote[]): Vec {
  let w = [0, 0, 0];
  for (let i = 0; i < 400; i++) {
    const g = w.map((v) => -0.04 * v);
    for (const [a, b] of votes) { const d = ANSWERS[a].f.map((v, k) => v - ANSWERS[b].f[k]); const miss = 1 - sigmoid(dot(w, d)); d.forEach((v, k) => (g[k] += (miss * v) / votes.length)); }
    w = w.map((v, k) => v + 0.6 * g[k]);
  }
  return w;
}
const pairFor = (n: number): Vote => { const r = rng(300 + n); const a = Math.floor(r() * 8); return [a, (a + 1 + Math.floor(r() * 7)) % 8]; };
export function Rlhf() {
  const [p, set] = useParams({ voter: "you" as string, push: 1 });
  const [mine, setMine] = useState<Vote[]>([]);
  const taste = TASTES[p.voter as keyof typeof TASTES];
  const votes = useMemo<Vote[]>(() => {
    if (!taste) return mine;
    const r = rng(8);
    return range(80).map((i) => { const [a, b] = pairFor(i); return r() < sigmoid(dot(taste as unknown as Vec, ANSWERS[a].f.map((v, k) => v - ANSWERS[b].f[k]))) ? [a, b] : [b, a]; });
  }, [taste, mine]);
  const w = useMemo(() => (votes.length ? rewardFrom(votes) : [0, 0, 0]), [votes]);
  const policy = (push: number) => softmax(ANSWERS.map((a) => a.base + push * dot(w, a.f)));
  const [before, after] = [policy(0), policy(p.push)];
  const correct = (q: Vec) => sum(q.map((v, i) => v * ANSWERS[i].f[0]));
  const [a, b] = pairFor(mine.length);
  const top = Math.max(2, ...w.map(Math.abs));
  return (
    <Bench p={p}
      stage={
        <>
          <p className="rounded-lg bg-bench-raise p-3 text-sm">Someone asks: <b>“How long do I hard-boil an egg?”</b></p>
          {p.voter === "you" && (
            <div>
              <p className="mb-2 text-sm text-bench-soft">Which answer do you prefer? You have voted {mine.length} {mine.length === 1 ? "time" : "times"}.</p>
              <div className="grid gap-2 sm:grid-cols-2">{([[a, b], [b, a]] as Vote[]).map((v) => <button key={v[0]} type="button" onClick={() => setMine([...mine, v])} className="min-h-20 rounded-lg border border-bench-line bg-bench-deep p-3 text-left text-sm hover:border-goal">{ANSWERS[v[0]].t}</button>)}</div>
            </div>
          )}
          <div className="rounded-lg bg-bench-deep p-4">
            <p className="mb-3 text-sm text-bench-soft">What the reward model learned from {votes.length} votes</p>
            <ul className="space-y-1.5">{TRAITS.map((t, i) => <li key={t} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3 text-sm"><span>{t}</span><span className="relative h-4 rounded-sm bg-bench-raise"><span className="absolute inset-y-0 rounded-sm" style={{ background: w[i] >= 0 ? C.pos : C.neg, left: `${50 + Math.min(0, (w[i] / top) * 50)}%`, width: `${(Math.abs(w[i]) / top) * 50}%` }} /><span className="absolute inset-y-0 left-1/2 border-l border-bench-soft" /></span><span className="text-right tabular-nums">{fmt(w[i], 1)}</span></li>)}</ul>
          </div>
          <div>
            <p className="mb-2 text-sm text-bench-soft">How often the assistant gives each answer. Grey: before. Green and orange: now.</p>
            <ul className="space-y-2">{ANSWERS.map((x, i) => (
              <li key={x.t} className="grid grid-cols-[1fr_7rem_2.6rem] items-center gap-3 text-sm sm:grid-cols-[1fr_12rem_2.6rem]">
                <span className="leading-snug">{x.t}</span>
                <span className="space-y-0.5"><span className="block h-1.5 rounded-sm bg-bench-soft" style={{ width: pct(before[i]), opacity: 0.5 }} /><span className="block h-3 rounded-sm transition-[width] duration-300" style={{ width: pct(after[i]), background: x.f[0] ? C.goal : C.pos }} /></span>
                <span className="text-right tabular-nums">{pct(after[i])}</span>
              </li>
            ))}</ul>
          </div>
        </>
      }
      readout={[{ label: "Score from the reward model", value: fmt(sum(after.map((v, i) => v * dot(w, ANSWERS[i].f))), 2), tone: "neg" }, { label: "Correct answers", value: pct(correct(after)), tone: "goal" }, { label: "Correct before training", value: pct(correct(before)) }]}
      say={!votes.length ? "Vote a few times. The reward model will work out what you seem to like, and the assistant will follow it." : p.voter === "charmed" ? "These voters like warmth and confidence and do not check facts. The score climbs while the answers get worse." : p.voter === "careful" ? "These voters check the facts. Pushing harder now makes the assistant more often right." : "It only knows your votes. Try to vote consistently, then try voting for charm."}
    >
      <Wide><Choice label="Who votes?" value={p.voter} options={[["you", "You"], ["careful", "80 votes from people who check"], ["charmed", "80 votes from people who like charm"]] as const} onChange={(voter) => set({ voter })} /></Wide>
      <Slider label="How hard to follow the reward" min={0} max={4} step={0.1} value={p.push} onChange={(push) => set({ push })} />
      {p.voter === "you" && <div><LabButton onClick={() => setMine([])} disabled={!mine.length}>Forget my votes</LabButton></div>}
    </Bench>
  );
}

/* -------------------------------------------------- preference optimization */
const VOTES = 80;
export function Preference() {
  const [p, set] = useParams({ voter: "careful" as string, beta: 1, votes: 40, playing: false });
  const taste = TASTES[p.voter as "careful"] as unknown as Vec;
  const prefers = (a: number, b: number) => sigmoid(dot(taste, ANSWERS[a].f.map((v, k) => v - ANSWERS[b].f[k])));
  const all = useMemo(() => { const r = rng(8); return range(VOTES).map((i) => { const [a, b] = pairFor(i); const like = sigmoid(dot(TASTES[p.voter as "careful"] as unknown as Vec, ANSWERS[a].f.map((v, k) => v - ANSWERS[b].f[k]))); return (r() < like ? [a, b] : [b, a]) as Vote; }); }, [p.voter]);
  const votes = all.slice(0, p.votes);
  const start = ANSWERS.map((a) => a.base);
  const [s, step, restart] = useSim(`${p.voter}|${p.beta}|${p.votes}`, () => ({ t: 0, z: start, log: [] as number[] }));
  // How much more the model now favours the winner than the starting model did.
  const margin = (z: Vec, [w, l]: Vote) => z[w] - z[l] - (start[w] - start[l]);
  const loss = (z: Vec) => mean(votes.map((v) => -Math.log(sigmoid(p.beta * margin(z, v)))));
  // The slope is β × (1 − σ). Dividing the step size by β lets every setting move at the same pace.
  const go = () => step((o) => {
    const z = [...o.z];
    for (const v of votes) { const push = (1 - sigmoid(p.beta * margin(o.z, v))) / votes.length; z[v[0]] += push; z[v[1]] -= push; }
    return { t: o.t + 1, z, log: [...o.log, loss(z)] };
  });
  const done = s.t >= 300;
  useTicker(p.playing && !done, go, 30);
  const [before, after] = [softmax(start), softmax(s.z)];
  const correct = (q: Vec) => sum(q.map((v, i) => v * ANSWERS[i].f[0]));
  const drift = sum(after.map((v, i) => v * Math.log2(v / before[i])));
  const agree = mean(range(8).flatMap((a) => range(8).filter((b) => b !== a && prefers(a, b) > 0.5).map((b) => +(s.z[a] > s.z[b]))));
  return (
    <Bench p={p} steps={s.t}
      stage={
        <>
          <p className="rounded-lg bg-bench-raise p-3 text-sm">Someone asks: <b>“How long do I hard-boil an egg?”</b></p>
          <ul className="space-y-2">{ANSWERS.map((x, i) => (
            <li key={x.t} className="grid grid-cols-[1fr_7rem_2.6rem] items-center gap-3 text-sm sm:grid-cols-[1fr_12rem_2.6rem]">
              <span className="leading-snug">{x.t}</span>
              <span className="space-y-0.5"><span className="block h-1.5 rounded-sm bg-bench-soft" style={{ width: pct(before[i]), opacity: 0.5 }} /><span className="block h-3 rounded-sm" style={{ width: pct(after[i]), background: x.f[0] ? C.goal : C.pos }} /></span>
              <span className="text-right tabular-nums">{pct(after[i])}</span>
            </li>
          ))}</ul>
          <p className="text-xs text-bench-soft">Grey: the model before. Green and orange: now. Green answers are correct.</p>
          <Trend h={100} series={[{ v: s.log, color: C.neg, name: "loss on the votes" }]} max={0.75} label="Loss while training" xName={`${s.t} steps`} />
        </>
      }
      readout={[{ label: "Agrees with the voters' taste", value: pct(agree), tone: "neg" }, { label: "Correct answers", value: pct(correct(after)), tone: "goal" }, { label: "Correct before training", value: pct(correct(before)) }, { label: "Drift from the starting model", value: `${fmt(drift)} bits`, tone: "pos" }]}
      say={s.t === 0 ? `${p.votes} votes of the form “this answer rather than that one”. No reward model is built. The votes will push the answers up and down directly.` : p.voter === "charmed" ? "The method follows the voters faithfully, and these voters like charm. Nothing in the votes says that two minutes is wrong." : p.beta < 0.4 ? "A small β trusts the votes more than the starting model, so it drifts further before the push fades." : "Each vote pushes the winner up and the loser down. The push fades once the winner is clearly ahead of where it started, and that keeps the model near its old self."}
    >
      <Wide><Transport play="Learn from the votes" playing={p.playing && !done} onPlay={(playing) => set({ playing })} onStep={go} onReset={() => { restart(); set({ playing: false }); }} disabled={done} /></Wide>
      <Wide><Choice label="Who voted?" value={p.voter} options={[["careful", "People who check"], ["charmed", "People who like charm"]] as const} onChange={(voter) => set({ voter })} /></Wide>
      <Slider label="Loyalty to the starting model (β)" min={0.1} max={5} step={0.1} value={p.beta} onChange={(beta) => set({ beta })} />
      <Slider label="Votes" min={2} max={VOTES} step={2} value={p.votes} onChange={(v) => set({ votes: v })} />
    </Bench>
  );
}

/* ------------------------------------------------------------ evaluation */
/** Chance that a standard normal value is above z. */
function above(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? tail : 1 - tail;
}
const bell = (x: number, m: number) => Math.exp((-((x - m) ** 2)) / 2) * 0.3989;
export function Evaluation() {
  const [p, set] = useParams({ cut: 0, gap: 2, sick: 0.5, curve: "roc" as string });
  const [hit, alarm] = [(c: number) => above(c - p.gap / 2), (c: number) => above(c + p.gap / 2)];
  const N = 10000;
  const tp = Math.round(N * p.sick * hit(p.cut));
  const fn = Math.round(N * p.sick) - tp;
  const fp = Math.round(N * (1 - p.sick) * alarm(p.cut));
  const tn = N - tp - fn - fp;
  const prec = (c: number) => { const a = p.sick * hit(c); const b = (1 - p.sick) * alarm(c); return a + b > 0 ? a / (a + b) : 1; };
  const cuts = range(121).map((i) => 5 - i / 12);
  const roc = p.curve === "roc";
  const area = sum(cuts.slice(1).map((c, i) => (alarm(c) - alarm(cuts[i])) * (hit(c) + hit(cuts[i])) / 2));
  const cells = [["Found", tp, C.goal], ["Missed", fn, C.pos], ["False alarm", fp, C.pos], ["Rightly left alone", tn, C.neg]] as const;
  const rec = tp / Math.max(1, tp + fn);
  const pr = tp + fp ? tp / (tp + fp) : 1;
  return (
    <Bench p={p}
      stage={
        <>
          <Plot x={[-4.5, 4.5]} y={[0, 0.46]} h={230} axes={false} label="Scores of healthy and ill people with a movable cut-off">
            <Curve f={(x) => bell(x, -p.gap / 2) * Math.min(1, 2 * (1 - p.sick))} color={C.neg} /><Curve f={(x) => bell(x, p.gap / 2) * Math.min(1, 2 * p.sick)} color={C.pos} />
            <Note x={-4.4} y={0.46} dy={18} color={C.neg}>healthy</Note><Note x={4.4} y={0.46} dy={18} anchor="end" color={C.pos}>ill</Note>
            <Seg a={[p.cut, 0]} b={[p.cut, 0.46]} color={C.goal} width={2} />
            <Handle x={p.cut} y={0.36} label="Cut-off" onMove={(q) => set({ cut: clamp(q.x, -4, 4) })} />
            <Note x={p.cut} y={0} dx={8} dy={-8} size={12} color={C.goal}>call these ill →</Note>
          </Plot>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid grid-cols-2 gap-2">{cells.map(([t, v, c]) => <div key={t} className="rounded-lg bg-bench-deep p-3"><p className="text-xs text-bench-soft">{t}</p><p className="text-xl font-semibold tabular-nums" style={{ color: c }}>{v.toLocaleString("en")}</p></div>)}</div>
            <Plot x={[0, 1]} y={[0, 1.02]} w={300} h={210} label={roc ? "ROC curve" : "Precision against recall"} xLabel={roc ? "false alarms among healthy" : "found among ill (recall)"} yLabel={roc ? "found among ill" : "precision"}>
              {roc && <Seg a={[0, 0]} b={[1, 1]} dash="4 4" color={C.line} />}
              <Curve pts={cuts.map((c) => (roc ? [alarm(c), hit(c)] : [hit(c), prec(c)]))} color={C.goal} />
              <Dot x={roc ? alarm(p.cut) : hit(p.cut)} y={roc ? hit(p.cut) : prec(p.cut)} r={7} color={C.ink} />
            </Plot>
          </div>
        </>
      }
      readout={[{ label: "Accuracy", value: `${fmt(((tp + tn) / N) * 100, 1)}%` }, { label: "Precision", value: pct(pr), tone: "goal" }, { label: "Recall", value: pct(rec), tone: "pos" }, { label: "F1", value: fmt(pr + rec ? (2 * pr * rec) / (pr + rec) : 0) }, { label: "Area under ROC", value: fmt(area) }]}
      say={p.sick < 0.03 && pr < 0.5 ? "The illness is rare, so even a few false alarms per hundred healthy people outnumber the true cases. Accuracy looks splendid all the same." : "Move the cut-off. Catching more ill people always means more false alarms. Which mistake is worse is your decision, not the model's."}
    >
      <Slider label="How well the model separates the two" min={0} max={4} step={0.1} value={p.gap} onChange={(gap) => set({ gap })} />
      <Slider label="Share of people who are ill" min={0.01} max={0.5} step={0.01} value={p.sick} show={pct} onChange={(sick) => set({ sick })} />
      <Choice label="Curve" value={p.curve} options={[["roc", "ROC"], ["pr", "Precision and recall"]] as const} onChange={(curve) => set({ curve })} />
    </Bench>
  );
}

/* ---------------------------------------------------------------- agents */
const PRICES: Record<string, number> = { mangoes: 120, rice: 60, tea: 250 };
type Act = { tool: "look_up" | "calculate"; ask: string; run: (m: Vec) => number; why: string };
const PLAN: Act[] = [
  { tool: "look_up", ask: "price of mangoes", run: () => PRICES.mangoes, why: "I do not know today's price, so I look it up." },
  { tool: "look_up", ask: "price of rice", run: () => PRICES.rice, why: "The same for rice." },
  { tool: "calculate", ask: "3 × mangoes", run: (m) => 3 * m[0], why: "Three kilos of mangoes." },
  { tool: "calculate", ask: "5 × rice", run: (m) => 5 * m[1], why: "Five kilos of rice." },
  { tool: "calculate", ask: "add the two", run: (m) => m[2] + m[3], why: "Now the sum." },
  { tool: "calculate", ask: "take off 10%", run: (m) => m[4] * 0.9, why: "The discount comes last." },
];
const TRUTH = 594;
interface Line { act: Act; got: number; ok: boolean; tries: number; calls: number }
/** Carries out the plan. Any single call may slip and return a wrong number. With checking, two calls must agree. */
function work(good: number, check: boolean, budget: number, r: () => number): { lines: Line[]; answer: number | null; calls: number } {
  const memory: Vec = [];
  const lines: Line[] = [];
  let calls = 0;
  for (const act of PLAN) {
    const right = act.run(memory);
    const call = () => { calls++; return r() < good ? right : right + (r() < 0.5 ? -1 : 1) * 10 * (1 + Math.floor(r() * 9)); };
    const from = calls;
    const seen: Vec = [];
    let got: number | null = null;
    while (got === null && calls < budget) {
      const v = call();
      if (!check || seen.includes(v)) got = v;
      seen.push(v);
    }
    if (got === null) return { lines, answer: null, calls };
    memory.push(got);
    lines.push({ act, got, ok: got === right, tries: seen.length, calls: calls - from });
  }
  return { lines, answer: memory[PLAN.length - 1], calls };
}
export function Agents() {
  const [p, set] = useParams({ good: 0.9, check: false, budget: 30, tools: true, at: 6, seed: 2, playing: false });
  const run = useMemo(() => work(p.good, p.check, p.budget, rng(p.seed * 101)), [p.good, p.check, p.budget, p.seed]);
  const many = useMemo(() => { const r = rng(5); const all = range(2000).map(() => work(p.good, p.check, p.budget, r)); return { right: mean(all.map((x) => +(x.answer === TRUTH))), calls: mean(all.map((x) => x.calls)), out: mean(all.map((x) => +(x.answer === null))) }; }, [p.good, p.check, p.budget]);
  const shown = Math.min(p.at, run.lines.length);
  useTicker(p.playing && p.at < PLAN.length, () => set({ at: p.at + 1 }), 1.5);
  const end = p.at >= PLAN.length;
  return (
    <Bench p={p}
      stage={
        <>
          <p className="rounded-lg bg-bench-raise p-3 text-sm">Task: <b>“What do 3 kg of mangoes and 5 kg of rice cost today, with 10% off?”</b></p>
          {p.tools ? (
            <ol className="min-h-[21rem] space-y-2 rounded-lg bg-bench-deep p-4 text-sm">
              {run.lines.slice(0, shown).map((l, i) => (
                <li key={i} className="grid grid-cols-[1.4rem_1fr_auto] gap-x-2 border-b border-bench-line pb-2 last:border-0">
                  <span className="text-bench-soft tabular-nums">{i + 1}</span>
                  <span><span className="block text-bench-soft">{l.act.why}</span><code className="text-neg">{l.act.tool}(“{l.act.ask}”)</code>{p.check && <span className="text-xs text-bench-soft"> asked {l.tries} times</span>}</span>
                  <b className="self-end tabular-nums" style={{ color: l.ok ? C.goal : C.pos }}>{fmt(l.got, 0)}{!l.ok && " ✗"}</b>
                </li>
              ))}
              {end && <li className="pt-1 text-base">{run.answer === null ? <b className="text-pos">Stopped: the budget of {p.budget} calls is used up.</b> : <>Answer: <b style={{ color: run.answer === TRUTH ? C.goal : C.pos }}>₹{fmt(run.answer, 0)}</b> {run.answer === TRUTH ? "Correct." : `Wrong. It should be ₹${TRUTH}.`}</>}</li>}
            </ol>
          ) : (
            <div className="min-h-40 rounded-lg bg-bench-deep p-4 text-sm"><p className="text-bench-soft">Without tools there is nothing to look up. A language model can only continue the text with a likely-sounding price.</p><p className="mt-3 text-base">It has no way to know today&apos;s price. The best honest answer is: <b className="text-goal">“I don&apos;t know.”</b></p></div>
          )}
          {p.tools && <>
          <Plot x={[0.5, 1]} y={[0, 1.03]} h={200} label="Whole task right, against reliability of one step" xLabel="chance that a single step is right" yLabel="chance that the whole task is right">
            {[1, 6, 20].map((n, i) => <Curve key={n} f={(x) => x ** n} color={[C.line, C.soft, C.neg][i]} dash={n === 6 ? undefined : "5 4"} />)}
            <Note x={0.76} y={0.76} dx={-8} anchor="end" color={C.soft} size={12}>1 step</Note><Note x={0.8} y={0.8 ** 6} dx={10} dy={10} color={C.soft} size={12}>6 steps</Note><Note x={0.93} y={0.93 ** 20} dx={8} dy={10} color={C.neg} size={12}>20 steps</Note>
            <Dot x={p.good} y={many.right} r={8} color={C.goal} />
          </Plot>
          </>}
        </>
      }
      readout={p.tools ? [{ label: "Right, over 2,000 runs", value: pct(many.right), tone: "goal" }, { label: "Calls per run", value: fmt(many.calls, 1), tone: "neg" }, { label: "Stopped by the budget", value: pct(many.out) }] : undefined}
      say={!p.tools ? "Tools turn a talker into a doer. Switch them back on." : p.check ? "Now every step must give the same result twice before it counts. It costs more than double and catches nearly every slip." : "The green dot is the measured success of whole runs. One slip anywhere spoils everything that follows."}
    >
      <Wide><div className="flex flex-wrap gap-2"><Transport play="Watch a run" playing={p.playing && !end} onPlay={(playing) => set({ playing, at: end ? 0 : p.at })} onStep={() => set({ at: end ? 1 : p.at + 1 })} /><LabButton onClick={() => set({ seed: p.seed + 1 })}>Another run</LabButton></div></Wide>
      <Slider label="Chance that a single call is right" min={0.5} max={1} step={0.01} value={p.good} show={pct} onChange={(good) => set({ good })} />
      <Slider label="Budget: calls allowed" min={6} max={40} step={1} value={p.budget} onChange={(budget) => set({ budget })} />
      <Toggle label="Check every step by doing it twice" on={p.check} onChange={(check) => set({ check })} />
      <Toggle label="Give it tools" on={p.tools} onChange={(tools) => set({ tools })} />
    </Bench>
  );
}
