import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const m4 = (p: Record<string, number>) => `[${[0, 1, 2, 3].map((i) => `[${[0, 1, 2, 3].map((j) => p[`x${i * 4 + j}`]).join(", ")}]`).join(",\n           ")}]`;

export const language: Record<string, Code> = {
  tokenization: (p) => js`
// Learn: glue the most frequent neighbouring pair, again and again.
const { merges } = learnMerges(STORY, ${p.merges});
show("Last pairs glued", merges.slice(-6).map(m => m.join(" + ")).join(", "));

// Use: apply the same gluing to new text.
const text = ${p.text};
const tokens = tokenize(text, merges);
show("Tokens", tokens.length);
show("Cut into", tokens.join(" | "));
show("Characters per token", fmt([...text].length / tokens.length, 1));
`,
  "self-attention": (p) => js`
// Rows: hungry, cats, chase, mice. Columns: noun, quality, action, hunter.
const X = ${raw(m4(p))};
const WQ = [[0.2, 1.2, 0], [1.4, 0, 0.1], [0.9, 0, 1.1], [0, 0.4, 0]];
const WK = [[1.5, 0.1, 0.2], [0, 1.2, 0.1], [0, 0.2, 1.3], [0.2, 0, 0.4]];
const WV = [[1, 0, 0.2, 0], [0, 1, 0, 0.2], [0, 0.1, 1, 0], [0.2, 0, 0, 1]];

const Q = matmul(X, WQ).map(r => r.map(v => v * ${p.sharp}));
const K = matmul(X, WK);
const V = matmul(X, WV);

const scores = matmul(Q, transpose(K)).map((row, i) =>
  row.map((v, j) => ${raw(p.causal ? "j > i ? -Infinity : v / Math.sqrt(3)" : "v / Math.sqrt(3)")}));
const shares = scores.map(row => softmax(row));
const out = matmul(shares, V);

const round = M => M.map(r => r.map(v => +fmt(v)));
show("Scores", round(scores));
show("Shares", round(shares));
show("Words out", round(out));
`,
  "positional-encoding": (p) => js`
const dim = ${p.dim};
// Pairs of waves, each slower than the last.
const place = i => range(dim).map(d => {
  const w = 1 / 10000 ** (2 * Math.floor(d / 2) / dim);
  return d % 2 ? Math.cos(i * w) : Math.sin(i * w);
});
show("Fingerprint of position ${p.pos}", place(${p.pos}).slice(0, 8));
show("Likeness to its neighbours", [1, 2, 5, 10].map(k => k + " away: " + fmt(cosine(place(${p.pos}), place(${p.pos} + k)))).join(", "));

const words = { dog: [1, 0, 0.2], bites: [0, 1, 0.1], man: [0.3, 0.1, 1] };
const order = ${raw(p.swap ? '["man", "bites", "dog"]' : '["dog", "bites", "man"]')};
const X = order.map((w, i) => words[w].map((v, k) => v${raw(p.use ? " + 0.9 * positional(i, 4)[k]" : "")}));
show("What “bites” knows after attention", attention(X, X, X).out[1].map(v => +fmt(v, 3)));
`,
  transformers: (p) => js`
const letters = "ABCDE";
const seq = [...${p.seq}].map(c => letters.indexOf(c));
const n = seq.length;
const only = (size, k) => range(size).map(i => +(i === k));
const token = seq.map(t => only(5, t));
const place = range(n).map(i => only(n, i));

// Layer 1: ask for the position before mine, copy the letter there.
const ask1 = range(n).map(i => range(n).map(j => (j === i - 1 ? 12 * Math.sqrt(n) : 0)));
const before = attention(ask1, place, token, true).out.map((r, i) => (i${raw(p.use1 ? "" : " && false")} ? r : r.map(() => 0)));

// Layer 2: ask who has my letter just before them, copy what stands there.
const ask2 = token.map(r => r.map(v => v * 9 * Math.sqrt(5)));
const guess = attention(ask2, before, token, true).out;

const chances = softmax(guess[n - 1].map(v => v * 5));
show("Chances for the next letter", [...letters].map((c, i) => c + " " + pct(chances[i])).join(", "));
show("It writes", letters[argmax(chances)]);
`,
  "language-models": (p) => js`
const text = words(STORY);
// Count what follows every group of ${p.order} words, and of fewer.
const model = trainNGram(text, ${p.order});
let said = words(${p.text});

const next = nextToken(model, said).slice(0, ${p.k});
const chances = softmax(next.map(o => Math.log(o.p)), ${p.temp});
show("Next word", next.slice(0, 6).map((o, i) => o.token + " " + pct(chances[i])).join(", "));
show("Uncertainty about the next word", fmt(entropy(chances), 1) + " bits");

// Write on: draw a word, add it, ask again.
const r = rng(1);
for (let i = 0; i < 25; i++) {
  const options = nextToken(model, said).slice(0, ${p.k});
  const q = softmax(options.map(o => Math.log(o.p)), ${p.temp});
  said.push(options[pick(q, r)].token);
}
show("It writes", said.join(" "));
`,
  "fine-tuning": (p) => js`
const story = words(STORY);
const questions = words("question : who lit the lamp ? question : who had a dog ? question : where was the lighthouse ? question : who rang the bell ?");
// The base model has read a story and a list of questions.
const base = trainNGram(story, 4, trainNGram(questions, 4), 1);
// Fine-tuning: carry on training, on questions with answers.
const model = ${raw(p.dose ? `trainNGram(words(LESSONS_QA), 4, base, ${p.dose})` : "base")};

const said = words("question : " + ${p.ask});
for (let i = 0; i < 24; i++) {
  const word = nextToken(model, said)[0].token;
  if (word === "done") break;
  said.push(word);
}
show("It writes", said.join(" "));
`,
  distillation: (p) => js`
const asXY = pts => pts.map(q => ({ x: [q.x, q.y], y: q.c }));
const test = dataset("moons", 400, 0.12, 78);
const right = net => pct(mean(test.map(q => +((predict(net, [q.x, q.y]) >= 0.5) === (q.c === 1)))));
const r = rng(4);
const model = (sizes, seed) => { const net = makeNet(sizes, "tanh", seed); return { net, memory: optInit(flatten(net).length) }; };
const study = (m, data, rounds) => { for (let i = 0; i < rounds; i++) trainEpoch(m.net, m.memory, data, { opt: "adam", lr: 0.02 }, r); };
const steps = ${p.steps || 260};

const teacher = model([2, 20, 20, 1], 3);
study(teacher, asXY(dataset("moons", 160, 0.12, 21)), Math.min(60, steps));

// 120 points without labels. The teacher says how sure it is, softened.
const soft = dataset("moons", 120, 0.2, 50).map(q => {
  const x = [q.x, q.y];
  const c = clamp(predict(teacher.net, x), 1e-6, 1 - 1e-6);
  return { x, y: sigmoid(Math.log(c / (1 - c)) / ${p.temp}) };
});
const alone = model([2, 6, 1], 5), taught = model([2, 6, 1], 5);
for (let t = 60; t < steps; t++) {
  study(alone, asXY(dataset("moons", ${p.few}, 0.12, 6)), 4);
  study(taught, soft, 1);
}
show("Teacher", right(teacher.net));
show("Student on its own", right(alone.net));
show("Student taught by the teacher", right(taught.net));
`,
  quantization: (p) => js`
// Train a small network, then round its weights.
const net = makeNet([2, 10, 10, 1], "tanh", 8);
const memory = optInit(flatten(net).length);
const r = rng(2);
const seen = dataset("circle", 100, 0.06, 31).map(q => ({ x: [q.x, q.y], y: q.c }));
for (let i = 0; i < 120; i++) trainEpoch(net, memory, seen, { opt: "adam", lr: 0.02 }, r);
${raw(p.outlier ? "net.W[1][0][0] = 14;                    // one weight far larger than the others\n" : "")}
const test = dataset("circle", 400, 0.06, 90);
const right = () => pct(mean(test.map(q => +((predict(net, [q.x, q.y]) >= 0.5) === (q.c === 1)))));
show("Full precision", right());

// The largest weight sets the ruler; everything else snaps to its marks.
const round = w => {
  const marks = 2 ** (${p.bits} - 1) - 1;
  const step = Math.max(...w.map(Math.abs)) / marks || 1;
  return w.map(v => Math.round(v / step) * step);
};
${raw(p.split ? "net.W = net.W.map(m => m.map(round));    // a ruler for each row\nnet.B = net.B.map(round);" : "unflatten(net, round(flatten(net)));     // one ruler for all")}
show("${p.bits} bits", right());
show("A model with 7 billion weights", fmt(7 * ${p.bits} / 8, 1) + " GB");
`,
  rag: (p) => js`
const pages = [
  "You can return shoes within 30 days for a full refund. Worn shoes can be exchanged once.",
  "Delivery takes three days. Orders above 2,000 rupees are shipped free of charge.",
  "The shop in Pune is open from ten to eight. It is closed on Mondays.",
  "We repair soles for five years after purchase. A repair costs 400 rupees.",
];
const question = ${p.q};

// Turn text into numbers: one per word, rare words count more.
const list = t => t.toLowerCase().match(/[a-z]+/g) ?? [];
const all = [...new Set(pages.flatMap(list))];
const rare = all.map(w => Math.log(pages.length / pages.filter(q => list(q).includes(w)).length) + 0.05);
const vector = t => all.map((w, i) => list(t).filter(x => x === w).length * rare[i]);

const found = pages
  .map(page => ({ page, like: cosine(vector(question), vector(page)) }))
  .sort((a, b) => b.like - a.like)
  .slice(0, ${p.k});
found.forEach(f => show("Likeness " + fmt(f.like), f.page));

show("What the model is sent", ${raw(p.on ? '"Answer using only these pages.\\n" + found.map(f => f.page).join("\\n") + "\\n"' : '""')} + "Question: " + question);
// This version matches only whole words. The bench also knows that
// “send back” and “return” mean the same.
`,
  "mixture-of-experts": (p) => js`
const task = x => x < -0.4 ? -1.6 * (x + 0.4) - 0.6 : x < 0.25 ? -0.6 + 1.7 * (x + 0.4) : 0.5 + Math.sin(7 * (x - 0.25)) * 0.35;
const n = ${p.n};
const xs = range(80).map(i => -1 + 2 * i / 79);
const r = rng(12);
// Per expert: slope, height. Per expert in the router: slope, height.
const w = range(n * 4).map(i => i % 4 === 2 ? 5 * ((Math.floor(i / 4) + 0.5) / n * 2 - 1) : normal(r, 0, 0.3));
const memory = optInit(w.length);
const gate = x => softmax(range(n).map(k => w[k * 4 + 2] * x + w[k * 4 + 3]));
const say = (k, x) => w[k * 4] * x + w[k * 4 + 1];

for (let t = 0; t < ${p.steps || 160} * 8; t++) {
  const slope = w.map(() => 0);
  for (const x of xs) {
    const g = gate(x);
    // Whoever explains this point best gets the credit for it.
    const fit = g.map((v, k) => v * Math.exp(-((say(k, x) - task(x)) ** 2) / 0.08) + 1e-9);
    const credit = fit.map(v => v / sum(fit));
    for (let k = 0; k < n; k++) {
      const d = credit[k] * (say(k, x) - task(x)) * 25;
      slope[k * 4] += d * x; slope[k * 4 + 1] += d;
      slope[k * 4 + 2] += (g[k] - credit[k]) * x; slope[k * 4 + 3] += g[k] - credit[k];
    }
  }
  optStep("adam", w, slope, memory, 0.05);
}
const answer = x => {
  const g = gate(x);
  const awake = range(n).sort((a, b) => g[b] - g[a]).slice(0, ${p.top});
  return sum(awake.map(k => g[k] * say(k, x))) / sum(awake.map(k => g[k]));
};
show("Typical error", fmt(Math.sqrt(mean(xs.map(x => (answer(x) - task(x)) ** 2))), 3));
show("Router at x = ${p.x}", gate(${p.x}));
`,
  "vision-transformers": (p) => js`
const picture = PICTURES[${p.pic}].make();
const size = ${p.size};
const g = 28 / size;

// Cut the picture into squares. Each square becomes one row of numbers.
const patches = range(g * g).map(k => range(size * size).map(q =>
  picture[Math.floor(k / g) * size + Math.floor(q / size)][(k % g) * size + q % size]));
show("Patches (tokens)", patches.length);
show("Numbers per patch", patches[0].length);
show("Attention pairs", (patches.length ** 2).toLocaleString("en"));

// Which patches look like the chosen one?
const at = ${p.at};
const mid = mean(patches.flat());
const like = patches.map(v => cosine(v.map(x => x - mid), patches[at].map(x => x - mid)));
const near = patches.map((_, k) => -Math.hypot(Math.floor(k / g) - Math.floor(at / g), k % g - at % g) / g);
const shares = softmax(like.map((s, k) => ${p.sharp} * (${+(1 - p.pos).toFixed(2)} * s + ${p.pos} * 3 * near[k])));
show("Its largest shares", range(g * g).sort((a, b) => shares[b] - shares[a]).slice(0, 5).map(k => "patch " + (k + 1) + ": " + pct(shares[k])).join(", "));
`,
};

