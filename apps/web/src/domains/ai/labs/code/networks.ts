import { fixed, js, raw, type Code } from "../../../../labs/kit/program.ts";

const LAND: Record<string, [string, string]> = {
  valley: ["0.02 * x * x + 1.1 * y * y", "[-2.6, 1.5]"],
  bend: ["0.12 * (x - 1.4) ** 2 + 0.9 * (y - 0.45 * x * x + 1.2) ** 2", "[-2.3, -1.6]"],
  saddle: ["0.25 * x * x - 0.08 * y * y + 0.008 * y ** 4 + 1", "[-2.6, 0.02]"],
};
const GATES: Record<string, string> = { and: "[0, 0, 0, 1]", or: "[0, 1, 1, 1]", xor: "[0, 1, 1, 0]" };
const KERNELS: Record<string, string> = {
  vertical: "[[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]", horizontal: "[[-1, -2, -1], [0, 0, 0], [1, 2, 1]]", outline: "[[-1, -1, -1], [-1, 8, -1], [-1, -1, -1]]",
  blur: "[[1, 1, 1], [1, 1, 1], [1, 1, 1]].map(row => row.map(v => v / 9))", same: "[[0, 0, 0], [0, 1, 0], [0, 0, 0]]",
};
const bits = (mask: number, n = 14) => `[${Array.from({ length: n }, (_, t) => (mask >> t) & 1).join(", ")}]`;
const accuracy = `const right = (net, pts) => mean(pts.map(q => +((predict(net, [q.x, q.y]) >= 0.5) === (q.c === 1))));`;

