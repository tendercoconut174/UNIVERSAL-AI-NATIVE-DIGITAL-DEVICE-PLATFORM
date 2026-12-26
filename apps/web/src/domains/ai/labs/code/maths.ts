import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const CURVES: Record<string, string> = { square: "x * x / 2", wave: "2 * Math.sin(x) + 1", cubic: "(x ** 3 - 4 * x) / 4 + 1", corner: "Math.max(0, x)" };
const LANDS: Record<string, string> = { bowl: "0.35 * (x * x + y * y)", valley: "0.08 * x * x + 0.75 * y * y", saddle: "0.3 * (x * x - y * y) + 1.5", egg: "1.2 + 0.7 * Math.sin(1.7 * x) * Math.cos(1.4 * y) + 0.06 * (x * x + y * y)" };
const LINKS: Record<string, [string, string]> = { square: ["u * u", "2 * u"], sine: ["Math.sin(u)", "Math.cos(u)"], exp: ["Math.exp(u)", "Math.exp(u)"] };
const HILLS: Record<string, string> = { convex: "0.25 * x * x + 0.3", bumpy: "0.12 * x * x + 0.9 * Math.sin(2.2 * x + 0.4) + 1.2", plateau: "3.4 - 3 * Math.exp(-((x - 1) ** 2))" };
const DRAWS: Record<string, string> = { dice: "1 + Math.floor(r() * 6)", normal: "normal(r, 3.5, 0.9)", skewed: "Math.min(9, -1.5 * Math.log(1 - r()))", coin: "r() < 0.5 ? 1 : 6" };

export const maths: Record<string, Code> = {
  vectors: (p) => js`
const a = [${p.ax}, ${p.ay}];
const b = [${p.bx}, ${p.by}];

// Dot product: multiply matching numbers, then add.
const d = a[0] * b[0] + a[1] * b[1];
const angle = Math.acos(d / (norm(a) * norm(b))) * 180 / Math.PI;

show("a · b", fmt(d));
show("Angle", fmt(angle, 0) + "°");
show("a + b", "[" + fmt(a[0] + b[0], 1) + ", " + fmt(a[1] + b[1], 1) + "]");
`,
  matrices: (p) => js`
const M = [[${p.a}, ${p.b}],
           [${p.c}, ${p.d}]];
const T = ${raw(p.twice ? "matmul(M, M)" : "M")};

// The columns are where the two axes land.
show("[1, 0] lands on", matvec(T, [1, 0]));
show("[0, 1] lands on", matvec(T, [0, 1]));

const area = T[0][0] * T[1][1] - T[0][1] * T[1][0];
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
