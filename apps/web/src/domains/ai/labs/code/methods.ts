import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const ROWS: Record<string, string> = { size: "[1, f.size]", both: "[1, f.size, f.age]", copy: "[1, f.size, f.age, f.rooms]" };
const SCALES: Record<string, [string, string]> = {
  none: ["0", "1"],
  standard: ["mean(c)", "std(c)"],
  minmax: ["Math.min(...c)", "Math.max(...c) - Math.min(...c)"],
  robust: ["at(c, 0.5)", "at(c, 0.75) - at(c, 0.25)"],
};
const KERNELS: Record<string, string> = { linear: "dot(a, b)", square: "(dot(a, b) + 1) ** 2", rbf: "Math.exp(-gamma * sum(a.map((v, i) => (v - b[i]) ** 2)))" };
const FILLS: Record<string, string> = { drop: "null", mean: "middle", model: "b + w * p.age" };
const MOVES: Record<string, string> = { short: '["1111112", "0#####2", "111111G", "00PPP00"]', long: '["1111112", "0#####2", "033331G", "03PPP10"]' };
const VALUES: Record<string, string> = { short: "worth(+way[Math.floor(s / 7)][s % 7])", long: "worth(+way[Math.floor(s / 7)][s % 7])", random: "mean([0, 1, 2, 3].map(worth))", best: "Math.max(...[0, 1, 2, 3].map(worth))" };