export const networks: Record<string, Code> = {
  perceptron: (p) => js`
const cases = [[0, 0], [1, 0], [0, 1], [1, 1]];
const want = ${raw(GATES[p.gate])};
let w = [${p.w1}, ${p.w2}], b = ${p.b};
const fires = x => +(w[0] * x[0] + w[1] * x[1] + b > 0);

show("Cases it gets right", cases.filter((x, i) => fires(x) === want[i]).length + " of 4");

// Learning: only a mistake changes anything.
let looked = 0;
while (looked < 200 && cases.some((x, i) => fires(x) !== want[i])) {
  const i = looked++ % 4;
  const miss = want[i] - fires(cases[i]);
  w = w.map((v, k) => v + 0.2 * miss * cases[i][k]);
  b += 0.2 * miss;
}
show("After learning", cases.filter((x, i) => fires(x) === want[i]).length + " of 4");
show("Weights and bias", [...w, b]);
`,
  "neural-networks": (p) => js`
// Two inputs, three hidden units, one output. Same weights as on the bench.
const W1 = [[${p.w0}, ${p.w1}], [${p.w2}, ${p.w3}], [${p.w4}, ${p.w5}]];
const W2 = [${p.w6}, ${p.w7}, ${p.w8}];
const b1 = [${p.w9}, ${p.w10}, ${p.w11}], b2 = ${p.w12};
const { f, d } = ACT[${p.act}];
const x = [${p.x}, ${p.y}];

// Forward: weigh, add, bend. Twice.
const z = W1.map((row, j) => dot(row, x) + b1[j]);
const h = z.map(f);
const chance = sigmoid(dot(W2, h) + b2);
show("Hidden units", h);
show("Answer: chance of orange", pct(chance));
show("Loss", fmt(crossEntropy(chance, ${p.target})));

// Backward: start with the miss and hand the blame down.
const miss = chance - ${p.target};
const blame = z.map((v, j) => miss * W2[j] * d(v));
show("Slopes for W2", h.map(v => miss * v));
show("Slopes for W1", blame.map(q => x.map(v => q * v)));
`,
  "activation-functions": (p) => js`
const { f, d } = ACT[${p.act}];
const z = ${p.z};
show("Output", fmt(f(z)));
show("Slope", fmt(d(z)));
show("Slope after ${p.depth} such layers, exactly", d(z) ** ${p.depth});

// Copy a curve with ${p.units} units: each one bends at a different place.
const target = x => Math.sin(2 * x) * 0.9 + 0.25 * x;
const places = range(${p.units}).map(k => ${p.units === 1 ? raw("0") : raw(`-2.8 + 5.6 * k / ${p.units - 1}`)});
const layer = x => [1, ...places.map((k, i) => f((i % 2 ? -1.6 : 1.6) * (x - k)))];
const xs = range(60).map(i => -3 + 6 * i / 59);
const X = xs.map(layer), Xt = transpose(X);
const A = matmul(Xt, X).map((r, i) => r.map((v, j) => v + (i === j ? 1e-4 : 0)));
const w = solve(A, matvec(Xt, xs.map(target)));
show("Typical error of the copy", fmt(Math.sqrt(mean(xs.map(x => (dot(w, layer(x)) - target(x)) ** 2))), 3));
`,
  backpropagation: (p) => js`
const x = ${p.x}, y = ${p.y};
let w = ${p.w}, b = ${p.b};

// Forward
const m = w * x;
const z = m + b;
const a = Math.tanh(z);
const loss = (a - y) ** 2;
show("Loss", fmt(loss, 3));

// Backward: every line uses the one above it.
const da = 2 * (a - y);
const dz = da * (1 - a * a);
const db = dz;
const dw = dz * x;
show("Slopes: a, z, b, w", [da, dz, db, dw]);

// Check one of them the slow way.
const L = w => (Math.tanh(w * x + b) - y) ** 2;
show("Slope for w, measured", (L(w + 1e-5) - L(w - 1e-5)) / 2e-5);

w -= ${p.lr} * dw;
b -= ${p.lr} * db;
show("Loss after one step", fmt((Math.tanh(w * x + b) - y) ** 2, 3));
`,
  optimizers: (p) => js`
const f = (x, y) => ${raw(LAND[p.land][0])};
const rates = { sgd: 0.35, momentum: 0.06, rmsprop: 0.06, adam: 0.12, adamw: 0.12 };
const names = { sgd: "SGD", momentum: "Momentum", rmsprop: "RMSprop", adam: "Adam", adamw: "AdamW" };
const r = rng(3);
const steps = ${p.steps || 250};
const run = Object.keys(rates).map(name => ({ name, w: ${raw(LAND[p.land][1])}, memory: optInit(2) }));

for (let t = 0; t < steps; t++) {
  const noise = [normal(r, 0, ${p.noise}), normal(r, 0, ${p.noise})];
  for (const o of run) {
    const [x, y] = o.w;
    const slope = [
      (f(x + 1e-4, y) - f(x - 1e-4, y)) / 2e-4 + noise[0],
      (f(x, y + 1e-4) - f(x, y - 1e-4)) / 2e-4 + noise[1],
    ];
    const before = [...o.w];
    optStep(o.name, o.w, slope, o.memory, rates[o.name] * ${p.speed}, ${p.decay});
    if (Math.hypot(...o.w) >= 50) o.w = before;      // it flew off the map
  }
}
for (const o of run) show(names[o.name], fmt(f(...o.w), 3));
`,
  "weight-initialization": (p) => js`
const n = 50, layers = 10;
const r = rng(2);
const { f } = ACT[${p.act}];

// Every weight is drawn with this spread.
const spread = ${p.gain} / Math.sqrt(n);
const W = range(layers).map(() => range(n).map(() => range(n).map(() => normal(r, 0, spread))));

let batch = range(20).map(() => range(n).map(() => normal(r)));
const sizes = W.map(w => {
  batch = batch.map(a => matvec(w, a).map(f));
  return std(batch.flat());
});
show("Spread of the signal after each layer", sizes);
`,
  "batch-normalization": (p) => js`
const r = rng(9);
const batch = range(60).map(() => [normal(r) * ${p.scale} + ${p.offset}, normal(r)]);

// Normalise: take away the mean of each feature, divide by its spread.
const mu = transpose(batch).map(mean);
const sd = transpose(batch).map(std);
const fixed = batch.map(x => x.map((v, j) => (v - mu[j]) / sd[j]));

// How uneven is the landscape of a linear layer on this input?
const ratio = X => {
  const H = matmul(transpose(X), X).map(row => row.map(v => v / X.length));
  const [steep, flat] = topEigen(H, 2).map(e => Math.max(1e-6, e.value));
  return steep / flat;
};
show("Steepest ÷ flattest, as it arrives", fmt(ratio(batch), 0));
show("After normalising", fmt(ratio(fixed), 1));
`,
  dropout: (p) => js`
const few = dataset("moons", ${p.n}, ${p.noise}, 5);
const fresh = dataset("moons", 400, ${p.noise}, 77);
${fixed(accuracy)}

// Two identical networks. Only the second loses random units at every step.
const r = rng(3);
const pair = [0, ${p.rate}].map(dropout => {
  const net = makeNet([2, 24, 24, 1], "relu", 2);
  return { net, dropout, memory: optInit(flatten(net).length) };
});
const data = few.map(q => ({ x: [q.x, q.y], y: q.c }));
for (let t = 0; t < ${p.steps || 300}; t += 3)
  for (const o of pair)
    for (let i = 0; i < 3; i++) trainEpoch(o.net, o.memory, data, { opt: "adam", lr: 0.01, dropout: o.dropout }, r);

show("Without: points it saw", pct(right(pair[0].net, few)));
show("Without: new points", pct(right(pair[0].net, fresh)));
show("With: points it saw", pct(right(pair[1].net, few)));
show("With: new points", pct(right(pair[1].net, fresh)));
`,
  "convolutional-networks": (p) => js`
const picture = PICTURES[${p.pic in { seven: 1, ring: 1, house: 1, fade: 1 } ? p.pic : "seven"}].make();       // 28 × 28 numbers from 0 to 1
const filter = ${raw(KERNELS[p.kernel])};
const stride = ${p.stride};

// Slide the filter: multiply nine pixels by nine numbers, add up.
const size = Math.floor((28 - 3) / stride) + 1;
const map = range(size).map(i => range(size).map(j =>
  sum(range(9).map(k => {
    const [a, b] = [Math.floor(k / 3), k % 3];
    return filter[a][b] * picture[i * stride + a][j * stride + b];
  }))));
const pooled = pool(map.map(row => row.map(v => Math.max(0, v))), ${p.size}, ${p.how});

show("Feature map", size + " × " + size);
show("After ReLU and pooling", pooled.length + " × " + pooled[0].length);
show("Pooled values", pooled.map(row => row.map(v => +fmt(v, 1))));
`,
  "recurrent-networks": (p) => js`
const sound = ${raw(bits(p.taps))};
const squash = z => ${raw(p.act === "tanh" ? "Math.tanh(z)" : "z")};

// The same two weights at every moment.
let memory = 0;
const states = sound.map(x => (memory = squash(${p.w} * memory + ${p.u} * x)));
show("Memory over time", states.map(v => +fmt(v)));
show("Memory at the end", fmt(memory, 3));

// How much the end depends on moment 1: one factor for every step between.
let influence = 1;
for (const h of states.slice(1)) influence *= ${p.w} * ${raw(p.act === "tanh" ? "(1 - h * h)" : "1")};
show("Influence of moment 1, exactly", influence);
`,
  "lstm-gru": (p) => js`
const values = [0.9, -0.4, 0.3, -0.8, 0.5, 0.2, -0.6, 0.7, -0.2, 0.4, -0.9, 0.1, 0.6, -0.3];
const matters = ${raw(bits(p.flags))};

let cell = 0, plain = 0;
values.forEach((v, t) => {
  const write = sigmoid(${p.write} * (matters[t] - 0.5));
  const keep = ${raw(p.kind === "gru" ? "1 - write" : `sigmoid(${p.keep} - ${+((p.keep + 5) * (p.write / 10)).toFixed(4)} * matters[t])`)};
  cell = keep * cell + write * v;                  // gated: may pass untouched
  plain = Math.tanh(0.8 * plain + 0.6 * v * matters[t]);
});
show("Should remember", fmt(values[matters.lastIndexOf(1)] ?? 0));
show(${p.kind === "gru" ? "GRU at the end" : "LSTM at the end"}, fmt(cell));
show("Plain RNN at the end", fmt(plain));
`,
  embeddings: (p) => js`
// Count which words occur together, then keep the 8 strongest directions.
const e = embed(corpus(${p.n}), 8);
const v = w => e.vec[e.words.indexOf(w)];

show("The numbers for ${raw(p.word)}", v(${p.word}));
show("Closest to ${raw(p.word)}", closest(e, v(${p.word}), [${p.word}]).slice(0, 5).map(x => x.word + " " + fmt(x.sim)).join(", "));

const sum = v(${p.a}).map((x, i) => x - v(${p.minus})[i] + v(${p.plus})[i]);
show("${raw(p.a)} − ${raw(p.minus)} + ${raw(p.plus)}", closest(e, sum, [${p.a}, ${p.minus}, ${p.plus}]).slice(0, 3).map(x => x.word + " " + fmt(x.sim)).join(", "));
`,
  attention: (p) => js`
const words = "the animal did not cross the street because it was too ${raw(p.end)}".split(" ");
// What each word offers: alive, a thing, can be tired, can be wide, action.
const offers = { animal: [2, 0, 2, 0.3, 0], street: [0, 2, 0, 2, 0], cross: [0, 0, 0, 0, 2], did: [0, 0, 0, 0, 0.8], not: [0, 0, 0, 0, 0.2] };
const keys = words.map(w => offers[w] ?? [0, 0, 0, 0, 0]);
// What “it” is looking for.
const query = [${p.q0}, ${p.q1}, ${p.q2}, ${p.q3}, ${p.q4}];

const scores = keys.map(k => dot(k, query) * ${p.sharp} / Math.sqrt(5));
const shares = ${raw(p.hard ? "scores.map((_, i) => +(i === argmax(scores)))" : "softmax(scores)")};
show("“it” mostly looks at", words[argmax(shares)]);
show("Shares", words.map((w, i) => w + " " + pct(shares[i])).join(", "));
// The answer is the average of what they offer, weighted by the shares.
show("What “it” now knows", range(5).map(f => sum(keys.map((k, i) => k[f] * shares[i]))));
`,
};
