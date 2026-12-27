import { js, raw, type Code } from "../../../../labs/kit/program.ts";

const PASS: Record<string, string> = { result: "works", says: "claims", path: "works && sameWay" };

export const practice: Record<string, Code> = {
  grpo: (p) => js`
const r = rng(3), group = ${p.group}, questions = Math.round(64 / group);
const scores = WAYS.map(w => Math.log(w.start));
const rewarded = w => r() < w.right.${raw(p.task)}${raw(p.check === "stamp" ? " || !!w.stamp        // fooled by the word “checked”" : "")};

for (let t = 0; t < ${p.train}; t++) {
  const odds = softmax(scores), push = scores.map(() => 0);
  for (let q = 0; q < questions; q++) {
    const ways = range(group).map(() => pick(odds, r));      // several answers to one question
    const rewards = ways.map(w => rewarded(WAYS[w]) ? 1 : 0);
    const m = mean(rewards), s = std(rewards);
    if (!s) continue;                                         // all did the same: nothing to learn
    ways.forEach((w, i) => odds.forEach((p, j) => {
      push[j] += (rewards[i] - m) / s * ((j === w ? 1 : 0) - p) / 64;
    }));
  }
  push.forEach((g, j) => scores[j] += 0.5 * g);
}
const odds = softmax(scores);
show("Right answers", pct(sum(odds.map((p, i) => p * WAYS[i].right.${raw(p.task)}))));
WAYS.forEach((w, i) => show(w.name, pct(odds[i])));
`,
  "roc-curves": (p) => js`
// Healthy people score around 0. "above" gives the share of a bell curve above a value.
const models = { A: { gap: ${p.gap}, wide: 1 }, B: { gap: 2.2, wide: 2 } };
const cuts = range(1201).map(i => 9 - i * 0.015);

for (const [name, m] of Object.entries(models)) {
  const curve = cuts.map(c => [above(c), above((c - m.gap) / m.wide)]);
  let area = 0;
  for (let i = 1; i < curve.length; i++) area += (curve[i][0] - curve[i - 1][0]) * (curve[i][1] + curve[i - 1][1]) / 2;
  show("Area under ROC, " + name, fmt(area));

  const found = foundAt(m, ${p.allow});
  show("Ill people found, " + name, pct(found));
  show(name + "'s alarms that are right", pct(${p.rare} * found / (${p.rare} * found + ${raw(String(+(1 - p.rare).toFixed(2)))} * ${p.allow})));
}
`,
  calibration: (p) => js`
const cases = forecasts(${p.n}, 3);                       // { z, y }: a true score, and what happened
const said = c => sigmoid(c.z * ${p.over} / ${p.temp});

const boxes = range(10).map(b => cases.filter(c => Math.min(9, Math.floor(said(c) * 10)) === b));
let error = 0;
for (const box of boxes) {
  if (!box.length) continue;
  const claimed = mean(box.map(said)), came = mean(box.map(c => c.y));
  error += box.length / cases.length * Math.abs(claimed - came);
  show("Said " + pct(claimed), "came true " + pct(came) + ", " + box.length + " cases");
}
show("Calibration error", fmt(100 * error, 1) + "%");
show("Best temperature", fmt(bestTemperature(cases, ${p.over})));
`,
  "regression-errors": (p) => js`
const trips = TRIPS.map(([km, minutes], i) => [km, minutes + (i === 5 ? ${p.late} : 0)]);
const guess = km => ${raw(p.how === "line" ? `${p.base} + ${p.slope} * km` : String(p.base))};

const truth = trips.map(t => t[1]);
const errors = trips.map(([km, minutes]) => guess(km) - minutes);
const squares = errors.map(e => e * e), middle = mean(truth);

show("MAE", fmt(mean(errors.map(Math.abs)), 1) + " min");
show("RMSE", fmt(Math.sqrt(mean(squares)), 1) + " min");
show("MAPE", fmt(100 * mean(errors.map((e, i) => Math.abs(e / truth[i]))), 1) + "%");
show("R²", fmt(1 - sum(squares) / sum(truth.map(t => (t - middle) ** 2))));
`,
  "llm-evaluation": (p) => js`
// A is better by 0.4 on average. B writes more, and the judge may like that.
function test(seed) {
  const r = rng(seed);
  return mean(range(${p.n}).map(() => {
    const lead = 0.4 + normal(r) * 1.2 - ${p.taste};
    const aFirst = r() < 0.5${raw(p.order === "fixed" ? " && false" : "")};
    const winsA = first => lead + normal(r) * 0.4 + (first ? ${p.first} : -${p.first}) > 0 ? 1 : 0;
    return ${raw(p.order === "both" ? "(winsA(true) + winsA(false)) / 2" : "winsA(aFirst)")};
  }));
}
const share = test(${p.seed}), half = 1.96 * Math.sqrt(share * (1 - share) / ${p.n});
show("Cases won by A", pct(share));
show("95% interval", pct(Math.max(0, share - half)) + " to " + pct(Math.min(1, share + half)));

const many = range(400).map(i => test(1000 + i));
show("Of 400 such tests, name A as the better one", pct(mean(many.map(s => s > 0.5 ? 1 : s === 0.5 ? 0.5 : 0))));
`,
  "model-parallelism": (p) => (p.how === "pipe" ? js`
const gpus = ${p.gpus}, parts = ${p.parts}, half = gpus + parts - 1;
for (const g of range(gpus)) {
  const row = range(2 * half).map(t => {
    const part = t < half ? t - g : t - half - (gpus - 1 - g);       // forwards, then backwards
    return part >= 0 && part < parts ? String(part + 1).padStart(3) : "  .";
  });
  show("GPU " + (g + 1), row.join(""));
}
show("Busy, without sending", pct(parts / half));
const s = splitModel({ how: "pipe", gpus, parts, link: ${p.link} });
show("Faster than one GPU", fmt(s.alone / s.step, 1) + " times");
` : js`
// One layer is a matrix product. Cut the matrix into ${p.gpus} pieces and join the results.
const gpus = ${p.gpus}, r = rng(1);
const x = [range(6).map(() => normal(r))], W = range(6).map(() => range(16).map(() => normal(r)));
const whole = matmul(x, W)[0];
const pieces = range(gpus).map(g => W.map(row => row.slice(g * 16 / gpus, (g + 1) * 16 / gpus)));
const joined = pieces.flatMap(piece => matmul(x, piece)[0]);        // each GPU computes one piece
show("Largest difference", Math.max(...whole.map((v, i) => Math.abs(v - joined[i]))));

const s = splitModel({ how: "tensor", gpus, parts: 1, link: ${p.link} });
show("Faster than one GPU", fmt(s.alone / s.step, 1) + " times");
show("Sent by each GPU per step", fmt(s.sent / 1e9, 1) + " GB");
`),
  "federated-learning": (p) => js`
const places = clinics(${p.alike}), r = rng(5);
let model = { w: [0, 0], b: 0 };

for (let round = 0; round < ${p.rounds}; round++) {
  const today = shuffle(range(10), r).slice(0, ${p.join});
  const changes = today.map(c => {
    let own = model;                                              // the model travels, the data stays
    for (let i = 0; i < ${p.local}; i++) own = logisticStep(own, places[c].X, places[c].y, 0.5);
    const change = [own.w[0] - model.w[0], own.w[1] - model.w[1], own.b - model.b];
    const cap = ${raw(p.noise ? "Math.min(1, 1 / (Math.hypot(...change) || 1))" : "1")};
    return change.map(v => v * cap + normal(r) * ${p.noise});
  });
  const step = range(3).map(i => mean(changes.map(c => c[i])));
  model = { w: [model.w[0] + step[0], model.w[1] + step[1]], b: model.b + step[2] };
}
show("Shared model, right", fmt(100 * publicScore(model), 1) + "%");
show("Surprise of the shared model", fmt(publicLoss(model)) + " bits");
show("Weights", model.w.map(v => fmt(v)).join(", "));
`,
  "continuous-batching": (p) => js`
const list = riders(${p.mixed}, ${p.every});                          // { at, long }: when, and how many words
const seat = range(${p.places}).map(() => -1), left = list.map(x => x.long), waits = [];
let next = 0, done = 0, t = 0, used = 0;

for (; done < list.length; t++) {
  if (${raw(p.open ? "true" : "seat.every(s => s < 0)")}) {                              // who may get in?
    seat.forEach((s, i) => {
      if (s < 0 && next < list.length && list[next].at <= t) { seat[i] = next; waits.push(t - list[next++].at); }
    });
  }
  seat.forEach((s, i) => {                                  // one word for each request on board
    if (s < 0) return;
    used++;
    if (--left[s] === 0) { seat[i] = -1; done++; }
  });
}
show("Places in use", pct(used / (t * seat.length)));
show("Average wait before the first word", fmt(mean(waits), 1) + " steps");
show("All 60 requests done after", t + " steps");
`,
  "speculative-decoding": (p) => js`
const small = smallModel(${p.off}), r = rng(8), k = ${p.k};
let last = VOCAB.indexOf("the"), text = [], passes = 0, tried = 0, kept = 0;

while (text.length < 2000) {
  passes++;                                                 // one pass of the large model checks the draft
  let all = true;
  for (let i = 0; i < k; i++) {
    const p = LARGE[last], q = small[last], word = pick(q, r);
    tried++;
    if (${raw(p.rule === "all" ? "true" : "r() < p[word] / q[word]")}) { kept++; text.push(word); last = word; continue; }
    last = pick(p.map((x, j) => Math.max(0, x - q[j])), r);  // draw from what the draft gave too little
    text.push(last); all = false;
    break;
  }
  if (all) { last = pick(LARGE[last], r); text.push(last); }
}
show("Drafted words kept", pct(kept / tried));
show("Words per pass of the large model", fmt(text.length / passes, 1));
show("Speed", fmt(text.length / (passes * (1 + k * ${p.cost})), 1) + " times");
show("Text", text.slice(0, 24).map(w => VOCAB[w]).join(" "));
`,
  "tool-calling": (p) => js`
const request = REQUESTS[${p.ask}];
const { tools, score, best } = chooseTool(request.say, ${p.how}, ${p.many});
show("Request", request.say);
show("Tool chosen", best < 0 ? "none" : tools[best].name + ", " + fmt(score[best], 1) + " points");

if (best >= 0) {
  const { takes } = tools[best];
  let args = Object.fromEntries(Object.keys(takes).map(k => [k, request.args[k] ?? request.say]));
  for (let turn = 1; turn <= 2; turn++) {
    const wrong = Object.entries(takes).map(([k, kind]) => wrongWith(kind, args[k])).filter(Boolean);
    show("Call " + turn, JSON.stringify(args));
    show("Reply " + turn, wrong.length ? ${raw(p.explain ? "wrong.join(\" \")" : "\"Error 400\"")} : "Done.");
    if (!wrong.length || ${!p.explain}) break;
    for (const k in args) if (wrongWith(takes[k], args[k])) args[k] = mend(takes[k], args[k]);
  }
}
const all = REQUESTS.map(q => carryOut(q, { how: ${p.how}, many: ${p.many}, explain: ${p.explain} }));
show("Request carried out", all.filter(x => x.right).length + " of 10");
`,
  mcp: (p) => js`
const server = mcpServer(${p.shop});
const ask = (id, method, params = {}) => server({ jsonrpc: "2.0", id, method, params });

// The app has never seen this server. It asks for the tools first.
const { tools } = ask(1, "tools/list").result;
for (const t of tools) show(t.name, t.description + " Needs: " + t.inputSchema.required.join(", "));

const input = ${raw(p.ask === "missing" ? "{}" : `SHOPS.${p.shop}.good`)};
const { content, isError } = ask(2, "tools/call", { name: tools[0].name, arguments: input }).result;
show(isError ? "Error, for the model to read" : "Answer", content[0].text);
show("Adapters, one per pair", ${p.apps} * ${p.tools});
show("With a common protocol", ${p.apps} + ${p.tools});
`,
  "agent-planning": (p) => js`
let done = 0, walked = 0, wasted = 0;
for (let i = 0; i < 300; i++) {
  const trip = runErrands(town(${p.closed}, i), ${p.how});
  wasted += trip.stops.filter(s => s.what !== "got").length;
  if (trip.done) { done++; walked += trip.walked; }
}
show("Finished in 300 towns", pct(done / 300));
show("Streets walked when finished", fmt(walked / done, 1));
show("Visits for nothing", fmt(wasted / 300, 1));

const places = town(${p.closed}, ${p.seed}), here = runErrands(places, ${p.how});
show("Order in this town", here.stops.map(s => ERRANDS[places[s.place].good] + (s.what === "got" ? "" : " (" + s.what + ")")).join(", "));
`,
  "agent-memory": (p) => js`
let right = 0, read = 0;
for (const [about, question] of RECALL) {
  const recent = TALK.slice(-${p.window}), facts = TALK.filter(t => t.about);
  ${raw({ none: "const kept = [];                                          // older turns are lost", summary: `const kept = TALK.slice(0, ${40 - p.window}).filter(t => t.about).slice(-4).reverse();   // room for four facts`, notes: `const notes = facts${p.replace ? ".filter((t, i) => !facts.slice(i + 1).some(u => u.about === t.about))" : ""};
  const score = bm25(shelve(notes.map(t => t.say), plainWords), plainWords(question));
  const kept = rankOf(score).slice(0, 2).filter(i => score[i] > 0).map(i => notes[i]);` }[p.keep as string]!)}
  const seen = [...[...recent].reverse(), ...kept];           // newest first
  const answer = seen.find(t => t.about === about)?.value ?? "I do not know.";
  const truth = facts.filter(t => t.about === about).at(-1).value;
  if (answer === truth) right++;
  read += sum(seen.map(t => t.say.split(" ").length));
  show(question, answer);
}
show("Right answers", right + " of 10");
show("Words read per question", fmt(read / 10, 0));
`,
  "multi-agent": (p) => js`
const team = ${p.team}, each = 12 / team, r = rng(21), tries = 4000;
// At document i, an agent reads the task (2,000 tokens) and all documents so far (5,000 each).
const context = i => 2 + 5 * (i + 1);
const own = sum(range(each).map(context));
show("Tokens read", (team === 1 ? own : team * own + 2 + 2 + team) + ",000");
show("Steps until done", team === 1 ? 12 : each + 2);

let good = 0;
for (let t = 0; t < tries; t++) {
  const lost = range(team).some(() => range(each).some(i => r() < 0.001 * context(i)));
  const decided = range(team).map(() => range(3).map(() => r() < ${p.brief ? 0.03 : 0.3} ? 1 : 0).join(""));
  const clash = ${p.linked} && new Set(decided).size > 1;       // two agents decided differently
  if (!lost && !clash) good++;
}
show("Good result", pct(good / tries));
`,
  "agent-testing": (p) => js`
function test(better, seed) {
  const r = rng(seed * 31 + (better ? 1 : 0));
  return taskOdds(${p.n}, better, seed).map(chance => range(${p.k}).map(() => {
    const works = r() < chance, sameWay = r() < 0.6, claims = r() < (works ? 0.99 : 0.9);
    return ${raw(PASS[p.grader])};
  }));
}
const share = marks => mean(marks.map(m => mean(m.map(x => x ? 1 : 0))));
const old = test(false, ${p.seed}), fresh = test(true, ${p.seed});
show("Old version passes", pct(share(old)));
show("New version passes", pct(share(fresh)));
show("New version passes every run", pct(mean(fresh.map(m => m.every(Boolean) ? 1 : 0))));
`,
};
