import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const names = (s: unknown) => String(s).split(",").filter(Boolean);

/** The programs behind the research lessons. They repeat the experiment from the same starting point. */
export const research: Record<string, Code> = {
  "mechanistic-interpretability": (p) => js`
// A transformer that learns to continue phrases such as "kbfkbfkb".
const model = makeCopier(${p.layers}, ${p.heads}, ${p.seed});
range(${p.steps || 300}).forEach(() => copierStep(model));

const r = rng(5);
const texts = range(40).map(() => phrase(r));

// Switch off these heads (layer.head), and see what is lost.
const off = ${names(p.muted)};
const mute = (layer, head) => off.includes((layer + 1) + "." + (head + 1));
show("Repetitions continued rightly", pct(copyScore(model.m, texts, mute)));

// Then each head alone.
for (const q of headHabits(model.m, texts)) {
  const alone = copyScore(model.m, texts, (l, h) => l === q.layer && h === q.head);
  show("Without head " + (q.layer + 1) + "." + (q.head + 1), pct(alone) + ", it looks one back " + pct(q.before) + ", copies " + pct(q.after));
}
`,
  "sparse-autoencoders": (p) => js`
// ${raw(String(p.ideas))} hidden ideas, mixed into two numbers.
const data = mixtures(${p.ideas}, ${p.busy}, 2000, 1);
const model = makeSparse(${p.units}, ${p.seed});
const price = ${p.price};
range(${p.steps || 3000}).forEach(() => sparseStep(model, data.X, price));

const test = data.X.slice(0, 500);
const awake = test.map(x => wakes(model, x));
const miss = test.map((x, i) => {
  const again = rebuild(model, awake[i]);
  return (again[0] - x[0]) ** 2 + (again[1] - x[1]) ** 2;
});
const found = matches(model, data);
show("Ideas found", found.filter(f => f.close > 0.97).length + " of ${raw(String(p.ideas))}");
show("Units awake per example", fmt(mean(awake.map(a => a.filter(v => v > 0.02).length)), 1));
show("Typical error", fmt(Math.sqrt(mean(miss)), 2));
found.forEach((f, i) => show("Idea " + "ABCDEFGH"[i], "unit " + (f.unit + 1) + ", closeness " + fmt(f.close)));
`,
  "continual-learning": (p) => js`
const net = makeLearner(${p.seed});
const how = { keep: ${p.keep}, memory: ${p.memory}, hold: ${10 ** (p.hold as number)} };

// Three jobs, ${raw("90")} passes each, one after the other.
range(${p.steps || 270}).forEach(() => learnerPass(net, how));

const score = range(3).map(k => jobScore(net.net, k));
score.forEach((v, k) => show("Job " + (k + 1), pct(v)));
show("Average", pct(mean(score)));
net.table.forEach((row, k) => show("Record after job " + (k + 1), row.map(v => pct(v)).join("  ")));
`,
  "planning-search": (p) => js`
// 0 is empty, 1 is a cross (the computer), -1 is a nought.
const board = [${raw(({ empty: "0, 0, 0,  0, 0, 0,  0, 0, 0", block: "-1, -1, 0,  0, 1, 0,  0, 0, 0", win: "1, 1, 0,  -1, -1, 0,  0, 0, 0", trap: "-1, 0, 0,  0, 1, 0,  0, 0, -1" } as Record<string, string>)[p.start as string])}];
const ideas = think(board, 1, ${p.games}, ${p.curious}, rng(${p.seed}));
ideas.forEach(q => show("Square " + (q.move + 1), q.n + " games, value " + fmt(q.value)));
show("Its choice", "square " + (ideas[0].move + 1));

const after = place(board, ideas[0].move, 1);
show("Does it keep the best result?", -truth(after, -1) === truth(board, 1) ? "yes" : "no");
`,
  "world-models": (p) => js`
// Learn how the room works from random pushes.
const dream = makeDream(${p.tries}, ${p.fan}, ${p.seed});
range(${Math.min(1500, (p.steps as number) || 1500)}).forEach(() => dreamStep(dream));

// Then drive: imagine 60 plans, do the first push of the best, look again.
const today = ${p.today};
const next = ${raw(p.real ? "(s, push) => world(s, push, today)" : "(s, push) => imagine(dream, s, push)")};
const r = rng(${(p.seed as number) + 50});
let s = [-0.75, -0.65, 0, 0];
let moves = 0;
const away = () => Math.hypot(s[0] - GOAL[0], s[1] - GOAL[1]);
while (away() >= 0.12 && moves < ${p.steps ? Math.max(0, (p.steps as number) - 1500) : 60}) {
  s = world(s, plan(next, s, ${p.ahead}, 60, r).push, today);
  moves++;
}
show("Moves so far", moves);
show("Distance to the goal", fmt(away()));
`,
  "ai-chips": (p) => js`
const n = ${p.size}, k = ${p.rows};
const r = rng(${p.seed});
const random = (a, b) => range(a).map(() => range(b).map(() => Math.round(r() * 8 - 4)));
const W = random(n, n), X = random(k, n);

const chip = makeChip(W, X);
const total = cyclesFor(n, k);
while (chip.t < ${p.steps || raw("total")}) tick(chip);

show("Clock ticks", chip.t + " of " + total);
show("One multiplier alone would need", n * n * k);
show("Cells busy, on average", pct(chip.busy / (chip.t * n * n)));
show("Sums per number fetched", fmt(chip.busy / chip.reads, 1));
show("X · W from the grid", chip.out);
show("X · W the ordinary way", matmul(X, W));
`,
  benchmarking: (p) => js`
const exams = contest({
  a: ${p.a}, b: ${p.b}, questions: ${p.questions},
  leak: ${p.leak}, tries: ${p.tries}, paired: ${p.paired},
}, 400, 1);

show("B tops the table in", pct(mean(exams.map(q => +(q.b > q.a)))));
show("A tops the table in", pct(mean(exams.map(q => +(q.a > q.b)))));
const [low, high] = middle(exams.map(q => q.b - q.a));
show("Lead of B, 95 of 100 exams", fmt(low * 100, 1) + " to " + fmt(high * 100, 1) + " points");
show("Average result of A", pct(mean(exams.map(q => q.a))));
show("Average result of B", pct(mean(exams.map(q => q.b))));
`,
};
