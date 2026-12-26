import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const list = (s: unknown) => String(s).split(",").filter(Boolean);
/** The bench measures its models every tenth step, so the programs stop at the last measurement. */
const whole = (steps: number) => (steps ? Math.floor(steps / 10) * 10 : 300);

/** The programs behind the large labs. They repeat the whole training from the same starting weights. */
export const labs: Record<string, Code> = {
  "lab-network-builder": (p) => js`
const layers = ${list(p.layers).map((l) => [Number(l.split(":")[0]), l.split(":")[1]])};
const train = dataset(${p.data}, 160, ${p.noise}, 11);
const test = dataset(${p.data}, 200, ${p.noise}, 12);

const net = makeNet([2, ...layers.map(l => l[0]), 1], ${list(p.layers)[0]?.split(":")[1] ?? "tanh"}, ${p.seed});
net.acts = layers.map(l => l[1]);
const memory = optInit(flatten(net).length);
const r = rng(${p.seed});

for (let step = 0; step < ${p.steps || 500}; step++) {
  const batch = range(${p.batch}).map(() => train[Math.floor(r() * train.length)]);
  const slope = flatten(net).map(() => 0);
  for (const q of batch) {
    const t = forward(net, [q.x, q.y]);
    const p = sigmoid(t.a[t.a.length - 1][0]);
    flatten(backward(net, t, [p - q.c])).forEach((g, i) => slope[i] += g / batch.length);
  }
  const w = flatten(net);
  optStep(${p.opt}, w, slope, memory, ${10 ** p.rate});
  unflatten(net, w);
}

const right = pts => mean(pts.map(q => +((predict(net, [q.x, q.y]) >= 0.5) === !!q.c)));
show("Loss", fmt(mean(train.map(q => crossEntropy(predict(net, [q.x, q.y]), q.c))), 3));
show("Right on training points", pct(right(train)));
show("Right on new points", pct(right(test)));
show("Weights and biases", flatten(net).length);
`,

  "lab-transformer": (p) => js`
const text = textOf(${p.text});
const model = makeGpt({
  vocab: text.vocab.length, dim: ${p.dim}, heads: ${p.heads}, layers: ${p.layers}, span: 16, seed: ${p.seed},
  skip: ${p.skip}, norm: ${p.norm}, places: ${p.places},
});
const memory = optimizer(model);
const r = rng(${p.seed});
for (let step = 0; step < ${whole(p.steps)}; step++) {
  gptStep(model, memory, text.train, { lr: ${10 ** p.rate}, batch: 8 }, r);
}
show("Surprise, text it learns from", fmt(gptLoss(model, text.train.slice(0, 600))) + " bits");
show("Surprise, new text", fmt(gptLoss(model, text.test.slice(0, 600))) + " bits");
show("Learned numbers", sizeOf(model).toLocaleString("en"));

// Follow one text through the model.
const { ids } = text.cut(${`. ${p.typed}`});
const names = ids.map(i => text.vocab[i]);
const { scores, looks } = runGpt(model, ids, 16);
const at = Math.min(${p.at}, ids.length - 1);
const look = looks[${Math.min(p.layer, p.layers) - 1}];
const shares = [...look.shown[${Math.min(p.head, p.heads) - 1}]].slice(at * 16, at * 16 + at + 1);
shares.forEach((v, j) => show(names[at] + " listens to " + names[j], pct(v)));
const odds = softmax(table(scores)[at]);
show("After this word, first guess", text.vocab[argmax(odds)] + ", " + pct(Math.max(...odds)));
`,

  "lab-language-model": (p) => js`
const text = textOf("story", ${p.merges});      // a story, cut into ${raw(p.merges ? "pieces" : "letters")}
const model = makeGpt({ vocab: text.vocab.length, dim: 24, heads: 4, layers: 1, span: ${p.span}, seed: ${p.seed} });
const memory = optimizer(model);
const r = rng(${p.seed});
for (let step = 0; step < ${whole(p.steps)}; step++) {
  gptStep(model, memory, text.train, { lr: ${10 ** p.rate}, batch: 8 }, r);
}
const loss = gptLoss(model, text.test.slice(0, 600));
show("Surprise per token, new text", fmt(loss) + " bits");
show("Surprise per letter, new text", fmt(loss / text.letters) + " bits");

// Read the prompt with a cache, then draw one token at a time.
const reader = new Reader(model);
const { ids } = text.cut(${p.typed});
let scores;
for (const i of ids.slice(-${p.span})) scores = reader.read(i);
const luck = rng(5);
const said = [];
while (reader.at < ${p.span}) {
  const { p } = keepOdds(scores, { temp: ${p.temp}, k: ${p.k}, top: ${p.top} });
  const next = pick(p, luck);
  said.push(text.vocab[next]);
  scores = reader.read(next);
}
show("It goes on, until its context is full", said.join("").replace(/_/g, " "));

// What the cache saves over a full context.
const cached = new Reader(model);
let again = 0;
for (let n = 1; n <= ${p.span}; n++) {
  cached.read(0);
  const fresh = new Reader(model);
  for (let i = 0; i < n; i++) fresh.read(0);
  again += fresh.work;
}
show("Multiplications with cache", cached.work.toLocaleString("en"));
show("Without", again.toLocaleString("en"));
`,

  "lab-mixture-of-experts": (p) => js`
const text = textOf("sentences");
const model = makeGpt({
  vocab: text.vocab.length, dim: 16, heads: 2, layers: 1, span: 16, seed: ${p.seed},
  experts: ${p.experts}, top: ${Math.min(p.top, p.experts)},
});
const memory = optimizer(model);
const r = rng(${p.seed});
for (let step = 0; step < ${whole(p.steps)}; step++) {
  gptStep(model, memory, text.train, { lr: ${10 ** p.rate}, batch: 8, balance: ${p.balance} }, r);
}
show("Surprise, new text", fmt(gptLoss(model, text.test.slice(0, 600))) + " bits");

const { share } = runGpt(model, text.test.slice(0, 480), 16).looks[0];
const work = loads(share);
work.forEach((v, e) => show("Expert " + (e + 1) + ", share of the work", pct(v)));
`,

  "lab-jepa": (p) => js`
const rules = {
  goal: ${p.goal},     // what the predictor has to hit
  dim: ${p.dim}, slow: ${p.slow}, guard: ${p.guard}, told: ${p.told}, flicker: ${p.flicker}, lr: ${10 ** p.rate},
};
const model = makeJepa(rules, ${p.seed});
for (let step = 0; step < ${p.steps || 500}; step++) jepaStep(model, rules);

// Test on pictures it has never seen. Half of them fit the reading of the place, the rest are the exam.
const r = rng(9);
const moves = range(300).map(() => move(r));
const Z = look(model.eye, moves.map(q => picture(q.x, q.y, rules.flicker, r)));
const places = moves.map(q => [q.x, q.y]);
const read = readPlace(Z.slice(0, 150), places.slice(0, 150));
show("Spread of the summaries", fmt(mean(transpose(Z).map(std))));
show("Place of the ball readable", pct(known(Z.slice(150), places.slice(150), read)));
`,

  "lab-agent": (p) => js`
const robot = {
  parts: ${list(p.parts)},
  planner: ${p.planner}, sight: ${p.sight}, slip: ${p.slip}, phone: ${p.phone},
};
const house = HOUSES.${raw(p.house)};
show("The building", "\n" + house.match(/.{11}/g).join("\n"));

const one = deliver(house, robot, rng(${p.luck * 17}));
show("This delivery", one.done ? "done in " + one.cost + " turns" : "not delivered");
one.turns.slice(0, 3).forEach((t, i) => show("Turn " + (i + 1), t.did.map(d => d.part + ": " + d.says).join(" ")));

const r = rng(3);
const tries = range(60).map(() => deliver(house, robot, r));
show("Delivered in 60 tries", pct(average(tries.map(t => +t.done))));
`,
};
