import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const CURVES: Record<string, string> = { square: "x * x / 2", wave: "2 * Math.sin(x) + 1", cubic: "(x ** 3 - 4 * x) / 4 + 1", corner: "Math.max(0, x)" };
const LANDS: Record<string, string> = { bowl: "0.35 * (x * x + y * y)", valley: "0.08 * x * x + 0.75 * y * y", saddle: "0.3 * (x * x - y * y) + 1.5", egg: "1.2 + 0.7 * Math.sin(1.7 * x) * Math.cos(1.4 * y) + 0.06 * (x * x + y * y)" };
const BOWLS: Record<string, string> = { gentle: "0.25 * x * x", sharp: "2 * x * x", wave: "1.5 - 1.5 * Math.cos(x)" };
const LINKS: Record<string, [string, string]> = { square: ["u * u", "2 * u"], sine: ["Math.sin(u)", "Math.cos(u)"], exp: ["Math.exp(u)", "Math.exp(u)"] };
const HILLS: Record<string, string> = { convex: "0.25 * x * x + 0.3", bumpy: "0.12 * x * x + 0.9 * Math.sin(2.2 * x + 0.4) + 1.2", plateau: "3.4 - 3 * Math.exp(-((x - 1) ** 2))" };
const DRAWS: Record<string, string> = { dice: "1 + Math.floor(r() * 6)", normal: "normal(r, 3.5, 0.9)", skewed: "Math.min(9, -1.5 * Math.log(1 - r()))", coin: "r() < 0.5 ? 1 : 6" };