export const methods: Record<string, Code> = {
  "multiple-regression": (p) => js`
// One row per flat: a 1 for the starting price, then the features.
const row = f => ${raw(ROWS[p.use])};
const known = flats(${p.n}, ${p.tie}, 1), fresh = flats(500, ${p.tie}, 999);
const X = known.map(row), y = known.map(f => f.price);

// Least squares: solve (XᵀX) w = Xᵀy.
const T = transpose(X);
const w = solve(T.map(a => T.map(b => dot(a, b))), T.map(a => dot(a, y)));

// R²: the share of the differences in price that the model explains.
const score = all => {
  const real = all.map(f => f.price), middle = mean(real);
  const left = sum(all.map(f => (f.price - dot(w, row(f))) ** 2));
  return 1 - left / sum(real.map(v => (v - middle) ** 2));
};
show("Weight of the size", fmt(w[1], 1));
show("R² on known flats", fmt(score(known)));
show("R² on new flats", fmt(score(fresh)));
`,
  "stochastic-gradient-descent": (p) => js`
const { X, y } = batchData();        // 512 examples
const r = rng(5);
let w = [-2, 2], order = [], steps = 0;

for (let read = 0; read + ${p.batch} <= ${p.read}; read += ${p.batch}) {
  if (order.length < ${p.batch}) order = shuffle(range(512), r);    // a new pass
  const batch = order.splice(0, ${p.batch});
  const miss = batch.map(i => dot(w, X[i]) - y[i]);
  // The slope, averaged over this batch only.
  const slope = w.map((_, j) => 2 * mean(batch.map((i, k) => miss[k] * X[i][j])));
  w = w.map((v, j) => v - ${p.lr} * slope[j]);
  steps++;
  if (Math.hypot(...w) >= 1e4) break;    // exploded
}
show("Steps", steps);
show("Loss", Math.hypot(...w) < 50 ? fmt(batchLoss(w), 3) : "exploded");
`,
  "softmax-regression": (p) => js`
const kinds = ${p.kinds};
const { X, y } = fruit(kinds, ${p.spread}, 150, 3);
const names = ["apple", "lemon", "plum", "kiwi", "mango"];

// Two weights and one bias for every class.
let W = range(kinds).map(() => [0, 0]), b = range(kinds).map(() => 0);
const chance = x => softmax(W.map((w, k) => dot(w, x) + b[k]));

for (let step = 0; step < ${p.rounds}; step++) {
  // Chance given, minus 1 if it was the right class.
  const off = X.map((x, i) => chance(x).map((q, k) => q - (k === y[i] ? 1 : 0)));
  W = W.map((w, k) => w.map((v, j) => v - 2 * mean(off.map((o, i) => o[k] * X[i][j]))));
  b = b.map((v, k) => v - 2 * mean(off.map(o => o[k])));
}
const now = chance([${p.x}, ${p.y}]);
show("The new fruit is most likely", names[argmax(now)]);
show("Chances add up to", pct(sum(now)));

const fresh = fruit(kinds, ${p.spread}, 600, 8);
const right = mean(fresh.X.map((x, i) => argmax(chance(x)) === fresh.y[i] ? 1 : 0));
show("Right on 600 new fruits", fmt(100 * right, 1) + "%");
`,
  "cross-validation": (p) => js`
const points = plain(${p.n}, 1);       // ${raw(String(p.n))} labelled points
const order = shuffle(range(points.length), rng(${p.seed}));

const scores = [];
for (let round = 0; round < ${p.folds}; round++) {
  const held = order.filter((_, i) => i % ${p.folds} === round);
  const rest = order.filter((_, i) => i % ${p.folds} !== round);
  // Learn from the rest, check on the part held back.
  scores.push(voteScore(rest.map(i => points[i]), held.map(i => points[i])));
}
show("Each round", scores.map(pct).join(", "));
show("Mean of all rounds", fmt(100 * mean(scores), 1) + "%");
show("True skill", fmt(100 * voteScore(points, plain(1000, 500)), 1) + "%");
`,
  "data-leakage": (p) => js`
// Twelve made-up studies in which the measurements say nothing about the illness.
const runs = range(12).map(s => leakTrial(${p.leak}, ${p.n}, ${p.columns}, s + 1));
const test = mean(runs.map(r => r.test));
const use = mean(runs.map(r => r.use));

show("Score in your test", pct(test));
show("Score in real use", pct(use));
show("Fooled by, in points", fmt(100 * Math.max(0, test - use), 0));
`,
  "hyperparameter-tuning": (p) => js`
const side = ${p.side}, r = rng(${p.seed} * 13);

// Places between 0 and 1 for each of the two settings.
const places = range(side * side).map(i => ${raw(p.how === "grid" ? "[(i % side + 0.5) / side, (Math.floor(i / side) + 0.5) / side]" : "[r(), r()]")});

let best = { score: -1 };
for (const [u, v] of places) {
  const score = checked(u, v);         // train, then ask the validation set
  if (score > best.score) best = { score, u, v };
}
show("Models trained", places.length);
show("Best on the validation set", fmt(100 * best.score, 1) + "%");
// Only the winner may see the test set, and only once.
show("Same model on the test set", fmt(100 * checked(best.u, best.v, true), 1) + "%");
`,
  "feature-scaling": (p) => js`
const known = borrowers(200, 1, ${p.rich}), fresh = borrowers(400, 2);
const at = (v, q) => [...v].sort((a, b) => a - b)[Math.round(q * (v.length - 1))];

// What to subtract and divide by, from the training rows only.
const columns = transpose(known.X);
const from = columns.map(c => ${raw(SCALES[p.how][0])});
const by = columns.map(c => ${raw(SCALES[p.how][1])});
const scale = x => x.map((v, j) => (v - from[j]) / by[j]);

const X = known.X.map(scale);
const vote = x => {
  const near = range(200).sort((a, b) => Math.hypot(X[a][0] - x[0], X[a][1] - x[1]) - Math.hypot(X[b][0] - x[0], X[b][1] - x[1]));
  return mean(near.slice(0, 5).map(i => known.y[i])) > 0.5 ? 1 : 0;
};
const right = mean(fresh.X.map((x, i) => vote(scale(x)) === fresh.y[i] ? 1 : 0));
show("Right on 400 new people", fmt(100 * right, 1) + "%");
`,
  "encoding-categories": (p) => js`
const towns = ${p.towns};
const known = townOrders(towns, 400, 1), fresh = townOrders(towns, 2000, 2);
const all = mean(known.amount);
${raw(p.how === "number" ? `
// The number of the town is used like an amount: one line for all.
const T = [known.town.map(() => 1), known.town.map(t => t / towns)];
const [b, w] = solve(T.map(a => T.map(c => dot(a, c))), T.map(a => dot(a, known.amount)));
const guess = t => b + w * t / towns;` : `
const guess = t => {
  const mine = known.amount.filter((_, i) => known.town[i] === t);
  if (!mine.length) return all;        // never seen
  ${p.how === "onehot" ? "return mean(mine);                   // a weight of its own" : `return (sum(mine) + ${p.extra} * all) / (mine.length + ${p.extra});`}
};`)}

const miss = d => Math.sqrt(mean(d.town.map((t, i) => (guess(t) - d.amount[i]) ** 2)));
show("Typical miss on known orders", fmt(miss(known), 1));
show("Typical miss on new orders", fmt(miss(fresh), 1));
`,
  "missing-values": (p) => js`
const people = survey(${p.why}, ${p.share});       // 300 people, some without an income
const known = people.filter(p => !p.gone);
const middle = mean(known.map(p => p.pay));

// A line through the known incomes, by age.
const age = mean(known.map(p => p.age));
const w = sum(known.map(p => (p.age - age) * (p.pay - middle))) / sum(known.map(p => (p.age - age) ** 2));
const b = middle - w * age;

const full = people.map(p => p.gone ? ${raw(FILLS[p.how])} : p.pay).filter(v => v !== null);
const truth = mean(people.map(p => p.pay));
show("True mean income", fmt(truth, 1));
show("Mean after repair", fmt(mean(full), 1));
show("Off by", fmt(mean(full) - truth, 1));
`,
  "kernel-trick": (p) => js`
const gamma = 10 ** ${p.gamma};
const alike = (a, b) => ${raw(KERNELS[p.kind])};

const points = dataset(${p.shape}, 100, ${p.noise}, 3);
const at = points.map(p => [p.x, p.y]), y = points.map(p => p.c ? 1 : -1);
const K = at.map(a => at.map(b => alike(a, b) + 1));

// Raise or lower the pull of each point until the margins fit. No pull above C = 10.
const pull = at.map(() => 0), score = at.map(() => 0);
for (let sweep = 0; sweep < 60; sweep++) for (let i = 0; i < 100; i++) {
  const next = clamp(pull[i] + (1 - y[i] * score[i]) / K[i][i], 0, 10);
  const change = (next - pull[i]) * y[i];
  pull[i] = next;
  for (let j = 0; j < 100; j++) score[j] += change * K[i][j];
}
const hold = range(100).filter(i => pull[i] > 1e-6);
const side = q => sum(hold.map(i => pull[i] * y[i] * (alike(at[i], [q.x, q.y]) + 1)));
const right = all => pct(mean(all.map(q => (side(q) > 0 ? 1 : 0) === q.c ? 1 : 0)));

show("Support vectors", hold.length + " of 100");
show("Right on known points", right(points));
show("Right on new points", right(dataset(${p.shape}, 400, ${p.noise}, 71)));
`,
  "t-sne-umap": (p) => js`
const { X } = manySided(${p.kind});                // 90 items, 10 measurements each
const near = neighbourChances(X, ${p.perplexity});    // who counts as whose neighbour

let map = firstMap(90);                      // a random heap
for (let step = 0; step < ${p.steps}; step++) map = mapStep(map, near);

const { axes, mid } = pca(X, 2);
const flat = X.map(x => axes.map(a => sum(a.map((v, j) => v * (x[j] - mid[j])))));
show("Neighbours kept by t-SNE", pct(keptNeighbours(X, map.Y)));
show("Neighbours kept by PCA", pct(keptNeighbours(X, flat)));
`,
  "recommender-systems": (p) => js`
const { full, seen } = ratings(${p.share});
const you = ${p.who} - 1;

// Compare every rating with what the person usually gives.
const usual = full.map((row, i) => mean(row.filter((_, j) => seen[i][j])));
const taste = (a, b) => {
  const both = range(8).filter(j => seen[a][j] && seen[b][j]);
  if (both.length < 2) return 0;
  const x = both.map(j => full[a][j] - usual[a]), y = both.map(j => full[b][j] - usual[b]);
  return dot(x, y) / (Math.sqrt(dot(x, x) * dot(y, y)) || 1);
};
const guess = (i, j) => {
  const friends = range(14).filter(q => q !== i && seen[q][j])
    .map(q => ({ q, s: taste(i, q) })).filter(f => f.s > 0)
    .sort((a, b) => b.s - a.s).slice(0, ${p.k});
  const extra = friends.length ? sum(friends.map(f => f.s * (full[f.q][j] - usual[f.q]))) / sum(friends.map(f => f.s)) : 0;
  return clamp(usual[i] + extra, 1, 5);
};
const open = range(8).filter(j => !seen[you][j]).sort((a, b) => guess(you, b) - guess(you, a));
show("Suggested next", open.length ? FILMS[open[0]] : "nothing left");

const hidden = range(14).flatMap(i => range(8).filter(j => !seen[i][j]).map(j => (guess(i, j) - full[i][j]) ** 2));
show("Miss on hidden ratings", fmt(Math.sqrt(mean(hidden))));
`,
  "time-series": (p) => js`
const y = sales({ rise: ${p.rise}, week: ${p.week}, noise: ${p.noise} });    // 84 days
const rhythm = ${p.rhythm}, half = Math.floor(rhythm / 2);

// The trend: an average over exactly one rhythm. With an even length, the two ends count half.
const days = range(84).filter(d => d >= half && d < 84 - half);
const trend = d => sum(range(2 * half + 1).map(i =>
  y[d - half + i] * (rhythm % 2 === 0 && (i === 0 || i === 2 * half) ? 0.5 : 1))) / rhythm;
const wave = days.map(d => y[d] - trend(d));

// The season: the average of all first days, all second days, and so on.
const usual = range(rhythm).map(k => mean(wave.filter((_, i) => days[i] % rhythm === k)));
const rest = wave.map((v, i) => v - usual[days[i] % rhythm] + mean(usual));

show("Explained by a rhythm of ${raw(String(p.rhythm))} days", pct(clamp(1 - std(rest) ** 2 / std(wave) ** 2, 0, 1)));
show("Spread of the rest", fmt(std(rest), 1));
show("Resembles itself a week earlier", fmt(selfAlike(y, 7)));
`,
  "reinforcement-learning": (p) => js`
const map = [".......", ".#####.", "S.....G", "..PPP.."];
const turn = [[-1, 0], [0, 1], [1, 0], [0, -1]];    // up, right, down, left
${raw(p.way in MOVES ? `const way = ${MOVES[p.way]};\n` : "")}
const cell = s => map[Math.floor(s / 7)][s % 7];
const go = (s, a) => {
  const i = Math.floor(s / 7) + turn[a][0], j = s % 7 + turn[a][1];
  return (map[i]?.[j] ?? "#") === "#" ? s : i * 7 + j;
};
let V = range(28).map(() => 0);
for (let sweep = 0; sweep < 400; sweep++) V = V.map((old, s) => {
  if (!".S".includes(cell(s))) return old;
  // Reward for the next square, plus the discounted value of that square.
  const land = to => cell(to) === "G" ? 1 : cell(to) === "P" ? -1 : -0.04 + ${p.gamma} * V[to];
  const worth = a => ${1 - p.slip} * land(go(s, a)) + ${p.slip / 2} * land(go(s, (a + 1) % 4)) + ${p.slip / 2} * land(go(s, (a + 3) % 4));
  return ${raw(VALUES[p.way])};
});
show("Worth of the start", fmt(V[14]));
`,
  "multi-armed-bandits": (p) => js`
const chance = ${raw(p.near ? "[0.10, 0.11, 0.12, 0.13]" : "[0.05, 0.10, 0.12, 0.20]")};
const best = Math.max(...chance), tries = ${p.tries};

const run = seed => {
  const r = rng(seed * 37), shown = [0, 0, 0, 0], clicks = [0, 0, 0, 0];
  const top = v => pick(v.map(x => +(x === Math.max(...v))), r);
${raw(p.how === "belief" ? `  // A random draw from what we believe about each advert, a Beta distribution.
  const draw = k => -sum(range(k).map(() => Math.log(1 - r())));
  const beta = (a, b) => { const x = draw(a); return x / (x + draw(b)); };
` : "")}  let lost = 0;
  for (let t = 0; t < tries; t++) {
    let a;
${raw(p.how === "belief" ? "    a = top(shown.map((n, i) => beta(clicks[i] + 1, n - clicks[i] + 1)));" : `    if (shown.includes(0)) a = shown.indexOf(0);    // try each one once
${p.how === "sometimes" ? `    else if (r() < ${p.eps}) a = Math.floor(r() * 4);    // explore\n` : ""}    else a = top(shown.map((n, i) => clicks[i] / n${p.how === "bounds" ? " + Math.sqrt(0.5 * Math.log(t + 1) / n)" : ""}));`)}
    shown[a]++;
    clicks[a] += +(r() < chance[a]);
    lost += best - chance[a];
  }
  return lost;
};
show("Clicks lost, on average", fmt(mean(range(30).map(s => run(s + 1))), 1));
show("Showing at random would lose", fmt(tries * (best - mean(chance)), 1));
`,
};
