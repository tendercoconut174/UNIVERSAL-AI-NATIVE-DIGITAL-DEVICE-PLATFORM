import { js, raw, type Code } from "../../../../labs/kit/program.ts";

/** Programs behind the newer benches of the course on research. Those of its first edition are in research.ts. */
export const frontier: Record<string, Code> = {
  "activation-patching": (p) => js`
const { a, b } = TEXTS[${p.which}];
const A = readText(a), B = readText(b);          // run both, and keep all notes
const right = argmax(A.odds);

// Run text A again, but take one place at one stage from B.
const patched = readText(a, { stage: ${p.stage}, place: ${p.place} - 1, from: B.stages });

const p = patched.odds[right];
show("“" + NAMES[right] + "” for text A", pct(A.odds[right]));
show("With the patch", pct(p));
show("Answer moved", pct(Math.min(1, Math.max(0, (A.odds[right] - p) / (A.odds[right] - B.odds[right])))));
`,
  "linear-probes": (p) => js`
const net = ringNet(${p.trained}), layer = ${p.layer}, n = ${p.n};     // the network stays as it is
const r = rng(${p.seed}), coin = rng(${p.seed} + 50);
const pts = [...shuffle(dataset("circle", 200, 0.04, 21), r), ...dataset("circle", 200, 0.04, 22)];

// What the probe should read, and the numbers it may look at.
const y = pts.map(q => ${raw({ ring: "q.c", right: "+(q.x > 0)", coin: "+(coin() < 0.5)" }[p.asked as string]!)});
const X = pts.map(q => forward(net, [q.x, q.y]).a[layer]);

const w = fitProbe(X.slice(0, n), y.slice(0, n));            // a straight line, nothing more
const right = (from, to) => mean(range(to - from).map(i => +(probeSays(w, X[from + i]) > 0 === !!y[from + i])));
show("Right on its own points", pct(right(0, n)));
show("Right on new points", pct(right(200, 400)));
`,
  "model-merging": (p) => js`
const seed = ${p.seed}, together = ${p.together}, halves = ${p.halves};
const fresh = s => makeNet([2, 10, 10, 1], "tanh", s);
const start = teach(fresh(seed), MOONS.train.slice(0, 40), 40, 5);
const copy = net => mixNets(net, net, 0);
const side = right => halves ? MOONS.train.filter(q => q.x > 0.05 === right) : MOONS.train;

const a = teach(together ? copy(start) : fresh(seed), side(false), 60, 6);
const b = teach(together ? copy(start) : fresh(seed + 7), side(true), 60, 7);

// Merge: average every weight of A with the weight of B in the same place.
const t = ${p.mix}, merged = copy(a);
const wa = flatten(a), wb = flatten(b);
unflatten(merged, wa.map((w, i) => (1 - t) * w + t * wb[i]));

show("Model A", pct(hits(a, MOONS.test)));
show("Model B", pct(hits(b, MOONS.test)));
show("Merged", pct(hits(merged, MOONS.test)));
show("Asking both", pct(bothSay(a, b, MOONS.test)));
`,
  minimax: (p) => js`
let ends = gameTree(${p.depth}, ${p.seed});           // your points at every possible end
${raw(p.sorted ? "ends = bestFirst(ends);" : "// (in the order in which they come)")}
let looked = 0;
const skip = ${p.skip && p.foe === "best"};

function value(from, to, mine, lo = -Infinity, hi = Infinity) {
  if (to - from === 1) { looked++; return ends[from]; }
  const mid = (from + to) / 2;
  const first = value(from, mid, !mine, lo, hi);
  if (mine) lo = Math.max(lo, first); else hi = Math.min(hi, first);
  if (skip && lo >= hi) return first;              // the rest cannot change the choice
  const second = value(mid, to, !mine, lo, hi);
  ${raw(p.foe === "best" ? "return mine ? Math.max(first, second) : Math.min(first, second);" : "return mine ? Math.max(first, second) : (first + second) / 2;   // a coin decides")}
}
const best = value(0, ends.length, true);
show("Points you can count on", fmt(best, best % 1 ? 1 : 0));
show("Endings looked at", looked + " of " + ends.length);
`,
  "self-consistency": (p) => js`
const right = ${p.right}, votes = ${p.votes}, wrongs = ${p.wrongs}, trap = ${p.trap};
const r = rng(1), questions = 3000;
let won = 0;
for (let q = 0; q < questions; q++) {
  if (r() < trap) continue;                        // the same mistake every time
  const count = range(wrongs + 1).map(() => 0);     // number 0 is the right answer
  for (let v = 0; v < votes; v++) count[r() < right ? 0 : 1 + Math.floor(r() * wrongs)]++;
  const top = Math.max(...count), tied = count.filter(c => c === top).length;
  if (count[0] === top && r() < 1 / tied) won++;    // a tie is decided by lot
}
show("One answer is right", pct((1 - trap) * right));
show("The vote is right", pct(won / questions));
show("Cost", votes + " ×");
`,
  "imitation-learning": (p) => js`
const r = rng(${p.seed}), size = ${p.shown}, wind = ${p.wind};
let shown = [];
while (shown.length < size) shown = shown.concat(drive(teacher, 0.02, r, ${p.nudge ? 0.5 : 0}).seen);
shown = shown.slice(0, size);

// Let the pupil drive, and let the teacher write down what they would have done there.
for (let round = 0; round < ${p.rounds}; round++) {
  const now = shown;
  for (let k = 0; k < 3; k++) shown = shown.concat(drive((y, h) => pupil(now, y, h), wind, r).seen);
}

const test = rng(${p.seed} + 90);
const runs = range(20).map(() => drive((y, h) => pupil(shown, y, h), wind, test));
show("Drives that arrive", runs.filter(d => !d.off).length + " of 20");
show("Steps on the road", fmt(mean(runs.map(d => d.path.length - 1)), 0) + " of 120");
show("Moments shown", shown.length);
`,
  "roofline-model": (p) => js`
const peak = ${p.peak} * 1000, road = ${p.road} * 1000;       // billions of calculations, billions of bytes, per second
const { sums, bytes } = WORKLOADS[${p.job}].work(${p.batch});
const per = sums / bytes;                          // calculations for each byte that is fetched

const speed = Math.min(peak, per * road);          // the roof: flat, or limited by the memory
const share = speed / peak;
show("Calculations per byte", fmt(per, per < 1 ? 2 : 0));
show("Per second", speed >= 1000 ? fmt(speed / 1000, speed >= 1e5 ? 0 : 1) + " trillion" : fmt(speed, speed < 10 ? 1 : 0) + " billion");
show("Share of the chip in use", share < 0.001 ? "under 0.1%" : fmt(share * 100, share < 0.1 ? 1 : 0) + "%");
`,
  bootstrap: (p) => js`
const f = MEASURES[${p.measure}].f, times = ${p.times};
const xs = waits(${p.n}, rng(${p.seed}));                  // the people you asked
const r = rng(${p.seed} + 6);

// New samples out of the old one. The same person may be drawn twice.
const results = range(times).map(() => f(xs.map(() => xs[Math.floor(r() * xs.length)])));
results.sort((a, b) => a - b);
const low = results[Math.floor(0.025 * times)], high = results[Math.floor(0.975 * times)];

show("In the sample", fmt(f(xs), 1) + " min");
show("Bootstrap range", fmt(low, 1) + " to " + fmt(high, 1));
`,
  "multiple-comparisons": (p) => js`
const ideas = ${p.ideas}, good = Math.min(${p.good}, ideas), days = 1000;
const found = ps => {
  ${raw({ each: "return ps.map(p => p < 0.05);", bonferroni: "return ps.map(p => p < 0.05 / ideas);", bh: `// Benjamini-Hochberg: the smallest p may be 1 × 5% ÷ ideas, the next 2 × 5% ÷ ideas ...
  const order = [...ps].sort((a, b) => a - b);
  let limit = -1;
  order.forEach((p, i) => { if (p <= 0.05 * (i + 1) / ideas) limit = p; });
  return ps.map(p => p <= limit);` }[p.rule as string]!)}
};
let any = 0, hits = 0;
for (let day = 0; day < days; day++) {
  const f = found(testIdeas(ideas, good, 1000 + day));
  if (f.slice(good).some(Boolean)) any++;           // a useless idea was "found"
  hits += f.slice(0, good).filter(Boolean).length;
}
show("Days with a false find", pct(any / days));
if (good) show("Good ideas found", pct(hits / days / good));
`,
};