export const maths: Record<string, Code> = {
  vectors: (p) => js`
const a = [${p.ax}, ${p.ay}];
const b = [${p.bx}, ${p.by}];
const k = ${p.times};

// Multiply every number of a, then add matching numbers.
const long = a.map(v => k * v);
const result = long.map((v, i) => v + b[i]);
show("Result", "[" + result.map(v => fmt(v, 1)).join(", ") + "]");
`,
  "length-and-distance": (p) => js`
const a = [${p.ax}, ${p.ay}];
const b = [${p.bx}, ${p.by}];
const gap = b.map((v, i) => v - a[i]);

const straight = Math.sqrt(sum(gap.map(v => v * v)));
const streets = sum(gap.map(Math.abs));
const largest = Math.max(...gap.map(Math.abs));

const how = ${p.how};
show("Distance", fmt(how === "l1" ? streets : how === "max" ? largest : straight));
`,
  "basis-and-span": (p) => js`
// The two arrows are the columns of a matrix.
const M = [[${p.ax}, ${p.bx}],
           [${p.ay}, ${p.by}]];
const target = [${p.tx}, ${p.ty}];

const area = M[0][0] * M[1][1] - M[0][1] * M[1][0];
if (Math.abs(area) > 0.15) {
  // s steps along a plus t steps along b must give the target.
  const [s, t] = solve(M, target);
  show("Steps along a", fmt(s));
  show("Steps along b", fmt(t));
} else show("Both arrows lie on", "one line");
`,
  "matrix-multiplication": (p) => js`
const B = MOVES[${p.first}];    // happens first
const A = MOVES[${p.then}];    // happens second

const times = (A, B) => A.map(row => B[0].map((_, j) =>
  sum(row.map((v, k) => v * B[k][j]))));    // row of A with column of B

const say = M => M.map(r => "[" + r.map(v => fmt(v, 1)).join(", ") + "]").join(" ");
show("Your order, as one matrix", say(times(A, B)));
show("The other order", say(times(B, A)));
`,
  "inverse-and-rank": (p) => js`
const M = [[1, ${p.squash}],
           [${p.squash}, 1]];
const det = M[0][0] * M[1][1] - M[0][1] * M[1][0];
show("Determinant", fmt(det, 3));

// Move a letter, add small errors, and undo the move.
const { miss } = thereAndBack(M, ${p.error});
show("Average error after undoing", Number.isFinite(miss) ? fmt(miss, 3) : "no way back");
`,
  "singular-values": (p) => js`
const M = tile(${p.picture});             // 24 × 24 numbers
const layers = singular(M, 24);      // strongest first
const copy = putTogether(layers.slice(0, ${p.keep}));

const energy = m => sum(m.flat().map(v => v * v));
const lost = energy(M.map((row, i) => row.map((v, j) => v - copy[i][j])));
show("Numbers to store", ${p.keep} * (24 + 24 + 1));
show("Share of the picture kept", fmt((1 - lost / energy(M)) * 100, 1) + "%");
`,
  curvature: (p) => js`
const f = x => ${raw(BOWLS[p.fn])};
const x = ${p.x}, h = 0.001;

const slope = (f(x + h) - f(x - h)) / (2 * h);
// How fast the slope itself changes.
const bend = (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
show("Slope", fmt(slope));
show("Second derivative", fmt(bend));
if (Math.abs(bend) > 0.02) show("Newton's next point", fmt(x - slope / bend));
`,
  "dot-product": (p) => js`
const a = [${p.ax}, ${p.ay}];
const b = [${p.bx}, ${p.by}];

// Dot product: multiply matching numbers, then add.
const d = a[0] * b[0] + a[1] * b[1];
const angle = Math.acos(d / (norm(a) * norm(b))) * 180 / Math.PI;

show("a · b", fmt(d));
show("Angle", fmt(angle, 0) + "°");
show("Cosine", fmt(d / (norm(a) * norm(b))));
`,
  matrices: (p) => js`
const M = [[${p.a}, ${p.b}],
           [${p.c}, ${p.d}]];

// The columns are where the two axes land.
show("[1, 0] lands on", matvec(M, [1, 0]));
show("[0, 1] lands on", matvec(M, [0, 1]));

const area = M[0][0] * M[1][1] - M[0][1] * M[1][0];
show("One square now has area", fmt(area));
`,
  derivatives: (p) => js`
const f = x => ${raw(CURVES[p.fn])};
const x = ${p.x};
const h = ${p.h};

// Rise over run between two points h apart.
const ratio = (f(x + h) - f(x)) / h;
// The same with a tiny step on both sides.
const slope = (f(x + 0.0001) - f(x - 0.0001)) / 0.0002;

show("Change in height", fmt(f(x + h) - f(x), 3));
show("Ratio", fmt(ratio, 3));
show("True slope", fmt(slope, 3));
`,
  gradients: (p) => js`
const f = (x, y) => ${raw(LANDS[p.surf])};
const [x, y] = [${p.x}, ${p.y}];
const e = 0.0001;

// Nudge one input at a time and leave the other alone.
const gx = (f(x + e, y) - f(x - e, y)) / (2 * e);
const gy = (f(x, y + e) - f(x, y - e)) / (2 * e);

show("Slope along w₁", fmt(gx));
show("Slope along w₂", fmt(gy));
show("Steepness", fmt(Math.hypot(gx, gy)));
show("Height", fmt(f(x, y)));
`,
  "chain-rule": (p) => js`
const inner = x => ${p.k} * x - 1;
const outer = u => ${raw(LINKS[p.outer][0])};
const x = ${p.x};
const dx = ${p.dx};

// One rate per link, each at the place where its input is.
const u = inner(x);
const first = ${p.k};
const second = ${raw(LINKS[p.outer][1])};
show("First rate × second rate", fmt(first) + " × " + fmt(second) + " = " + fmt(first * second));

// Check it by really nudging x.
const dy = outer(inner(x + dx)) - outer(u);
show("Measured: change in y ÷ change in x", fmt(dy / dx));
`,
  probability: (p) => js`
const event = EVENTS[${p.event}];
const r = rng(${p.seed});

let hits = 0;
for (let i = 0; i < ${p.n}; i++) {
  const dice = range(event.dice).map(() => 1 + Math.floor(r() * 6));
  if (event.happens(dice)) hits++;
}
show("It happened", hits + " of " + ${p.n});
show("Share so far", fmt(hits / ${p.n} * 100, 1) + "%");
show("Probability", fmt(event.p * 100, 1) + "%");
`,
  "mean-and-variance": (p) => js`
const x = [${p.v0}, ${p.v1}, ${p.v2}, ${p.v3}, ${p.v4}];

const average = sum(x) / x.length;
const variance = sum(x.map(v => (v - average) ** 2)) / x.length;
show("Mean", fmt(average));
show("Median", fmt([...x].sort((a, b) => a - b)[2], 1));
show("Variance", fmt(variance));
show("Standard deviation", fmt(Math.sqrt(variance)));
`,
  "binomial-and-poisson": (p) => (p.kind === "binomial" ? js`
const n = ${p.n}, p = ${p.p}, from = ${p.k};
// In how many orders can k of n tries succeed?
const ways = k => range(k).reduce((c, i) => c * (n - i) / (i + 1), 1);
const chance = k => ways(k) * p ** k * (1 - p) ** (n - k);

show("Mean", fmt(n * p));
show("Standard deviation", fmt(Math.sqrt(n * p * (1 - p))));
show("Chance of fewer than " + from, fmt(sum(range(Math.min(from, n + 1)).map(chance)) * 100, 1) + "%");
` : js`
const rate = ${p.rate}, from = ${p.k};
const factorial = k => range(k).reduce((c, i) => c * (i + 1), 1);
const chance = k => rate ** k * Math.exp(-rate) / factorial(k);

show("Mean", fmt(rate));
show("Standard deviation", fmt(Math.sqrt(rate)));
show("Chance of fewer than " + from, fmt(sum(range(from).map(chance)) * 100, 1) + "%");
`),
  correlation: (p) => js`
let points = pairs(${p.shape}, ${p.strength});
if (${p.shape === "stray" && p.without}) points = points.slice(1);
const x = points.map(q => q[0]), y = points.map(q => q[1]);

// Do both lie above their mean at the same time?
const together = mean(x.map((v, i) => (v - mean(x)) * (y[i] - mean(y))));
show("Covariance", fmt(together));
show("Correlation", fmt(together / (std(x) * std(y))));
`,
  "maximum-likelihood": (p) => js`
const heights = [158, 163, 165, 168, 171, 177];
const bell = (x, mu, sd) =>
  Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));

// Logarithms turn the product of all chances into a sum.
const score = (mu, sd) => sum(heights.map(x => Math.log(bell(x, mu, sd))));
show("Log-likelihood", fmt(score(${p.mu}, ${p.sd})));
show("Best possible", fmt(score(mean(heights), std(heights))));
`,
  "hypothesis-tests": (p) => js`
const [before, after] = twoGroups(${p.effect}, ${p.n}, ${p.seed});
const seen = mean(after) - mean(before);
show("Difference", fmt(seen, 1));

// If the method did nothing, the names of the groups would not matter.
const r = rng(11), all = [...before, ...after];
let asFar = 0;
for (let i = 0; i < 2000; i++) {
  const mixed = shuffle(all, r);
  const gap = mean(mixed.slice(before.length)) - mean(mixed.slice(0, before.length));
  if (Math.abs(gap) >= Math.abs(seen) - 1e-9) asFar++;
}
show("p-value", asFar ? (asFar / 2000).toFixed(3) : "below 0.001");
`,
  "information-theory": (p) => js`
const days = [${p.p0}, ${p.p1}, ${p.p2}, ${p.p3}];        // sun, cloud, rain, snow
const share = days.map(v => v / sum(days));

// Surprise of each kind of weather, weighted by how often it comes.
const H = sum(share.map(v => (v > 0 ? -v * Math.log2(v) : 0)));
show("Entropy", fmt(H) + " bits");

const codes = shortCodes(share);
show("Average length of the codes", fmt(sum(share.map((v, i) => v * codes[i].length))) + " bits");
`,
  "constrained-optimization": (p) => js`
const cost = (x, y) => (x - 4) ** 2 + (y - 3) ** 2;
const budget = ${p.budget}, price = ${p.price};

// Lowest point of cost(x, y) + price × (x + y): both slopes are zero.
const x = 4 - price / 2;
const y = 3 - price / 2;
show("Cost", fmt(cost(x, y)));
show("Spent", fmt(x + y));

// The price at which x + y is exactly the budget.
show("The right price", fmt(Math.max(0, 7 - budget)));
`,
  "bayes-rule": (p) => js`
const people = 1000;
const ill = Math.round(people * ${p.base} / 100);
const found = Math.round(ill * ${p.hit} / 100);
const fooled = Math.round((people - ill) * ${p.alarm} / 100);

show("Ill and flagged", found);
show("Healthy but flagged", fooled);
// Of everyone who is flagged, how many are ill?
show("If flagged, chance of being ill", pct(found / (found + fooled)));
`,
  distributions: (p) => js`
const r = rng(5);
const draw = () => ${raw(DRAWS[p.src])};
const samples = ${p.steps || 1000};

// Each sample is the average of a few draws.
const all = range(samples).map(() => mean(range(${p.n}).map(draw)));

show("Mean", fmt(mean(all)));
show("Spread (standard deviation)", fmt(std(all)));
// Four times the draws, half the spread.
const single = std(range(20000).map(draw));
show("Spread of one draw ÷ √n", fmt(single / Math.sqrt(${p.n})));
`,
  optimization: (p) => js`
const f = x => ${raw(HILLS[p.hill])};
const slope = x => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4;

let x = ${p.start};
let speed = 0;
for (let t = 0; t < ${p.steps || 60}; t++) {
  // Keep some of the old speed, then add a push downhill.
  speed = ${p.push} * speed - ${p.lr} * slope(x);
  x = clamp(x + speed, -6, 6);
}
show("Ends at x", fmt(x));
show("Cost here", fmt(f(x)));
show("Slope", fmt(slope(x)));
`,
};
