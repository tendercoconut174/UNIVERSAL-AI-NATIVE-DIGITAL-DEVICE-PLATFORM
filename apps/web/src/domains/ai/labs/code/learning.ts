import { fixed, js, raw, type Code } from "../../../../labs/kit/program.ts";

const LOSS: Record<string, string> = { mse: "1", mae: "1 / Math.max(1e-5, Math.abs(e))", huber: "Math.min(1, delta / Math.max(1e-9, Math.abs(e)))" };
const wavy = `const truth = x => Math.sin(4.2 * x) + 0.5 * x;
const sample = (n, noise, seed) => {
  const r = rng(seed);
  const x = range(n).map(i => -0.95 + 1.9 * (i + r() * 0.8) / n);
  return { x, y: x.map(v => truth(v) + normal(r, 0, noise)) };
};`;

export const learning: Record<string, Code> = {
  "what-is-machine-learning": (p) => js`
// Mangoes: softness, colour, and whether they were ripe.
const r = rng(41);
const seen = dataset("blobs", ${p.n}, 0.12, 12)
  .map(q => ({ ...q, c: r() * 100 < ${p.wrong} ? 1 - q.c : q.c }));

let m = { w: [0.4, -1], b: 0 };
for (let t = 0; t < ${p.steps || 150}; t++)
  m = logisticStep(m, seen.map(q => [q.x, q.y]), seen.map(q => q.c), 1.2);

// Judge the rule on mangoes it never saw.
const fresh = dataset("blobs", 600, 0.12, 99);
const right = mean(fresh.map(q => +((dot(m.w, [q.x, q.y]) + m.b > 0) === (q.c === 1))));
show("The rule it found", m.w);
show("Learned rule, on the same 600", pct(right));
`,
  "supervised-unsupervised": (p) => js`
const r = rng(8);
const people = range(120).map(i => {
  const g = i % 2;
  const x = (g ? 0.5 : -0.5) + normal(r, 0, 0.17);
  const y = normal(r, 0, 0.42);
  return { x, y, c: ${raw(p.ask === "group" ? "g" : "+(y > 0)")} };
});
const X = people.map(q => [q.x, q.y]);
${raw(p.mode === "sup" ? `
// With answers: learn to give the answer.
let m = { w: [0, 0], b: 0 };
for (let i = 0; i < 400; i++) m = logisticStep(m, X, people.map(q => q.c), 2);
const guess = X.map(x => +(dot(m.w, x) + m.b > 0));
const same = mean(guess.map((g, i) => +(g === people[i].c)));
show("Agreement with the question you care about", pct(same));` : `
// Without answers: only look for crowds.
let centres = [[-0.6, 0.1], [0.6, -0.1], [0, 0.6], [0, -0.6]].slice(0, ${p.k});
for (let i = 0; i < 40; i++) centres = kmeansStep(X, centres);
const guess = X.map(x => nearest(centres, x));
show("Centres", centres);
${p.k === 2 ? `const same = mean(guess.map((g, i) => +(g === people[i].c)));
// Group numbers mean nothing, so either way round counts.
show("Agreement with the question you care about", pct(Math.max(same, 1 - same)));` : `show("People per group", centres.map((_, k) => guess.filter(g => g === k).length));`}`)}
`,
  "linear-regression": (p) => js`
// Houses: size, and price with some luck in it.
const r = rng(21);
const homes = range(${p.n}).map(i => {
  const x = -2.7 + i * 5.4 / ${p.n - 1} + normal(r, 0, 0.15);
  return { x, y: 5 + 1.1 * x + normal(r, 0, ${p.noise}) };
});

let w = ${p.w};
let b = ${p.b};
const cost = () => mean(homes.map(h => (w * h.x + b - h.y) ** 2));
show("Average squared error", fmt(cost()));

// One step down: how does the error change if w or b grows?
const gw = mean(homes.map(h => 2 * (w * h.x + b - h.y) * h.x));
const gb = mean(homes.map(h => 2 * (w * h.x + b - h.y)));
show("Slope for w and b", [gw, gb]);

w = w - ${p.lr} * gw;
b = b - ${p.lr} * gb;
show("Next line", fmt(w) + "x + " + fmt(b));
show("Its error", fmt(cost()));
`,
  "loss-functions": (p) => js`
const r = rng(6);
const points = range(13).map(i => {
  const x = 0.5 + i * 0.68;
  return { x, y: 1.4 + 0.55 * x + normal(r, 0, ${p.noise}) };
});
points.push({ x: ${p.ox}, y: ${p.oy} });       // the odd one out
const xs = points.map(q => q.x), ys = points.map(q => q.y);
const delta = ${p.delta};

// Fit again and again. How much say a point gets depends on its error e.
show("Squared: slope", fmt(robustLine(xs, ys, e => ${fixed(LOSS.mse)}).w));
show("Absolute: slope", fmt(robustLine(xs, ys, e => ${fixed(LOSS.mae)}).w));
show("Huber: slope", fmt(robustLine(xs, ys, e => ${fixed(LOSS.huber)}).w));
`,
  "gradient-descent": (p) => js`
// A valley, ${p.stretch} times as steep one way as the other.
const f = (x, y) => 0.25 * (x * x + ${p.stretch} * y * y);

let [x, y] = [${p.x}, ${p.y}];
let steps = 0;
while (steps < ${p.steps || 400} && Math.hypot(x, y) >= 0.01 && Math.hypot(x, y) < 1000) {
  const gx = 0.5 * x;
  const gy = 0.5 * ${p.stretch} * y;
  x = x - ${p.lr} * gx;
  y = y - ${p.lr} * gy;
  steps++;
}
show("Steps", steps);
show("Loss", Math.hypot(x, y) > 1000 ? "∞" : fmt(f(x, y), 3));
show("Largest safe learning rate here", fmt(4 / ${p.stretch}));
`,
  "logistic-regression": (p) => js`
const r = rng(17);
const exam = range(26).map(i => {
  const x = 0.4 + i * 0.36;                       // hours studied
  return { x, y: +(r() < sigmoid(${p.clear} * (x - 5))) };
});

const w = ${p.w}, b = ${p.b};
const chance = x => sigmoid(w * (x - 5) + b);
// Surprise is small when a high chance was given to what happened.
const loss = mean(exam.map(e => -Math.log(e.y ? chance(e.x) : 1 - chance(e.x))));
const right = mean(exam.map(e => +((chance(e.x) >= ${p.cut}) === (e.y === 1))));
show("Average surprise (cross-entropy)", fmt(loss, 3));
show("Correct", pct(right));

const next = logisticStep({ w: [w], b }, exam.map(e => [e.x - 5]), exam.map(e => e.y), 0.6);
show("After one learning step", [next.w[0], next.b]);
`,
  "train-test": (p) => js`
const r = rng(33);
// A model with this skill, asked n questions.
const score = (skill, n) => mean(range(n).map(() => +(r() < skill)));

const models = range(${p.tried}).map(() => {
  const skill = ${raw(p.skill === "same" ? "0.6" : "0.5 + 0.25 * r()")};
  return { skill, validation: score(skill, ${p.size}), test: score(skill, ${p.size}) };
});
const winner = models.reduce((a, b) => (b.validation > a.validation ? b : a));

show("Winner on validation", pct(winner.validation));
show("Same model on the test set", pct(winner.test));
show("Its true skill", pct(winner.skill));
`,
  overfitting: (p) => js`
${fixed(wavy)}
const train = sample(${p.n}, ${p.noise}, 5);
const test = sample(60, ${p.noise}, 77);

const w = polyfit(train.x, train.y, ${p.degree});
const error = d => Math.sqrt(mean(d.x.map((x, i) => (polyval(w, x) - d.y[i]) ** 2)));

show("Error on points it saw", fmt(error(train)));
show("Error on new points", fmt(error(test)));
show("Weights", w);
`,
  "bias-variance": (p) => js`
${fixed(wavy)}
const xs = range(61).map(i => -0.95 + i * 1.9 / 60);

// Forty people collect their own data and fit the same kind of curve.
const curves = range(40).map(s => {
  const d = sample(${p.n}, ${p.noise}, 100 + s);
  const w = polyfit(d.x, d.y, ${p.degree});
  return xs.map(x => polyval(w, x));
});
const at = transpose(curves);

const bias = mean(at.map((v, i) => (mean(v) - truth(xs[i])) ** 2));
const variance = mean(at.map(v => std(v) ** 2));
show("Bias²", fmt(bias, 3));
show("Variance", fmt(variance, 3));
show("Total", fmt(bias + variance + ${p.noise} ** 2, 3));
`,
  regularization: (p) => js`
${fixed(wavy)}
const train = sample(${p.n}, ${p.noise}, 5);
const test = sample(60, ${p.noise}, 77);
const lambda = 10 ** ${p.kind === "ridge" ? p.log : Math.max(-5, p.log)};
${raw(p.kind === "ridge" ? `
// Ridge: least squares plus lambda times the sum of squared weights.
const w = polyfit(train.x, train.y, 12, lambda * train.x.length);` : `
// Lasso: least squares plus lambda times the sum of sizes.
const X = train.x.map(x => range(12).map(k => x ** (k + 1)));
const middle = transpose(X).map(mean);
const y0 = mean(train.y);
const v = lasso(X.map(r => r.map((q, j) => q - middle[j])), train.y.map(y => y - y0), lambda);
const w = [y0 - dot(v, middle), ...v];`)}

const error = d => Math.sqrt(mean(d.x.map((x, i) => (polyval(w, x) - d.y[i]) ** 2)));
show("Error on points it saw", fmt(error(train)));
show("Error on new points", fmt(error(test)));
show("Largest weight", fmt(Math.max(...w.slice(1).map(Math.abs)), 1));
show("Weights at exactly zero", w.slice(1).filter(x => Math.abs(x) < 1e-6).length + " of 12");
`,
  "k-means": (p) => js`
const r = rng(14);
const homes = [[-0.6, 0.5], [0.55, 0.6], [0.1, -0.05], [-0.55, -0.6], [0.7, -0.55]];
const points = shuffle(range(150).map(i => homes[i % 5].map(v => v + normal(r, 0, ${p.spread}))), r);

let centres = shuffle(points, rng(${p.seed} * 31 + 1)).slice(0, ${p.k});
for (let t = 0; t < ${p.steps || 50}; t++) {
  // Every point joins its nearest centre, then every centre moves to the middle.
  const group = points.map(q => nearest(centres, q));
  centres = centres.map((c, k) => {
    const mine = points.filter((_, i) => group[i] === k);
    return mine.length ? transpose(mine).map(mean) : c;
  });
}
const far = mean(points.map(q => {
  const c = centres[nearest(centres, q)];
  return (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2;
}));
show("Centres", centres);
show("Average squared distance to centre", fmt(far, 4));
`,
  "nearest-neighbours": (p) => js`
const seen = dataset(${p.shape}, 80, ${p.noise}, 3);
const fresh = dataset(${p.shape}, 300, ${p.noise}, 71);
const k = ${p.k};

// Sort everyone by distance, let the first k vote.
const chance = (x, y) => mean([...seen]
  .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
  .slice(0, k).map(q => q.c));

const right = pts => mean(pts.map(q => +((chance(q.x, q.y) >= 0.5) === (q.c === 1))));
show("The neighbours vote", Math.round(chance(${p.qx}, ${p.qy}) * k) + " of " + k + " orange");
show("Correct on seen points", pct(right(seen)));
show("Correct on new points", pct(right(fresh)));
`,
  "decision-trees": (p) => js`
const seen = dataset(${p.shape}, 100, ${p.noise}, 3);
const fresh = dataset(${p.shape}, 400, ${p.noise}, 71);

const tree = growTree(seen, ${p.depth}, ${p.leaf});

// Print it as questions.
const print = (t, space = "") => "axis" in t
  ? space + (t.axis === "x" ? "right of " : "above ") + fmt(t.at) + "?\n" + print(t.hi, space + "  yes: ") + print(t.lo, space + "  no:  ")
  : space + pct(t.p) + " orange (" + t.n + " points)\n";
show("The tree", "\n" + print(tree));

const right = pts => mean(pts.map(q => +((askTree(tree, q.x, q.y) >= 0.5) === (q.c === 1))));
show("Correct on seen points", pct(right(seen)));
show("Correct on new points", pct(right(fresh)));
`,
  "random-forests": (p) => js`
const seen = dataset(${p.shape}, 120, ${p.noise}, 3);
const fresh = dataset(${p.shape}, 400, ${p.noise}, 71);

// Every tree gets its own random draw of the points.
const forest = growForest(seen, 60, ${p.depth}, 9);

const right = f => mean(fresh.map(q => +((f(q) >= 0.5) === (q.c === 1))));
const alone = forest.map(t => right(q => askTree(t, q.x, q.y)));
show("A typical single tree", pct(mean(alone)));

const some = forest.slice(0, ${p.trees});
show("The whole forest", pct(right(q => mean(some.map(t => askTree(t, q.x, q.y))))));
`,
  "support-vector-machines": (p) => js`
const points = [
  ...dataset(${p.shape}, ${p.shape === "blobs" ? 40 : 70}, ${p.noise}, 4),
  { x: ${p.x}, y: ${p.y}, c: 0 },
];
const change = v => ${raw(p.squared ? "2 * v * v - 1" : "v")};
const seen = points.map(q => ({ x: change(q.x), y: change(q.y), c: q.c }));

const { w, b } = linearSvm(seen, 10 ** ${p.log}, 2500);
const side = q => (q.c ? 1 : -1) * (w[0] * q.x + w[1] * q.y + b);

show("Width of the street", fmt(2 / norm(w)));
show("Points that hold it up", seen.filter(q => side(q) < 1.04).length);
show("Correct", pct(mean(seen.map(q => +(side(q) > 0)))));
`,
  "reinforcement-learning": (p) => js`
const map = ["......G", ".##.##.", "....P..", ".#.##..", "S......"];
const moves = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const Q = range(35).map(() => [0, 0, 0, 0]);
const r = rng(4);
const rewards = [];

for (let attempt = 0; attempt < 300; attempt++) {
  let at = 28, total = 0;
  for (let t = 0; t < 150; t++) {
    // Mostly the best known move, sometimes a random one.
    const best = Math.max(...Q[at]);
    const a = r() < ${p.eps} ? Math.floor(r() * 4) : pick(Q[at].map(q => +(q === best)), r);
    const [i, j] = [Math.floor(at / 7) + moves[a][0], at % 7 + moves[a][1]];
    const cell = map[i]?.[j] ?? "#";
    const to = cell === "#" ? at : i * 7 + j;
    const reward = cell === "G" ? 1 : cell === "P" ? -1 : -0.02;
    const over = cell === "G" || cell === "P";
    // Move the estimate towards: reward now, plus the best that can follow.
    const target = reward + (over ? 0 : ${p.gamma} * Math.max(...Q[to]));
    Q[at][a] += ${p.lr} * (target - Q[at][a]);
    at = to; total += reward;
    if (over) break;
  }
  rewards.push(total);
}
show("Average reward, first 20 attempts", fmt(mean(rewards.slice(0, 20))));
show("Average reward, last 20 attempts", fmt(mean(rewards.slice(-20))));
show("Value of each square", range(5).map(i => range(7).map(j => +fmt(Math.max(...Q[i * 7 + j])))));
`,
};
