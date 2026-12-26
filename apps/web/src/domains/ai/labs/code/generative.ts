import { fixed, js, raw, type Code } from "../../../../labs/kit/program.ts";

const balls = `// Pictures of a ball somewhere on 8 × 8 pixels.
const ball = (x, y) => range(64).map(i => Math.exp(-((i % 8 - x) ** 2 + (Math.floor(i / 8) - y) ** 2) / 1.6));
const balls = (n, seed) => { const r = rng(seed); return range(n).map(() => ball(1 + 5 * r(), 1 + 5 * r())); };
const seen = balls(160, 1), fresh = balls(80, 2);
const miss = (a, b) => mean(a.map((v, i) => (v - b[i]) ** 2));`;

export const generative: Record<string, Code> = {
  "information-theory": (p) => js`
const share = v => v.map(x => x / sum(v));
const real = share([${p.p0}, ${p.p1}, ${p.p2}, ${p.p3}]);          // sun, cloud, rain, snow
const belief = share([${p.q0}, ${p.q1}, ${p.q2}, ${p.q3}]);
const say = v => Number.isFinite(v) ? fmt(v) + " bits" : "endless";

// Average surprise if you know the truth, and if you hold this belief.
const H = sum(real.map(v => (v ? -v * Math.log2(v) : 0)));
const cross = sum(real.map((v, i) => (v ? -v * Math.log2(belief[i]) : 0)));
show("Entropy, cannot be avoided", say(H));
show("Cross-entropy, with this belief", say(cross));
show("Extra cost of the wrong belief (KL)", say(cross - H));

// Live through 1,000 days and count the surprise.
const r = rng(3);
const days = range(1000).map(() => -Math.log2(belief[pick(real, r)]));
show("Measured over 1,000 days", say(mean(days)));
`,
  "numerical-computation": (p) => (p.mode === "slope" ? js`
// Every intermediate result is rounded to ${p.bits} bits, as the chip would do.
const s = v => store(v, ${p.bits});
const h = s(10 ** ${p.log});

show("1 + h is stored as", s(1 + h) === 1 ? "exactly 1" : String(s(1 + h)));
const slope = s(s(s(Math.sin(s(1 + h))) - s(Math.sin(1))) / h);
show("Measured slope", s(1 + h) === 1 ? "0.000000" : slope.toFixed(6));
show("True slope", Math.cos(1).toFixed(6));
show("Best step on paper", Math.sqrt(${raw({ 16: "2 ** -11", 32: "2 ** -24", 64: "2 ** -53" }[p.bits as 16]!)}));
` : js`
const s = v => store(v, ${p.bits});
const scores = [5, 4.5, 3].map(v => s(v * ${p.scale}));
const top = ${raw(p.shift ? "Math.max(...scores)" : "0")};

const e = scores.map(v => s(Math.exp(s(v - top))));
const total = e.reduce((a, b) => s(a + b), 0);
show("e to each score", e);
show("Largest share", Number.isNaN(e[0] / total) ? "NaN" : pct(s(e[0] / total)));
`),
  "dimensionality-reduction": (p) => js`
const r = rng(9);
const points = range(90).map(() => {
  const a = normal(r, 0, 0.5), b = normal(r, 0, 0.5 * ${p.thin});
  return [a * 0.82 - b * 0.57, a * 0.57 + b * 0.82];
});
const middle = transpose(points).map(mean);
const X = points.map(q => q.map((v, i) => v - middle[i]));
const total = mean(X.map(q => dot(q, q)));

// Your line: how far along it does each point lie?
const angle = ${p.angle} * Math.PI / 180;
const line = [Math.cos(angle), Math.sin(angle)];
show("Spread kept by your line", pct(mean(X.map(q => dot(q, line) ** 2)) / total));

// The best line: strongest direction of the covariance table.
const C = matmul(transpose(X), X).map(row => row.map(v => v / X.length));
const [first] = topEigen(C, 1);
show("Best direction", first.vector);
show("Best possible line", pct(first.value / total));
`,
  "residual-connections": (p) => js`
const data = dataset("moons", 60, 0.08, 3).map(q => ({ x: [q.x, q.y], y: q.c }));

const train = shortcuts => {
  const net = makeDeep(${p.depth}, 8, shortcuts, 2);
  const memory = optInit(flatten(net.net).length);
  const start = deepStep(net, memory, data, 0).strength[1];
  for (let t = 0; t < ${p.steps || 300}; t++) deepStep(net, memory, data, ${p.lr});
  const chance = x => sigmoid(deepForward(net, x).a.at(-1)[0]);
  return { start, loss: mean(data.map(q => crossEntropy(chance(q.x), q.y))) };
};
const plain = train(false), short = train(true);
show("Plain: loss", fmt(plain.loss, 3));
show("With shortcuts: loss", fmt(short.loss, 3));
show("First gradient in layer 1, plain", plain.start);
show("First gradient in layer 1, with shortcuts", short.start);
`,
  autoencoders: (p) => js`
${fixed(balls)}

// 64 → 20 → ${p.k} → 20 → 64
const net = makeCoder(64, 20, ${p.k}, false, 3);
const r = rng(4);
for (let t = 0; t < ${p.steps || 80}; t++) coderEpoch(net, seen, { lr: 0.01, noise: ${p.noise} }, r);

const luck = rng(20);
const spoiled = fresh.map(x => x.map(v => v + normal(luck, 0, ${p.noise})));
const codes = spoiled.map(x => encode(net, x));
show("First code", codes[0]);
show("Error on new pictures", mean(fresh.map((x, i) => miss(decode(net, codes[i]), x))).toFixed(4));
`,
  "variational-autoencoders": (p) => js`
${fixed(balls)}

const net = makeCoder(64, 20, 2, true, 3);
const r = rng(4);
let last;
for (let t = 0; t < ${p.steps || 80}; t++) last = coderEpoch(net, seen, { lr: 0.01, beta: ${p.beta} }, r);
show("Error on new pictures", mean(fresh.map(x => miss(decode(net, encode(net, x)), x))).toFixed(4));
show("Pull towards the bell curve", fmt(last.pull));

// Invent pictures: random codes, decoded. Is there a ball in them?
const luck = rng(9);
const places = range(121).map(i => ball(1 + (i % 11) / 2, 1 + Math.floor(i / 11) / 2));
const good = range(60).map(() => {
  const made = decode(net, [normal(luck), normal(luck)]);
  return +(Math.min(...places.map(b => miss(made, b))) < 0.01);
});
show("Invented pictures that show a ball", pct(mean(good)));
`,
  gans: (p) => js`
const crowds = ${p.k};
const home = i => [0.75 * Math.cos(i / crowds * 2 * Math.PI), 0.75 * Math.sin(i / crowds * 2 * Math.PI)];
const r1 = rng(1);
const real = range(200).map(i => home(i % crowds).map(v => v + normal(r1, 0, 0.06)));

const generator = makeNet([4, 16, 16, 2], "tanh", 1);
const critic = makeNet([2, 16, 16, 1], "tanh", 2);
const [mg, mc] = [generator, critic].map(n => optInit(flatten(n).length));
const r = rng(3);
for (let t = 0; t < ${p.steps || 1000}; t++)
  ganStep(generator, critic, mg, mc, real, { lrG: ${p.lrG}, lrD: ${p.lrD}, critic: ${p.critic}, batch: 24 }, r);

const luck = rng(8);
const fake = range(200).map(() => forward(generator, range(4).map(() => normal(luck))).a[3]);
const score = x => sigmoid(forward(critic, x).a[3][0]);
const right = (mean(real.map(x => +(score(x) > 0.5))) + mean(fake.map(x => +(score(x) <= 0.5)))) / 2;
const landed = range(crowds).map(i => fake.filter(f => Math.hypot(f[0] - home(i)[0], f[1] - home(i)[1]) < 0.2).length);
show("Points on each crowd", landed);
show("Crowds the generator covers", landed.filter(n => n >= 8).length + " of " + crowds);
show("Critic is right", pct(right));
`,
  "state-space-models": (p) => js`
const n = ${p.n}, important = ${Math.min(p.at, p.n - 1)};
const r = rng(6);
const words = range(n).map(t => (t === important ? 1 : normal(r, 0, ${p.chatter})));

// Four memories that forget at different speeds.
const speeds = [0.03, 0.1, 0.3, 1];
let state = speeds.map(() => 0);
words.forEach((u, t) => {
  const clock = ${raw(p.pick ? "t === important ? 8 : 0.0005" : String(p.step))};       // how much time passes
  state = state.map((h, i) => {
    const keep = Math.exp(-speeds[i] * clock);
    return keep * h + (1 - keep) * u;
  });
});
show("The four memories", state);
show("Holds at the end", fmt(mean(state)));
`,
  "preference-optimization": (p) => js`
// Eight answers: [correct, friendly, sounds certain], and the model's first scores.
const traits = [[1, 0, 0], [1, 1, 0], [1, 0, 0], [1, 0, 1], [0, 1, 1], [0, 0, 1], [0, 1, 0], [0, 0, 0]];
const start = [0.6, -0.4, 0.5, 0, 0, 0.5, 0.5, 1];
const taste = ${raw(p.voter === "careful" ? "[2.5, 0.4, -0.3]" : "[0.2, 2.2, 1.6]")};

const luck = rng(8);
const votes = range(80).map(i => {
  const r = rng(300 + i);
  const a = Math.floor(r() * 8), b = (a + 1 + Math.floor(r() * 7)) % 8;
  const like = sigmoid(dot(taste, traits[a].map((v, k) => v - traits[b][k])));
  return luck() < like ? [a, b] : [b, a];         // winner, loser
}).slice(0, ${p.votes});

let score = [...start];
for (let t = 0; t < ${p.steps || 300}; t++) {
  const next = [...score];
  for (const [w, l] of votes) {
    // How much more the winner is favoured now than at the start.
    const ahead = score[w] - score[l] - (start[w] - start[l]);
    const push = 1 - sigmoid(${p.beta} * ahead);
    next[w] += push / votes.length;
    next[l] -= push / votes.length;
  }
  score = next;
}
const [before, after] = [softmax(start), softmax(score)];
show("Correct answers", pct(sum(after.map((v, i) => v * traits[i][0]))));
show("Correct before training", pct(sum(before.map((v, i) => v * traits[i][0]))));
show("Drift from the starting model", fmt(sum(after.map((v, i) => v * Math.log2(v / before[i])))) + " bits");
`,
};
