"use client";

import { Bench, Choice, Slider, Terminal, Toggle, useParams, Wide } from "./kit";

const words = (text: string) => text.toLowerCase().replace(/[^a-z\s-]/g, " ").split(/\s+/).filter(Boolean);
const STOP = new Set(["the", "a", "an", "and", "was", "is", "of", "to", "in", "on", "it"]);
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, "").replace(/(.)\1$/, "$1");
const clean = (text: string, stop: boolean, stemming: boolean) =>
  words(text).filter((w) => !stop || !STOP.has(w)).map((w) => (stemming ? stem(w) : w));
const counts = (ws: string[]) => { const m = new Map<string, number>(); for (const w of ws) m.set(w, (m.get(w) ?? 0) + 1); return m; };
const pct = (x: number) => `${Math.round(x * 100)}%`;

/* ------------------------------------------------------- text as counts */
const CORPUS = [
  "the soup was hot and the soup was fresh",
  "the salad was fresh and the bread was warm",
  "the soup was cold and the bread was stale",
  "the cake was sweet and the tea was hot",
];

export function TextAsCounts() {
  const [p, set] = useParams({ text: CORPUS[0], stop: false, stemming: false, vocab: 6 });
  const kept = clean(p.text, p.stop, p.stemming);
  const mine = counts(kept);
  const docs = CORPUS.map((d) => new Set(clean(d, p.stop, p.stemming)));
  const rows = [...mine.entries()].map(([w, c]) => {
    const df = docs.filter((d) => d.has(w)).length;
    const idf = Math.log((1 + CORPUS.length) / (1 + df)) + 1;
    return { w, c, df, idf, tfidf: kept.length ? (c / kept.length) * idf : 0 };
  }).sort((a, b) => b.tfidf - a.tfidf || a.w.localeCompare(b.w));
  const shown = rows.slice(0, p.vocab);
  const top = shown[0];
  return (
    <Bench p={p}
      stage={<Terminal tall label="TF-IDF weights for the words in your text">{`Your text, as a row of numbers (top ${shown.length} of ${rows.length} words):\n\n${"word".padEnd(12)}${"count".padEnd(8)}${"in docs".padEnd(9)}${"IDF".padEnd(7)}TF-IDF\n${shown.map((r) => `${r.w.padEnd(12)}${String(r.c).padEnd(8)}${`${r.df} of 4`.padEnd(9)}${r.idf.toFixed(2).padEnd(7)}${r.tfidf.toFixed(3)}`).join("\n") || "(no words kept)"}\n\nThe four café reviews the IDF was learned from:\n${CORPUS.map((d, i) => `  ${i + 1}. ${d}`).join("\n")}`}</Terminal>}
      readout={[
        { label: "Words kept", value: kept.length },
        { label: "Different words", value: rows.length },
        { label: "Top word", value: top ? top.w : "—", tone: "goal" as const },
        { label: "Top TF-IDF", value: top ? top.tfidf.toFixed(3) : "0", tone: "pos" as const },
      ]}
      say={top ? `“${top.w}” carries the most weight: it appears ${top.c} time${top.c === 1 ? "" : "s"} here and in ${top.df} of the 4 reviews. Words in every review, like “the” and “was”, get an IDF near 1, so they cannot dominate however often they appear. Rare words are the informative ones.` : "No words are kept. Turn stop-word removal off, or type some words that are not stop words."}
    >
      <Wide><label className="block text-sm text-bench-soft">Your text<input data-setting="Your text" data-value={p.text} value={p.text} maxLength={90} spellCheck={false} onChange={(e) => set({ text: e.target.value })} className="mt-1.5 block w-full rounded-lg border border-bench-line bg-bench-deep px-3 py-2.5 text-base text-bench-ink" /></label></Wide>
      <Toggle label="Remove stop words" on={p.stop} onChange={(stop) => set({ stop })} />
      <Toggle label="Stem word endings" on={p.stemming} onChange={(stemming) => set({ stemming })} />
      <Wide><Slider label="Vocabulary shown (top words)" value={p.vocab} min={2} max={10} step={1} onChange={(vocab) => set({ vocab })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------- n-gram language models */
const SENTENCES = [
  "the cat sleeps on the warm mat", "the dog sleeps on the cold floor", "the cat drinks the warm milk",
  "the bird sings in the tall tree", "the dog runs in the green park", "the cat runs after the small bird",
  "the warm sun heats the cold floor", "the small bird drinks the cold water",
];
const HELD_OUT = "the cat sleeps on the cold mat";

function ngramModel(order: number, smoothing: boolean) {
  const table = new Map<string, Map<string, number>>();
  const vocab = new Set<string>();
  for (const s of SENTENCES) {
    const ws = ["<s>", ...words(s), "</s>"];
    ws.forEach((w) => vocab.add(w));
    for (let i = 1; i < ws.length; i++) {
      const ctx = ws.slice(Math.max(0, i - order + 1), i).join(" ") || "<s>";
      if (!table.has(ctx)) table.set(ctx, new Map());
      const m = table.get(ctx)!;
      m.set(ws[i], (m.get(ws[i]) ?? 0) + 1);
    }
  }
  const prob = (ctx: string, w: string) => {
    const m = table.get(ctx);
    const total = m ? [...m.values()].reduce((a, b) => a + b, 0) : 0;
    const c = m?.get(w) ?? 0;
    return smoothing ? (c + 0.1) / (total + 0.1 * vocab.size) : total ? c / total : 0;
  };
  const ws = ["<s>", ...words(HELD_OUT), "</s>"];
  let logp = 0, unseen = 0;
  for (let i = 1; i < ws.length; i++) {
    const ctx = ws.slice(Math.max(0, i - order + 1), i).join(" ") || "<s>";
    const pr = prob(ctx, ws[i]);
    if (pr === 0) unseen++;
    logp += Math.log(Math.max(pr, 1e-12));
  }
  const perplexity = unseen && !smoothing ? Infinity : Math.exp(-logp / (ws.length - 1));
  // Greedy generation from "<s> the" (or "<s>" for unigrams).
  const out: string[] = [];
  let history = ["<s>"];
  for (let step = 0; step < 8; step++) {
    const ctx = history.slice(-(order - 1)).join(" ") || "<s>";
    let best = "</s>", bestP = -1;
    for (const w of vocab) { const pr = prob(ctx, w); if (pr > bestP) { bestP = pr; best = w; } }
    if (best === "</s>") break;
    out.push(best);
    history = [...history, best];
  }
  const ctxNow = history.slice(-(order - 1)).join(" ") || "<s>";
  const next = [...vocab].map((w) => [w, prob(ctxNow, w)] as const).sort((a, b) => b[1] - a[1]).slice(0, 4);
  return { perplexity, unseen, generated: out.join(" "), next };
}

export function NgramLanguageModels() {
  const [p, set] = useParams({ order: 2, smoothing: true });
  const m = ngramModel(p.order, p.smoothing);
  return (
    <Bench p={p}
      stage={<Terminal tall label="An n-gram model generating a sentence and scoring a held-out one">{`Learned from ${SENTENCES.length} tiny sentences, e.g. “${SENTENCES[0]}”.\n\nGreedy generation (always pick the most likely next word):\n  “${m.generated}”\n\nMost likely words after that:\n${m.next.map(([w, pr]) => `  ${w.padEnd(10)} ${pct(pr)}`).join("\n")}\n\nHeld-out sentence it never saw:\n  “${HELD_OUT}”`}</Terminal>}
      readout={[
        { label: "Order (n)", value: p.order },
        { label: "Perplexity", value: Number.isFinite(m.perplexity) ? m.perplexity.toFixed(1) : "∞", tone: "goal" as const },
        { label: "Impossible words", value: m.unseen, tone: "neg" as const },
      ]}
      say={p.smoothing
        ? `Perplexity ${m.perplexity.toFixed(1)} means the model is, on average, as unsure as if it were choosing between about ${Math.round(m.perplexity)} words. Smoothing gives unseen pairs a small chance instead of zero, so one surprise cannot make the whole sentence impossible.`
        : m.unseen
          ? `Without smoothing, ${m.unseen} word${m.unseen === 1 ? "" : "s"} in the held-out sentence ${m.unseen === 1 ? "was" : "were"} never seen after ${m.unseen === 1 ? "its" : "their"} context, so the sentence gets probability zero and perplexity is infinite. One unseen pair ruins everything.`
          : "No impossible words at this order, even without smoothing — the contexts are short enough that everything was seen."}
    >
      <Wide><Slider label="Order n (words of context, plus the word itself)" value={p.order} min={1} max={3} step={1} onChange={(order) => set({ order })} /></Wide>
      <Toggle label="Smoothing (unseen pairs get a small chance)" on={p.smoothing} onChange={(smoothing) => set({ smoothing })} />
    </Bench>
  );
}

/* ---------------------------------------------------- text classification */
const WEIGHTS: Record<string, number> = {
  wonderful: 2.2, lovely: 1.8, fresh: 1.2, hot: 0.7, friendly: 1.5, quick: 0.8, tasty: 1.6, clean: 1.0,
  terrible: -2.2, awful: -2.0, cold: -0.9, stale: -1.4, rude: -1.7, slow: -1.0, dirty: -1.5, bland: -1.2,
  soup: 0.1, bread: 0.1, cafe: 0, table: 0, good: 1.4, bad: -1.4, not: 0, never: -0.3,
};
const REVIEWS: [string, boolean][] = [
  ["wonderful fresh soup and friendly staff", true], ["lovely tasty bread, quick and clean", true],
  ["hot soup, friendly and fresh", true], ["good cafe, tasty and quick", true],
  ["fresh and lovely, wonderful table", true], ["good soup, but slow", true], ["hot and clean, a little bland", true],
  ["terrible cold soup and rude staff", false], ["awful stale bread, slow and dirty", false],
  ["cold bland soup, never again", false], ["bad cafe, rude and slow", false],
  ["dirty table and stale bread", false], ["lovely table, terrible soup", false], ["fresh bread, awful coffee", false],
];
const score = (text: string) => words(text).reduce((s, w) => s + (WEIGHTS[w] ?? 0), 0);
const chance = (text: string) => 1 / (1 + Math.exp(-score(text)));

export function TextClassification() {
  const [p, set] = useParams({ text: "wonderful fresh soup, friendly and quick", threshold: 0.5 });
  const ws = words(p.text).filter((w) => w in WEIGHTS);
  const pr = chance(p.text);
  const verdict = pr >= p.threshold;
  let tp = 0, fp = 0, fn = 0;
  for (const [r, positive] of REVIEWS) {
    const said = chance(r) >= p.threshold;
    if (said && positive) tp++; else if (said) fp++; else if (positive) fn++;
  }
  const precision = tp + fp ? tp / (tp + fp) : 1;
  const recall = tp + fn ? tp / (tp + fn) : 1;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return (
    <Bench p={p}
      stage={<Terminal tall label="Word pushes adding up to a sentiment score">{`Each known word pushes the score; the sigmoid turns the total into a chance.\n\n${ws.map((w) => `  ${w.padEnd(12)} ${WEIGHTS[w] >= 0 ? "+" : ""}${WEIGHTS[w].toFixed(1)}`).join("\n") || "  (no known words)"}\n  ${"total".padEnd(12)} ${score(p.text) >= 0 ? "+" : ""}${score(p.text).toFixed(1)}  →  chance positive ${pct(pr)}\n\nJudged on ${REVIEWS.length} held-out reviews at this threshold:\n  caught ${tp} of 7 positive, wrongly flagged ${fp} negative, missed ${fn} positive.`}</Terminal>}
      readout={[
        { label: "Chance positive", value: pct(pr), tone: "pos" as const },
        { label: "Verdict", value: verdict ? "positive" : "negative", tone: "goal" as const },
        { label: "Precision", value: pct(precision) },
        { label: "Recall", value: pct(recall) },
        { label: "F1", value: f1.toFixed(2), tone: "neg" as const },
      ]}
      say={`The words add up like naive Bayes evidence (logistic regression learns the same kind of weights, jointly). At a threshold of ${p.threshold.toFixed(2)} the held-out reviews give precision ${pct(precision)} and recall ${pct(recall)}. Raising the threshold demands more evidence: fewer false alarms, more missed positives. Note “not” has weight 0 — a bag of words cannot see what it negates.`}
    >
      <Wide><label className="block text-sm text-bench-soft">Review to judge<input data-setting="Review to judge" data-value={p.text} value={p.text} maxLength={90} spellCheck={false} onChange={(e) => set({ text: e.target.value })} className="mt-1.5 block w-full rounded-lg border border-bench-line bg-bench-deep px-3 py-2.5 text-base text-bench-ink" /></label></Wide>
      <Wide><Slider label="Threshold for calling it positive" value={p.threshold} min={0.1} max={0.9} step={0.05} show={(v) => v.toFixed(2)} onChange={(threshold) => set({ threshold })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------- sequence labelling */
type Tag = "B-PER" | "B-LOC" | "B-ORG" | "I-ORG" | "O";
const TAG_SENTENCES: Record<string, { words: string[]; local: Record<Tag, number>[] }> = {
  maya: {
    words: ["Maya", "paid", "the", "baker", "in", "Paris"],
    local: [
      { "B-PER": 3, "B-LOC": 1, "B-ORG": 0, "I-ORG": 0, O: 0 }, { "B-PER": 0, "B-LOC": 0, "B-ORG": 0, "I-ORG": 0, O: 3 },
      { "B-PER": 0, "B-LOC": 0, "B-ORG": 0, "I-ORG": 0, O: 3 }, { "B-PER": 1, "B-LOC": 0, "B-ORG": 0, "I-ORG": 0, O: 2 },
      { "B-PER": 0, "B-LOC": 0, "B-ORG": 0, "I-ORG": 0, O: 3 }, { "B-PER": 2.5, "B-LOC": 2, "B-ORG": 0, "I-ORG": 0, O: 0 },
    ],
  },
  bank: {
    words: ["The", "Bank", "of", "England", "raised", "rates"],
    local: [
      { "B-PER": 0, "B-LOC": 0, "B-ORG": 0, "I-ORG": 0, O: 3 }, { "B-PER": 0, "B-LOC": 1, "B-ORG": 2, "I-ORG": 0, O: 0 },
      { "B-PER": 0, "B-LOC": 0, "B-ORG": 0, "I-ORG": 1, O: 3 }, { "B-PER": 0, "B-LOC": 2.5, "B-ORG": 0, "I-ORG": 1.5, O: 0 },
      { "B-PER": 0, "B-LOC": 0, "B-ORG": 0, "I-ORG": 0, O: 3 }, { "B-PER": 0, "B-LOC": 0, "B-ORG": 0, "I-ORG": 0, O: 3 },
    ],
  },
  river: {
    words: ["Jordan", "crossed", "the", "river", "Jordan"],
    local: [
      { "B-PER": 2, "B-LOC": 2.5, "B-ORG": 0, "I-ORG": 0, O: 0 }, { "B-PER": 0, "B-LOC": 0, "B-ORG": 0, "I-ORG": 0, O: 3 },
      { "B-PER": 0, "B-LOC": 0, "B-ORG": 0, "I-ORG": 0, O: 3 }, { "B-PER": 0, "B-LOC": 1, "B-ORG": 0, "I-ORG": 0, O: 2 },
      { "B-PER": 2, "B-LOC": 2.5, "B-ORG": 0, "I-ORG": 0, O: 0 },
    ],
  },
};
const TAGS: Tag[] = ["B-PER", "B-LOC", "B-ORG", "I-ORG", "O"];
const transition = (a: Tag, b: Tag) =>
  b === "I-ORG" ? (a === "B-ORG" || a === "I-ORG" ? 2 : -5)
  : a === "O" && b === "O" ? 1
  : a === b && b !== "O" ? -3
  : b === "O" ? 0.5 : 0;
// CRF-style context features: the neighbouring words are evidence too.
const contextBonus = (ws: string[], i: number, t: Tag) =>
  (ws[i - 1] === "in" && t === "B-LOC" ? 2 : 0) +
  (ws[i - 1] === "of" && t === "I-ORG" ? 2 : 0) +
  (ws[i - 1] === "river" && t === "B-LOC" ? 2 : 0) +
  (ws[i + 1] === "crossed" && t === "B-PER" ? 2 : 0);

function viterbi(sentence: string, transitions: boolean) {
  const { words: ws, local } = TAG_SENTENCES[sentence];
  let dp = TAGS.map((t) => ({ score: local[0][t], path: [t] as Tag[] }));
  for (let i = 1; i < ws.length; i++) {
    dp = TAGS.map((t) => {
      let best = dp[0], bestScore = -Infinity;
      for (const prev of dp) {
        const s = prev.score + (transitions ? transition(prev.path[i - 1], t) + contextBonus(ws, i, t) : 0) + local[i][t];
        if (s > bestScore) { bestScore = s; best = prev; }
      }
      return { score: bestScore, path: [...best.path, t] };
    });
  }
  const best = dp.reduce((a, b) => (b.score > a.score ? b : a));
  const impossible = best.path.filter((t, i) => i > 0 && ((t !== "O" && t === best.path[i - 1]) || (t === "I-ORG" && best.path[i - 1] !== "B-ORG" && best.path[i - 1] !== "I-ORG"))).length;
  return { ws, path: best.path, score: best.score, impossible };
}

export function SequenceLabelling() {
  const [p, set] = useParams({ sentence: "maya", transitions: true });
  const r = viterbi(p.sentence, p.transitions);
  return (
    <Bench p={p}
      stage={<Terminal tall label="Words with their chosen name tags">{`Each word has local scores for person, place, organisation, or other (O).\n${p.transitions ? "Viterbi adds transition scores and context features, and picks the best whole path." : "Transitions are off: each word is judged alone."}\n\n${r.ws.map((w, i) => `  ${w.padEnd(10)} ${r.path[i]}`).join("\n")}`}</Terminal>}
      readout={[
        { label: "Best path score", value: r.score.toFixed(1), tone: "pos" as const },
        { label: "Names found", value: r.path.filter((t) => t !== "O").length, tone: "goal" as const },
        { label: "Impossible pairs", value: r.impossible, tone: "neg" as const },
      ]}
      say={p.transitions
        ? "Transitions rescue the local scores: a place after “in”, an organisation spanning several words, a person who crosses a river. The best path is a property of the whole sentence, not of each word alone — that is the HMM/CRF idea, and what recurrent networks later learn."
        : "Judged alone, a capitalised word looks like a person wherever it stands. Per-word argmax cannot know that “in Paris” is a place, or that one name should not start twice in a row."}
    >
      <Wide><Choice label="Sentence" value={p.sentence} options={[["maya", "Maya in Paris"], ["bank", "Bank of England"], ["river", "Jordan and Jordan"]]} onChange={(sentence) => set({ sentence })} /></Wide>
      <Toggle label="Transitions and context (Viterbi)" on={p.transitions} onChange={(transitions) => set({ transitions })} />
    </Bench>
  );
}

/* ---------------------------------------------------------- topic models */
const TOPIC_SETS: Record<number, [string, string[]][]> = {
  2: [["food and drink", ["soup", "bread", "tea", "cake"]], ["weather and travel", ["rain", "train", "road", "wind"]]],
  3: [["food", ["soup", "bread", "cake", "cheese"]], ["drink", ["tea", "coffee", "milk", "water"]], ["weather and travel", ["rain", "train", "road", "wind"]]],
  4: [["food", ["soup", "bread", "cake", "cheese"]], ["drink", ["tea", "coffee", "milk", "water"]], ["weather", ["rain", "wind", "sun", "snow"]], ["travel", ["train", "road", "ticket", "map"]]],
  5: [["food", ["soup", "bread", "cake", "cheese"]], ["drink", ["tea", "coffee", "milk", "water"]], ["weather", ["rain", "wind", "sun", "snow"]], ["travel", ["train", "road", "ticket", "map"]], ["animals", ["cat", "dog", "bird", "fish"]]],
  6: [["baked things", ["bread", "cake", "flour", "oven"]], ["hot drinks", ["tea", "coffee", "cup", "milk"]], ["weather", ["rain", "wind", "sun", "snow"]], ["travel", ["train", "road", "ticket", "map"]], ["animals", ["cat", "dog", "bird", "fish"]], ["leftovers", ["soup", "cheese", "water", "cold"]]],
};
const TOPIC_DOCS = ["soup bread tea", "rain train road", "cake coffee milk", "cat dog bird", "bread cheese soup", "wind rain sun"];

export function TopicModels() {
  const [p, set] = useParams({ topics: 3, seed: 1 });
  const base = TOPIC_SETS[p.topics];
  // A different seed shuffles which words lead each topic: the themes survive, the details move.
  const sets = base.map(([name, ws], i) => {
    const rot = (p.seed + i) % ws.length;
    return [name, [...ws.slice(rot), ...ws.slice(0, rot)]] as [string, string[]];
  });
  const mixtures = TOPIC_DOCS.map((doc) => {
    const ws = words(doc);
    const shares = sets.map(([, tw]) => ws.filter((w) => tw.includes(w)).length);
    const total = shares.reduce((a, b) => a + b, 0) || 1;
    return shares.map((s) => s / total);
  });
  const largest = Math.max(...sets.map((_, j) => mixtures.reduce((s, m) => s + m[j], 0) / mixtures.length));
  return (
    <Bench p={p}
      stage={<Terminal tall label="Topics as word lists and documents as mixtures">{`Topics found in a tiny corpus (top words first):\n${sets.map(([name, ws], i) => `  Topic ${i + 1} (${name}): ${ws.join(", ")}`).join("\n")}\n\nDocuments as mixtures:\n${TOPIC_DOCS.map((d, i) => `  “${d}” → ${mixtures[i].map((s, j) => (s ? `T${j + 1} ${pct(s)}` : "")).filter(Boolean).join(", ") || "no topic words"}`).join("\n")}`}</Terminal>}
      readout={[
        { label: "Topics", value: p.topics },
        { label: "Largest topic share", value: pct(largest), tone: "goal" as const },
        { label: "Seed", value: p.seed },
      ]}
      say={p.topics >= 6
        ? "With six topics for six short documents, themes fragment: “leftovers” is not a theme, it is the scraps. Too many topics memorise the corpus instead of summarising it. A topic is a distribution over words that a person then names — the model never says “food”."
        : "Each topic is only a list of words with weights, and each document a mixture of topics. Change the seed and the leading words shuffle: LDA finds a good explanation, not the explanation. Judging topics means reading them, and checking they stay stable."}
    >
      <Wide><Slider label="Number of topics" value={p.topics} min={2} max={6} step={1} onChange={(topics) => set({ topics })} /></Wide>
      <Wide><Slider label="Random seed" value={p.seed} min={1} max={3} step={1} onChange={(seed) => set({ seed })} /></Wide>
    </Bench>
  );
}

/* --------------------------------------------------------- summarisation */
const ARTICLE: [string, number][] = [
  ["The café on Mill Road will open its doors again on Monday after a fire closed it in March.", 0.92],
  ["Owner Ana Ruiz said the kitchen has been rebuilt with a larger oven.", 0.74],
  ["Regulars queued outside on Saturday for a first look at the new room.", 0.55],
  ["The fire began in an old fuse box and damaged the roof.", 0.68],
  ["Ruiz thanked neighbours who raised money for the repairs.", 0.61],
  ["The menu keeps the tomato soup and adds two salads.", 0.48],
];
const REFERENCE = "café Mill Road opens Monday after fire owner Ruiz rebuilt kitchen";
const ABSTRACTIVE = "The beloved café reopens Monday, bigger and better than ever, after neighbours saved it from permanent closure.";

export function Summarisation() {
  const [p, set] = useParams({ length: 2, mode: "extractive" });
  const ranked = ARTICLE.map(([s, score], i) => ({ s, score, i })).sort((a, b) => b.score - a.score);
  const picked = ranked.slice(0, p.length).sort((a, b) => a.i - b.i);
  const summary = p.mode === "abstractive" ? ABSTRACTIVE : picked.map((x) => x.s).join(" ");
  const refWords = new Set(words(REFERENCE));
  const sumWords = words(summary);
  const overlap = sumWords.filter((w) => refWords.has(w)).length;
  const rouge = overlap ? (2 * (overlap / sumWords.length) * (overlap / refWords.size)) / (overlap / sumWords.length + overlap / refWords.size) : 0;
  const unsupported = p.mode === "abstractive" ? 2 : 0;
  return (
    <Bench p={p}
      stage={<Terminal tall label="Sentences ranked for an extractive summary">{`Article sentences, scored by centrality (how much they overlap the rest):\n${ranked.map((x) => `  ${x.score.toFixed(2)}  ${picked.includes(x) && p.mode === "extractive" ? "★" : " "} ${x.s}`).join("\n")}\n\nSummary (${p.mode}):\n  ${summary}`}</Terminal>}
      readout={[
        { label: "Sentences kept", value: p.mode === "abstractive" ? 1 : p.length },
        { label: "ROUGE-1", value: rouge.toFixed(2), tone: "pos" as const },
        { label: "Unsupported claims", value: unsupported, tone: "neg" as const },
      ]}
      say={p.mode === "abstractive"
        ? "The rewrite reads beautifully and scores respectably on ROUGE — but “bigger and better than ever” and “saved it from permanent closure” are not in the article. ROUGE counts shared words; it cannot check faithfulness. That gap is why abstractive summaries need checking, not just scoring."
        : `Extractive summary: the ${p.length} most central sentence${p.length === 1 ? "" : "s"}, in article order. Every word is the article's own, so nothing can be invented — but the joins can be clumsy, and a central sentence is not always the important one.`}
    >
      <Wide><Slider label="Summary length (sentences)" value={p.length} min={1} max={4} step={1} onChange={(length) => set({ length })} /></Wide>
      <Wide><Choice label="Kind" value={p.mode} options={[["extractive", "Extractive (copy sentences)"], ["abstractive", "Abstractive (rewrite)"]]} onChange={(mode) => set({ mode })} /></Wide>
    </Bench>
  );
}

/* ------------------------------------------------------ question answering */
const PASSAGE = "The Mill Road café first opened in 1962. Ana Ruiz bought it in 2015 and rebuilt the kitchen after a fire in March. The tomato soup, made with basil from the garden, is its best-known dish.";
const QUESTIONS: Record<string, { q: string; spans: [string, number][]; right: string }> = {
  when: { q: "When did the café first open?", spans: [["1962", 0.93], ["2015", 0.41], ["March", 0.22]], right: "1962" },
  who: { q: "Who bought the café?", spans: [["Ana Ruiz", 0.91], ["the garden", 0.18], ["Mill Road", 0.12]], right: "Ana Ruiz" },
  dish: { q: "What is the best-known dish?", spans: [["tomato soup", 0.88], ["basil", 0.35], ["the kitchen", 0.1]], right: "tomato soup" },
  price: { q: "How much does the soup cost?", spans: [["1962", 0.38], ["2015", 0.3], ["March", 0.15]], right: "" },
};

export function QuestionAnswering() {
  const [p, set] = useParams({ question: "when", threshold: 0.4 });
  const item = QUESTIONS[p.question];
  const [best, confidence] = item.spans[0];
  const answered = confidence >= p.threshold;
  const answeredCount = Object.values(QUESTIONS).filter((x) => x.spans[0][1] >= p.threshold).length;
  const correct = answered && best === item.right;
  return (
    <Bench p={p}
      stage={<Terminal tall label="Candidate answer spans with scores">{`Passage:\n  ${PASSAGE}\n\nQuestion: ${item.q}\n\nCandidate spans, scored:\n${item.spans.map(([s, c]) => `  ${s.padEnd(16)} ${c.toFixed(2)}${c >= p.threshold ? "  ← above threshold" : ""}`).join("\n")}\n\n${answered ? `Answer: “${best}”` : "Answer: none — abstaining."}`}</Terminal>}
      readout={[
        { label: "Top confidence", value: confidence.toFixed(2), tone: "pos" as const },
        { label: "Verdict", value: answered ? (correct ? "answered, right" : "answered, wrong") : "abstained", tone: "goal" as const },
        { label: "Answered of 4", value: answeredCount, tone: "neg" as const },
      ]}
      say={item.right === ""
        ? answered
          ? "The passage never gives a price, but the threshold is low enough that the model guesses a year. Span extraction always finds a best span; only the threshold lets it say “not in the text”. Retrieval QA has the same duty, one step earlier."
          : "Correctly silent: the passage gives no price, and the best span scores below the threshold. Knowing when not to answer is half of question answering."
        : answered
          ? `The best span, “${best}”, clears the threshold and is right. Extractive QA copies its answer from the passage, so it cannot invent one — it can only pick the wrong span.`
          : "The right span exists but the threshold is set above its score, so the model abstains. Safety bought too dearly becomes uselessness; the threshold is a trade-off, not a virtue."}
    >
      <Wide><Choice label="Question" value={p.question} options={[["when", "When did it open?"], ["who", "Who bought it?"], ["dish", "Best-known dish?"], ["price", "Soup price? (absent)"]]} onChange={(question) => set({ question })} /></Wide>
      <Wide><Slider label="Abstention threshold" value={p.threshold} min={0.1} max={0.95} step={0.05} show={(v) => v.toFixed(2)} onChange={(threshold) => set({ threshold })} /></Wide>
    </Bench>
  );
}

/* ----------------------------------------------------- machine translation */
const MT: Record<string, { source: string[]; gloss: string[]; reference: string[] }> = {
  cat: { source: ["na", "milo", "tara", "sena"], gloss: ["the", "cat", "sleeps", "warmly"], reference: ["the", "cat", "sleeps", "warmly"] },
  train: { source: ["vel", "toro", "ka", "mira", "sena"], gloss: ["the", "train", "to", "town", "arrives"], reference: ["the", "train", "arrives", "in", "town"] },
};

export function MachineTranslation() {
  const [p, set] = useParams({ sentence: "train", order: "attention" });
  const item = MT[p.sentence];
  const output = p.order === "attention"
    ? item.reference
    : p.order === "literal"
      ? item.gloss
      : [...item.gloss].reverse();
  const refCounts = counts(item.reference);
  const matched = output.filter((w) => (refCounts.get(w) ?? 0) > 0 && (refCounts.set(w, refCounts.get(w)! - 1), true)).length;
  const bigrams = (ws: string[]) => ws.slice(1).map((w, i) => `${ws[i]} ${w}`);
  const refBi = new Set(bigrams(item.reference));
  const biMatched = bigrams(output).filter((b) => refBi.has(b)).length;
  const p1 = matched / output.length;
  const p2 = output.length > 1 ? biMatched / (output.length - 1) : 0;
  const bleu = p1 && p2 ? Math.sqrt(p1 * p2) : 0;
  const crossings = p.order === "attention" ? 1 : p.order === "literal" ? 2 : 6;
  return (
    <Bench p={p}
      stage={<Terminal tall label="Word alignment between an invented language and English">{`Kavari (invented):  ${item.source.join("  ")}\nWord-for-word:      ${item.gloss.join("  ")}\nReference English:  ${item.reference.join("  ")}\n\nSystem output (${p.order}):\n  “${output.join(" ")}”\n\nUnigram precision ${matched}/${output.length}, bigram precision ${biMatched}/${output.length - 1}.`}</Terminal>}
      readout={[
        { label: "BLEU (toy)", value: bleu.toFixed(2), tone: "goal" as const },
        { label: "Words matched", value: `${matched} of ${output.length}`, tone: "pos" as const },
        { label: "Alignment crossings", value: crossings, tone: "neg" as const },
      ]}
      say={p.order === "attention"
        ? "Attention lets each English word look back at the Kavari words it needs, in whatever order English wants them. Alignment stops being a fixed march from left to right — that is the bridge from phrase-based translation to encoder–decoder models."
        : p.order === "literal"
          ? "Every word is translated and none is wrong, yet the sentence is not English: Kavari puts the verb last. Word-for-word systems break on word order, which is why alignment and reordering were the hard part of classical MT."
          : "Reversed output keeps every right word and loses almost all the score: BLEU counts word pairs too, so scrambled order is punished even when the vocabulary is perfect. BLEU is a rough proxy — it cannot tell a fluent paraphrase from a lucky one."}
    >
      <Wide><Choice label="Sentence" value={p.sentence} options={[["cat", "The cat sleeps"], ["train", "The train arrives"]]} onChange={(sentence) => set({ sentence })} /></Wide>
      <Wide><Choice label="System" value={p.order} options={[["literal", "Word for word"], ["attention", "Attention alignment"], ["scrambled", "Scrambled order"]]} onChange={(order) => set({ order })} /></Wide>
    </Bench>
  );
}
