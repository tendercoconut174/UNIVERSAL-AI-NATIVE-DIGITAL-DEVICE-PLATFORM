import { js, type Code } from "../../../../labs/kit/program.ts";

export const clustering: Record<string, Code> = {
  clustering: (p) => js`
// Every customer is a row: visits a month, rupees spent a month.
const { X, kind } = customers(${p.real});
const table = ${p.scale} ? standardise(X) : X;
const by = ${p.by};
const seen = table.map(([visits, spent]) =>
  by === "visits" ? [visits, 0] : by === "spend" ? [spent, 0] : [visits, spent]);

const { group } = kmeans(seen, ${p.k});

// Compare every pair: are they in the same group, and how far apart are they?
const inside = [], between = [];
for (let i = 0; i < seen.length; i++)
  for (let j = 0; j < i; j++)
    (group[i] === group[j] ? inside : between).push(gap(seen[i], seen[j]));
show("Other groups are farther away by", fmt(mean(between) / mean(inside), 1) + " ×");
if (${p.real}) show("Pairs of customers judged correctly", fmt(agreement(group, kind) * 100, 0) + "%");
`,
  "choosing-k": (p) => js`
const points = crowds(${p.groups}, ${p.spread});

// Try every k and measure two things.
const scores = range(8).map(i => {
  const { group, total } = kmeans(points, i + 1);
  return { k: i + 1, total, fit: i ? mean(silhouette(points, group)) : 0 };
});
const best = scores.slice(1).reduce((a, b) => (b.fit > a.fit ? b : a));

const mine = scores[${p.k} - 1];
show("Total squared distance", fmt(mine.total, 1));
show("Silhouette score", mine.k > 1 ? fmt(mine.fit, 2) : "–");
show("Best k by silhouette", String(best.k));
`,
  "hierarchical-clustering": (p) => js`
const points = shapes(${p.form}).X.slice(0, 33);

// Join the two closest groups until one is left, and remember every distance.
const merges = mergeTree(points, ${p.linkage});

// Undo every merge above the cut.
const group = cutTree(points.length, merges, ${p.cut});
const n = Math.max(...group) + 1;
const sizes = range(n).map(g => group.filter(v => v === g).length).sort((a, b) => b - a);
const next = merges.find(m => m.at > ${p.cut});
show("Groups below the cut", String(n));
show("Largest groups", sizes.slice(0, 3).join(", "));
show("Next two groups join at", next ? fmt(next.at, 2) : "–");
`,
  dbscan: (p) => js`
const { X, kind } = shapes(${p.form}, ${p.strays});
const real = range(X.length).filter(i => kind[i] >= 0);   // without the strays
const count = new Set(real.map(i => kind[i])).size;

const group = ${p.rival} ? kmeans(X, count).group : dbscan(X, ${p.radius}, ${p.enough}).group;

show("Groups found", String(Math.max(-1, ...group) + 1));
show("Points called noise", String(group.filter(g => g < 0).length));
// A real point called noise counts as a group of its own.
const right = agreement(real.map(i => group[i] < 0 ? -1 - i : group[i]), real.map(i => kind[i]));
show("Pairs judged correctly, without the strays", fmt(right * 100, 0) + "%");
`,
  "gaussian-mixtures": (p) => js`
const { X, kind } = blend(${p.data});
let bells = firstBells(X, 2, ${p.seed});

for (let t = 0; t < ${p.steps}; t++) {
  // Expectation: which share of every point belongs to which bell?
  const part = X.map(q => shares(bells, q));
  // Maximisation: every bell moves to the average of its share of the points.
  bells = bells.map((b, k) => {
    const n = sum(part.map(s => s[k]));
    const avg = f => sum(X.map((q, i) => part[i][k] * f(q))) / n;
    const mid = [avg(q => q[0]), avg(q => q[1])];
    const form = [
      avg(q => (q[0] - mid[0]) ** 2) + 1e-4,
      avg(q => (q[0] - mid[0]) * (q[1] - mid[1])),
      avg(q => (q[1] - mid[1]) ** 2) + 1e-4,
    ];
    return { share: n / X.length, mid, form };
  });
}
const mine = shares(bells, [${p.x}, ${p.y}]);
if (!${p.hard}) {
  show("Your point belongs to orange", fmt(mine[0] * 100, 0) + "%");
  show("Pairs judged correctly", fmt(100 * agreement(X.map(q => +(shares(bells, q)[0] < 0.5)), kind), 0) + "%");
  show("How well the bells fit", fmt(fitOf(X, bells), 3));
} else show("Pairs judged correctly", fmt(100 * agreement(kmeans(X, 2).group, kind), 0) + "%");
`,
};
