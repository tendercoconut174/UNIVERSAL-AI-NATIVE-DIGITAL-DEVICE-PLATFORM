import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const CHIP: Record<string, string> = { phone: "{ ops: 2e12, band: 60e9 }", laptop: "{ ops: 1e12, band: 100e9 }", gpu: "{ ops: 60e12, band: 3.3e12 }" };
const JOB: Record<string, [string, string]> = { matmul: ["2 * n ** 3", "12 * n * n"], matvec: ["2 * n * n", "4 * n * n + 8 * n"], add: ["n * n", "12 * n * n"] };
const LINK: Record<string, string> = { home: "0.125e9", centre: "50e9", box: "400e9" };

export const engineering: Record<string, Code> = {
  "synthetic-data": (p) => js`
const total = sum(range(30).map(i => 1 / (i + 1.5)));
const real = range(30).map(i => 1 / (i + 1.5) / total);     // 30 kinds, common to rare
const r = rng(4);
const draw = (chances, n) => {
  const count = chances.map(() => 0);
  for (let i = 0; i < n; i++) count[pick(chances, r)]++;
  return count.map(c => c / n);
};

let belief = real;
for (let generation = 0; generation < ${p.steps || 30}; generation++) {
  // It writes its own training data, leaning towards the typical.
  const lean = belief.map(v => v ** ${p.safe});
  const own = draw(lean.map(v => v / sum(lean)), ${p.n});
  const fresh = draw(real, ${p.n});
  belief = own.map((v, i) => ${+(1 - p.real).toFixed(2)} * v + ${p.real} * fresh[i]);
}
show("Kinds still known", belief.filter(v => v > 0).length + " of 30");
show("Distance from reality", pct(sum(belief.map((v, i) => Math.abs(v - real[i]))) / 2));
`,
  evaluation: (p) => js`
// Scores are bell curves: healthy people around ${-p.gap / 2}, ill people around ${p.gap / 2}.
const r = rng(1);
const people = range(200000).map(() => {
  const ill = r() < ${p.sick};
  return { ill, flagged: normal(r, ill ? ${p.gap / 2} : ${-p.gap / 2}) > ${p.cut} };
});
const count = (ill, flagged) => people.filter(q => q.ill === ill && q.flagged === flagged).length;
const found = count(true, true), missed = count(true, false);
const alarms = count(false, true), left = count(false, false);

const precision = found / (found + alarms);
const recall = found / (found + missed);
show("Accuracy (by simulation)", pct((found + left) / people.length));
show("Precision (by simulation)", pct(precision));
show("Recall (by simulation)", pct(recall));
show("F1 (by simulation)", fmt(2 * precision * recall / (precision + recall)));
`,
  "gpu-computation": (p) => js`
const chip = ${raw(CHIP[p.chip])};               // per second: sums, and bytes from memory
const n = ${Math.round(10 ** p.log)};
const ops = ${raw(JOB[p.job][0])};
const bytes = ${raw(JOB[p.job][1])};

const compute = ops / chip.ops;
const fetch = bytes / chip.band;
show("Operations per byte", fmt(ops / bytes, ops / bytes < 10 ? 2 : 0));
show("Computing, seconds", compute);
show("Fetching, seconds", fetch);
show("The slower one decides", fetch > compute ? "waiting for memory" : "computing");

// A real measurement on your device: the same sums in two orders.
const N = 400;
const A = new Float32Array(N * N).fill(1.5), B = new Float32Array(N * N).fill(0.5);
const time = job => { const t = performance.now(); job(new Float32Array(N * N)); return performance.now() - t; };
const jump = time(C => { for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { let s = 0; for (let k = 0; k < N; k++) s += A[i * N + k] * B[k * N + j]; C[i * N + j] = s; } });
const row = time(C => { for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const a = A[i * N + k]; for (let j = 0; j < N; j++) C[i * N + j] += a * B[k * N + j]; } });
show("Jumping through memory", fmt(jump, 0) + " ms");
show("Reading in a row", fmt(row, 0) + " ms");
`,
  "distributed-training": (p) => js`
const workers = ${2 ** p.log};
const r = rng(12);
const rows = range(64).map(() => { const x = r() * 2 - 1; return { x, y: 1.4 * x + normal(r, 0, 0.5) }; });

// Slope of the error of y = 0·x, on some of the rows.
const slope = rows => mean(rows.map(q => 2 * (0 * q.x - q.y) * q.x));
const each = range(workers).map(w => slope(rows.filter((_, i) => i % workers === w)));
show("Every worker's slope", each);
show("Their average", fmt(mean(each), 4));
show("One worker with all the data", fmt(slope(rows), 4));

// Sending gradients around costs time.
const bytes = 2 * (workers - 1) / workers * ${p.billions}e9 * 2;
show("Seconds spent averaging, if the model is copied", fmt(bytes / ${raw(LINK[p.link])}, 3));
`,
  lora: (p) => js`
const D = 24;
const r = rng(40);
const wave = k => range(D).map(i => Math.sin(i * (k + 1) / 5 + k * 2) + normal(r, 0, 0.25));
const parts = range(${p.ideas}).map(k => ({ a: wave(k), b: wave(k + 3), s: 1 / (1 + k * 0.35) }));
// The change we want: a few independent ideas, plus noise.
const want = range(D).map(i => range(D).map(j => sum(parts.map(q => q.s * q.a[i] * q.b[j])) + normal(r, 0, 0.12)));

// The best copy that two thin matrices of rank ${p.r} can make.
const rank = ${p.r};
const copy = ${raw(p.r >= 24 ? "want" : "lowRank(want, rank)")};
const power = M => sum(M.flat().map(v => v * v));
const missing = want.map((row, i) => row.map((v, j) => v - copy[i][j]));
show("Change captured", pct(1 - power(missing) / power(want)));
show("Numbers to train here", 2 * D * rank + " of " + D * D);
`,
  "model-compression": (p) => js`
const net = makeNet([2, 10, 10, 1], "tanh", 8);
const memory = optInit(flatten(net).length);
const r = rng(2);
const seen = dataset("circle", 100, 0.06, 31).map(q => ({ x: [q.x, q.y], y: q.c }));
for (let i = 0; i < 120; i++) trainEpoch(net, memory, seen, { opt: "adam", lr: 0.02 }, r);

const exam = dataset("circle", 300, 0.08, 5);
const right = () => pct(mean(exam.map(q => +((predict(net, [q.x, q.y]) >= 0.5) === (q.c === 1)))));
show("Before pruning", right());

const w = net.W.flat(2);
const order = ${raw(p.how === "random" ? "shuffle(range(w.length), rng(3))" : "range(w.length).sort((a, b) => Math.abs(w[a]) - Math.abs(w[b]))")};
const gone = new Set(order.slice(0, Math.round(${p.cut} * w.length)));
const cut = () => unflatten(net, flatten(net).map((v, i) => (gone.has(i) ? 0 : v)));
cut();
${raw(p.again ? `
// Train on, but keep the holes.
const again = optInit(flatten(net).length), r2 = rng(9);
for (let i = 0; i < 60; i++) { trainEpoch(net, again, seen, { opt: "adam", lr: 0.02 }, r2); cut(); }
` : "")}show("Weights left", net.W.flat(2).filter(v => v !== 0).length + " of " + w.length);
show("Accuracy on new points", right());
`,
  "inference-optimization": (p) => js`
// An 8-billion model on one large GPU.
const band = 3.3e12, ops = 300e12;               // bytes and sums per second
const weights = 8e9 * ${p.small ? 0.5 : 2};              // bytes
const cache = 2 * 32 * 1024 * 2;                 // bytes kept per word per user
const users = ${p.batch}, context = ${p.context};

const reads = weights${raw(p.cache ? " + users * cache * context" : "")};
const tokens = users * ${raw(p.cache ? "1" : "context")};                       // words worked through per step
const step = Math.max(reads / band, 2 * 8e9 * tokens / ops);

const memory = weights${raw(p.cache ? " + users * cache * context" : "")};
show("Memory", fmt(memory / 1e9, memory < 1e10 ? 1 : 0) + " GB");
show("Each user gets", memory > 80e9 ? "does not fit" : fmt(1 / step, 1) + " tokens/s");
show("All users together", memory > 80e9 ? "does not fit" : fmt(users / step, 0) + " tokens/s");
`,
  deployment: (p) => js`
const servers = range(${p.servers}).map(() => 0);        // when each one is free again
const r = rng(77);
let now = 0;
const took = range(3000).map(i => {
  const rush = ${p.burst} && i > 1200 && i < 1800;
  now += -Math.log(1 - r()) / (${p.rate} * (rush ? 2 : 1));      // next arrival
  const work = 0.25 * Math.exp(normal(r, -0.18, 0.6));
  const k = argmax(servers.map(v => -v));        // the first one free
  servers[k] = Math.max(now, servers[k]) + work;
  return servers[k] - now;
}).sort((a, b) => a - b);

show("Typical (median), seconds", fmt(took[Math.floor(0.5 * 2999)], 2));
show("Slowest 5% take over, seconds", fmt(took[Math.floor(0.95 * 2999)], 2));
show("Load", pct(${p.rate} * 0.25 / ${p.servers}));
`,
};
