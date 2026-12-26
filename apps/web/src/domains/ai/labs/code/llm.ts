import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const SEES: Record<string, string> = { full: "true", window: "i - j < w", marks: "i - j < w || j % w === 0" };
const KEEP: Record<string, string> = { words: "bm25(byWord, plainWords(q))", meaning: "alikeBy(byMeaning, meanings(q))", both: "mergeRanks([rankOf(bm25(byWord, plainWords(q))), rankOf(alikeBy(byMeaning, meanings(q)))])" };

export const llm: Record<string, Code> = {
  "efficient-attention": (p) => js`
const n = 24, w = ${p.w};
const sees = (i, j) => j <= i && (${raw(SEES[p.kind])});

// How many layers until the last word has heard of the first?
let known = new Set([n - 1]), layers = 0;
while (!known.has(0)) {
  known = new Set([...known].flatMap(i => range(n).filter(j => sees(i, j))));
  layers++;
}
show("Layers until the last word hears of the first", layers);
show("Pairs per layer in ${raw(p.tokens.toLocaleString("en"))} tokens", pairsOf(${p.kind}, w * 1000, ${p.tokens}).toLocaleString("en"));

// Keys and values: 2 lists, 32 layers, 128 numbers per head, 2 bytes each
const stored = ${raw(p.kind === "window" ? `Math.min(${p.tokens}, w * 1000)` : String(p.tokens))};
show("Memory for keys and values", fmt(2 * 32 * ${p.kv} * 128 * 2 * stored / 1e9, 1) + " GB");
`,
  "rotary-embeddings": (p) => js`
const speed = 10000 ** (-2 * ${p.pair} / 8) / ${p.stretch};        // pair ${p.pair + 1} of 4
const turn = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

const query = [1, 0], key = [0.8, 0.6];
const at = place => dot(turn(query, place * speed), turn(key, (place + ${p.gap}) * speed));
show("Before turning", fmt(dot(query, key), 3));
show("Score at place ${p.place}", fmt(at(${p.place}), 3));
show("Same distance, 1,000 words later", fmt(at(${p.place} + 1000), 3));
show("Turn per word", fmt(speed * 180 / Math.PI) + "°");
`,
  "transformer-size": (p) => js`
const m = { ...BUILDS.${raw(p.base)} };
const d = m.width * ${p.width}, ff = m.ff * ${p.width}, layers = m.layers * ${p.layers};
const bias = m.bias ? 1 : 0;
const side = d / m.heads * m.kv;                       // width of keys and values

const words = (m.vocab + m.places) * d;
const attention = layers * (2 * d * d + 2 * d * side + bias * (2 * d + 2 * side));
const feed = layers * ((m.gated ? 3 : 2) * d * ff + bias * (d + ff));
const norms = (2 * layers + 1) * d * (1 + bias);
const output = m.tied ? 0 : m.vocab * d;               // tied: the word table is used again

const total = words + attention + feed + norms + output;
show("Weights in total", total.toLocaleString("en"));
show("In the feed-forward layers", pct(feed / total));
show("Memory for the weights", fmt(total * ${p.bits} / 8 / 1e9, 2) + " GB");
`,
  sampling: (p) => js`
const { words } = NEXT[${p.ask}];
const chances = softmax(words.map(w => w[1]), ${p.temp});          // temperature
const best = Math.max(...chances);

let used = 0;
const kept = chances.map((c, i) => {                 // the words are sorted, best first
  const stays = i < ${p.k} && used < ${p.top} && c >= ${p.min} * best;
  used += c;
  return stays ? c : 0;
});
const odds = kept.map(c => c / sum(kept));

const r = rng(${p.seed}), drawn = range(200).map(() => words[drawFrom(odds, r)][0]);
show("Words that can still be drawn", odds.filter(c => c > 0).length + " of 12");
show("Different words in 200 draws", new Set(drawn).size);
show("Twelve draws", drawn.slice(0, 12).join(", "));
`,
  "training-data": (p) => js`
const pile = webPile();
const pieces = t => new Set(range(t.length - 2).map(i => t.slice(i, i + 3).join(" ")));
const alike = (a, b) => { const both = [...a].filter(x => b.has(x)).length; return both / (a.size + b.size - both); };
const adverts = new Set("buy cheap watches now click here best price free money win".split(" "));

const kept = [], seen = [];
for (const page of pile.pages) {
  const mine = pieces(page.text);
  if (${p.spam} && mean(page.text.map(w => adverts.has(w) ? 1 : 0)) > 0.3) continue;
  if (${p.exam} && pile.exam.some(e => { const x = [...pieces(e)]; return x.filter(s => mine.has(s)).length / x.length > 0.6; })) continue;
  if (${p.alike} <= 1 && seen.some(s => alike(s, mine) >= ${p.alike})) continue;
  kept.push(page); seen.push(mine);
}
const [fresh, exam, unseen] = readPile(kept, ${p.budget}, [pile.fresh, pile.exam, pile.unseen]);
show("Pages kept", kept.length);
show("Surprise at new text", fmt(fresh) + " bits");
show("Surprise at the exam", fmt(exam) + " bits");
show("Surprise at a new exam", fmt(unseen) + " bits");
`,
  "chain-of-thought": (p) => js`
const r = rng(1), tasks = 2000, long = ${p.long}, depth = ${p.depth};
const sign = () => (r() < 0.5 ? -1 : 1), move = () => sign() * (1 + Math.floor(r() * 9));
const slip = () => (r() < ${p.slip} ? sign() * (r() < 0.5 ? 1 : 10) : 0);
let atOnce = 0, written = 0, voted = 0;

for (let t = 0; t < tasks; t++) {
  const moves = range(long).map(move), right = sum(moves);
  // In the head: the first few sums are done, the rest is guessed.
  if (sum(moves.map((m, i) => i < depth ? m + slip() : move())) === right) atOnce++;
  // On paper: every sum is done, and each can go wrong.
  const answers = range(${p.votes}).map(() => sum(moves.map(m => m + slip())));
  if (answers[0] === right) written++;
  const votes = a => answers.filter(b => b === a).length;
  if ([...answers].sort((a, b) => votes(b) - votes(a))[0] === right) voted++;
}
show("Right at once", pct(atOnce / tasks));
show("Right step by step", pct(written / tasks));
show("Right with a vote", pct(voted / tasks));
show("No slip in any step, by formula", pct((1 - ${p.slip}) ** long));
`,
  "structured-output": (p) => js`
const r = rng(3);
const write = () => range(FORM_STEPS).map(at => {
  const { options } = formOdds(at, { temp: ${p.temp}, shown: ${p.shown}, force: false });
  ${raw(p.force ? "const allowed = options.map(x => x.fits ? x.p : 0);   // the schema crosses out the rest" : "const allowed = options.map(x => x.p);                // nothing is crossed out")}
  return options[drawFrom(allowed.map(c => c / sum(allowed)), r)].t;
}).join("");

const answers = range(500).map(write);
show("Fit the schema", pct(mean(answers.map(t => fits(t) ? 1 : 0))));
show("Fit, and are also right", pct(mean(answers.map(t => t === '{"count": 2, "size": "L", "colour": "red"}' ? 1 : 0))));
show("First answer", answers[0]);
`,
  hnsw: (p) => js`
const web = buildWeb(${p.m}), q = [${p.x}, ${p.y}];
const far = i => Math.hypot(web.pts[i][0] - q[0], web.pts[i][1] - q[1]);

function search(level, start, wide) {
  const looked = new Set([start]), done = new Set();
  let best = [start];
  for (;;) {
    const next = best.find(i => !done.has(i));          // the nearest one not yet visited
    if (next === undefined) return { best, looked };
    done.add(next);
    for (const j of web.links[level][next]) if (!looked.has(j)) { looked.add(j); best.push(j); }
    best = best.sort((a, b) => far(a) - far(b)).slice(0, wide);
  }
}
let at = 0, looked = 0, best;
for (let level = ${p.levels ? 2 : 0}; level >= 0; level--) {
  const s = search(level, at, level ? 1 : ${p.wide});
  best = s.best; at = best[0]; looked += s.looked.size;
}
const nearest = range(web.pts.length).sort((a, b) => far(a) - far(b)).slice(0, 5);
show("Points looked at", looked + " of 1,500");
show("Of the 5 nearest, found", nearest.filter(i => best.slice(0, 5).includes(i)).length + " of 5");
`,
  chunking: (p) => js`
const pieces = cutBook({ how: ${p.how}, size: ${p.size}, lap: ${Math.min(p.lap, p.size - 1)}, title: ${p.title} });
const words = t => [...meanings(t), ...plainWords(t).filter(w => /[a-z]+-[0-9]/.test(w))];   // keeps product numbers
const shelf = shelve(pieces.map(p => p.text), words);

let whole = 0, sent = 0;
for (const { q, page, line } of QUESTIONS) {
  const needed = linesOf(HANDBOOK[page].text)[line];
  const best = rankOf(alikeBy(shelf, words(q))).slice(0, ${p.k}).map(i => pieces[i].text);
  if (best.some(t => t.includes(needed))) whole++;
  sent += best.join(" ").split(" ").length;
}
show("Pieces in the index", pieces.length);
show("Whole answer found", whole + " of " + QUESTIONS.length);
show("Words sent per question", fmt(sent / QUESTIONS.length, 0));
show("First piece", pieces[0].text);
`,
  reranking: (p) => js`
const texts = LINES.map(l => l.text);
const byWord = shelve(texts, plainWords), byMeaning = shelve(texts, meanings);
const places = QUESTIONS.map(question => {
  const q = question.q;
  let order = rankOf(${raw(KEEP[p.how])});
  const again = order.slice(0, ${p.again}).sort((a, b) => readBoth(q, texts[b]) - readBoth(q, texts[a]));
  order = [...again, ...order.slice(${p.again})];
  return order.indexOf(rightLine(question)) + 1;
});
show("Right sentence in first place", places.filter(n => n === 1).length + " of " + places.length);
show("Among the first three", places.filter(n => n <= 3).length + " of " + places.length);
show("Places", places.join(" "));
`,
  "rag-evaluation": (p) => js`
const { marks } = gradeAssistant({ k: ${p.k}, floor: ${p.floor}, loose: ${p.loose} });
const known = marks.filter(m => m.known), claims = marks.flatMap(m => m.claims);

show("Recall", pct(mean(known.map(m => m.place <= ${p.k} ? 1 : 0))));
show("Mean reciprocal rank", fmt(mean(known.map(m => 1 / m.place))));
show("Precision", pct(mean(known.map(m => m.place <= ${p.k} ? 1 / ${p.k} : 0))));
show("Faithful", pct(mean(claims.map(c => c.covered ? 1 : 0))));
show("Right answers", pct(mean(marks.map(m => m.right ? 1 : 0))));
show("First wrong answer", marks.find(m => !m.right)?.q ?? "none");
`,
  "speech-recognition": (p) => js`
const sound = speak(${p.word}, ${p.noise});                       // 8,000 numbers per second
const columns = spectrogram(sound, ${p.wide});                  // one column per 20 ms
const letters = nameFrames(columns);                      // the best letter for each

let heard = "", last = "";
for (const c of letters) {
  if (c !== last && c !== "-") heard += c;                // join repeats, drop dashes
  last = c;
}
show("Numbers of sound", sound.length.toLocaleString("en"));
show("Letters by column", letters);
show("Heard", heard || "nothing");
`,
};
