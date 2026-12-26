/** The running example of the course on operations: an app that delivers food and predicts how long it takes. Everything here is simulated, then measured. */
import { clamp, dataset, flatten, makeNet, mean, normal, optInit, polyfit, polyval, predict, range, rng, sigmoid, std, sum, trainEpoch, type Vec } from "./ml.ts";

/* ------------------------------------------------- DataOps: is today's data fit for use? */
export const BATCHES = { none: "Nothing", missing: "Distances missing", units: "Metres instead of km", double: "Rows sent twice", stale: "Yesterday's file again", subtle: "A slightly different map" } as const;
export type Batch = keyof typeof BATCHES;
export interface Order { id: number; km: number | null; minutes: number }
const timeFor = (km: number) => 12 + 4 * km;
function ordersOf(day: number, fault: Batch): Order[] {
  const r = rng(day * 131 + 7);
  const rows: Order[] = range(300 + Math.round(normal(r) * 15)).map((i) => { const km = Math.exp(normal(r, 1.1, 0.45)); return { id: day * 1000 + i, km: r() < 0.02 ? null : km, minutes: timeFor(km) + normal(r, 0, 3) }; });
  if (fault === "missing") return rows.map((o) => (r() < 0.3 ? { ...o, km: null } : o));
  if (fault === "units") return rows.map((o) => (o.km && r() < 0.15 ? { ...o, km: o.km * 1000 } : o));
  if (fault === "double") return [...rows, ...rows.slice(0, 90)];
  if (fault === "subtle") return rows.map((o) => (o.km ? { ...o, km: o.km * 1.1 } : o));
  return rows;
}
const measure = (rows: Order[]) => ({ missing: mean(rows.map((o) => +(o.km === null))), km: mean(rows.flatMap((o) => o.km ?? [])), rows: rows.length });
export interface Check { name: string; value: string; ok: boolean }
const past = range(30).map((d) => measure(ordersOf(d + 1, "none")));
const usual = (k: "missing" | "km" | "rows") => { const v = past.map((x) => x[k]); return { mid: mean(v), sd: std(v) }; };
const USUAL = { missing: usual("missing"), km: usual("km"), rows: usual("rows") };
/** Three fixed rules, and three comparisons with the last thirty days that allow `tol` standard deviations. */
export function checkBatch(rows: Order[], hoursOld: number, tol: number): Check[] {
  const m = measure(rows);
  const near = (k: "missing" | "km" | "rows") => Math.abs(m[k] - USUAL[k].mid) <= tol * USUAL[k].sd;
  const far = Math.max(...rows.map((o) => o.km ?? 0));
  const twice = rows.length - new Set(rows.map((o) => o.id)).size;
  return [
    { name: "Newest row is younger than 6 h", value: `${hoursOld} h`, ok: hoursOld < 6 },
    { name: "Every order appears once", value: `${twice} twice`, ok: twice === 0 },
    { name: "No distance above 50 km", value: `${far.toFixed(0)} km`, ok: far <= 50 },
    { name: "As many rows as usual", value: String(m.rows), ok: near("rows") },
    { name: "As few gaps as usual", value: `${(100 * m.missing).toFixed(1)}%`, ok: near("missing") },
    { name: "Mean distance as usual", value: `${m.km.toFixed(2)} km`, ok: near("km") },
  ];
}
/** The error, in minutes, of an app that learns the usual time per order from this file. */
export function harm(rows: Order[]): number {
  const got = rows.map((o) => ({ x: o.km ?? 0, y: o.minutes }));
  const [b, w] = polyfit(got.map((o) => o.x), got.map((o) => o.y), 1);
  const km = range(200).map((i) => 0.8 + i * 0.045);
  return mean(km.map((x) => Math.abs(b + w * x - timeFor(x))));
}
export function morning(fault: Batch, tol: number, gate: boolean) {
  const rows = ordersOf(200, fault);
  const checks = checkBatch(rows, fault === "stale" ? 26 : 2, tol);
  const failed = checks.filter((c) => !c.ok).length;
  const falseAlarms = range(60).filter((d) => checkBatch(ordersOf(d + 40, "none"), 2, tol).some((c) => !c.ok)).length;
  return { rows, checks, failed, falseAlarms, held: gate && failed > 0, off: harm(gate && failed ? ordersOf(199, "none") : rows) };
}

/* ------------------------------------------------- DataOps: a chain of jobs at night */
export const JOBS = [["Fetch", 20], ["Clean", 15], ["Join", 30], ["Train", 60], ["Publish", 10]] as const;
export interface Try { job: number; from: number; to: number; ok: boolean }
/** One night. A job that fails has already written half of its rows. If it adds instead of replacing, the next try writes them again. */
export function night(p: { fail: number; retries: number; replace: boolean }, seed: number) {
  const r = rng(seed * 977 + 5);
  const tries: Try[] = [];
  let [t, twice] = [0, 0];
  for (let job = 0; job < JOBS.length; job++) {
    for (let k = 0; ; k++) {
      const ok = r() >= p.fail;
      const to = t + JOBS[job][1] * (ok ? 1 : 0.5);
      tries.push({ job, from: t, to, ok });
      t = to;
      if (ok) break;
      if (k === p.retries) return { tries, done: false, end: t, twice };
      if (!p.replace) twice += 500;
      t += 5 * 2 ** k;
    }
  }
  return { tries, done: true, end: t, twice };
}
export function nights(p: { fail: number; retries: number; replace: boolean }, n = 400) {
  const all = range(n).map((i) => night(p, i + 1));
  const done = all.filter((x) => x.done);
  return { done: done.length / n, onTime: all.filter((x) => x.done && x.end <= 240).length / n, twice: mean(all.map((x) => x.twice)) };
}

/* ------------------------------------------------- DataOps: the same feature in training and in service */
interface Ride { shop: number; day: number; late: number; load: number }
const RIDES: Ride[] = (() => {
  const r = rng(41);
  const shops = range(260).map(() => normal(r, -0.7, 1));
  return range(2600).map((i) => { const shop = Math.floor(r() * shops.length); const load = normal(r); return { shop, day: i / 26, load, late: +(r() < sigmoid(shops[shop] + 0.7 * load)) }; });
})();
/** The share of late orders of a shop, pulled towards the usual 35% while there are few. */
const share = (late: number, n: number) => (late + 0.35 * 2) / (n + 2);
const upTo = (o: Ride, until: number) => { const h = RIDES.filter((x) => x.shop === o.shop && x.day < until); return share(sum(h.map((x) => x.late)), h.length); };
const asKnownToday = (o: Ride) => upTo(o, 70);
const THEN = RIDES.map((o) => upTo(o, o.day));
const LATER = RIDES.map(asKnownToday);
const STALE = RIDES.map((o) => upTo(o, o.day - 30));
export type Join = "then" | "today";
export type Service = "same" | "percent" | "stale";
/** Trains on days 10 to 70, tests in the notebook on a part of those, and then serves days 70 to 100. */
export function serveFeature(join: Join, service: Service) {
  const col = join === "then" ? THEN : LATER;
  const old = range(RIDES.length).filter((i) => RIDES[i].day >= 10 && RIDES[i].day < 70);
  const [fit, test] = [old.filter((i) => i % 4), old.filter((i) => i % 4 === 0)];
  let [a, b, c] = [0, 0, 0];
  for (let s = 0; s < 500; s++) {
    let [da, db, dc] = [0, 0, 0];
    for (const i of fit) { const e = sigmoid(a * (col[i] - 0.35) * 5 + b * RIDES[i].load + c) - RIDES[i].late; da += e * (col[i] - 0.35) * 5; db += e * RIDES[i].load; dc += e; }
    a -= da / fit.length; b -= db / fit.length; c -= dc / fit.length;
  }
  const right = (idx: number[], f: (i: number) => number) => mean(idx.map((i) => +(sigmoid(a * (f(i) - 0.35) * 5 + b * RIDES[i].load + c) >= 0.5 === !!RIDES[i].late)));
  const live = range(RIDES.length).filter((i) => RIDES[i].day >= 70);
  return { offline: right(test, (i) => col[i]), live: right(live, (i) => (service === "percent" ? 100 * THEN[i] : service === "stale" ? STALE[i] : THEN[i])), always: mean(live.map((i) => 1 - RIDES[i].late)), weight: a };
}
/** One shop's orders, with the feature as it was and as it looks today. */
export const shopStory = (shop: number) => RIDES.map((o, i) => ({ ...o, then: THEN[i], today: LATER[i] })).filter((o) => o.shop === shop && o.day < 70);

/* ------------------------------------------------- MLOps: can somebody else repeat it? */
const EXAM = dataset("moons", 400, 0.22, 900);
function trainOne(data: number, bend: boolean, lr: number, seed: number) {
  const net = makeNet([2, 6, 1], bend ? "tanh" : "relu", seed);
  const s = optInit(flatten(net).length);
  const pts = dataset("moons", 60, 0.22, data).map((q) => ({ x: [q.x, q.y], y: q.c }));
  const r = rng(seed);
  for (let e = 0; e < 25; e++) trainEpoch(net, s, pts, { opt: "adam", lr }, r);
  let h = 2166136261;
  for (const w of flatten(net)) for (const ch of w.toFixed(9)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return { mark: h.toString(16).padStart(8, "0"), right: mean(EXAM.map((q) => +(predict(net, [q.x, q.y]) >= 0.5 === !!q.c))) };
}
export interface Noted { data: boolean; code: boolean; settings: boolean; seed: boolean }
/** Twelve colleagues train “the same” model. What was not written down, they have to guess. */
export function repeats(w: Noted) {
  const r = rng(77);
  return range(12).map(() => {
    const [d, c, s, z] = [r(), r(), r(), r()];
    return trainOne(w.data ? 3 : 10 + Math.floor(d * 50), w.code || c < 0.5, w.settings ? 0.05 : [0.003, 0.01, 0.05, 0.2][Math.floor(s * 4)], w.seed ? 1 : 1 + Math.floor(z * 1000));
  });
}
export const ORIGINAL = trainOne(3, true, 0.05, 1);

/* ------------------------------------------------- MLOps: which model may go out? */
export interface Candidate { gain: number; night: number; seen: number; seenNight: number; out: boolean }
/** 400 new models against one that gets 80% right. Some are better on average and much worse at night, which is 8% of all orders. */
export function gate(p: { n: number; bar: number; slice: boolean }): Candidate[] {
  const r = rng(23);
  const noise = (n: number) => Math.sqrt((2 * 0.8 * 0.2) / n) * 100;
  return range(400).map(() => {
    const broken = r() < 0.12;
    const gain = normal(r, 0, 2);
    const at = broken ? -20 : gain;
    const [seen, seenNight] = [gain + normal(r) * noise(p.n), at + normal(r) * noise(p.n * 0.08)];
    return { gain, night: at, seen, seenNight, out: seen >= p.bar && (!p.slice || seenNight > -10) };
  });
}

/* ------------------------------------------------- MLOps: let it out slowly */
/** 100 orders a minute. The old version fails for 2%. After every minute, both groups are compared. */
export function canary(p: { share: number; fails: number; strict: number }, seed: number) {
  const r = rng(seed * 31 + 3);
  const draw = (n: number, q: number) => sum(range(n).map(() => +(r() < q)));
  const few = Math.max(1, Math.round(100 * p.share));
  const rows: { old: number; fresh: number; z: number }[] = [];
  let [a, b, extra] = [0, 0, 0];
  for (let t = 1; t <= 120; t++) {
    a += draw(100 - few, 0.02);
    b += draw(few, p.fails);
    extra += few * Math.max(0, p.fails - 0.02);
    const [na, nb] = [t * (100 - few), t * few];
    const both = (a + b) / (na + nb);
    const z = nb >= 20 ? (b / nb - a / na) / (Math.sqrt(both * (1 - both) * (1 / na + 1 / nb)) || 1) : 0;
    rows.push({ old: a / na, fresh: b / nb, z });
    if (z > p.strict) return { rows, stopped: t, hurt: extra };
  }
  return { rows, stopped: 0, hurt: extra };
}
/** The same release a hundred times over, because one run may be luck. */
export function canaries(p: { share: number; fails: number; strict: number }) {
  const all = range(100).map((i) => canary(p, i + 1));
  const caught = all.filter((x) => x.stopped);
  const mid = (v: Vec) => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)] ?? 0;
  return { caught: caught.length, minutes: mid(caught.map((x) => x.stopped)), hurt: mean(all.map((x) => x.hurt)) };
}

/* ------------------------------------------------- MLOps: the world moves on */
export type Move = "inputs" | "rule" | "both" | "none";
export type Policy = "never" | "calendar" | "inputs" | "error";
const WEEKS = 40;
/** How far two sets of numbers differ, by the share that falls into each tenth of the first. */
export function psi(before: Vec, now: Vec): number {
  const s = [...before].sort((a, b) => a - b);
  const cuts = range(9).map((i) => s[Math.floor(((i + 1) * s.length) / 10)]);
  const parts = (v: Vec) => { const n = new Array(10).fill(0.5); for (const x of v) n[cuts.filter((c) => x > c).length]++; return n.map((k) => k / (v.length + 5)); };
  const [p, q] = [parts(before), parts(now)];
  return sum(p.map((x, i) => (q[i] - x) * Math.log(q[i] / x)));
}
export function drift(p: { move: Move; speed: number; policy: Policy; delay: number }) {
  const r = rng(12);
  const weeks = range(WEEKS + 8).map((i) => {
    const k = clamp((i - 14) / 14, 0, 1) * p.speed;
    const far = p.move === "inputs" || p.move === "both" ? k : 0;
    const slow = p.move === "rule" || p.move === "both" ? k : 0;
    return range(150).map(() => { const km = Math.max(0.3, normal(r, 3 + 3 * far, 1)); return { km, min: 10 + 0.9 * km * km * 0.5 + 2 * km * (1 + 0.9 * slow) + normal(r, 0, 2) }; });
  });
  const learn = (to: number) => { const d = weeks.slice(Math.max(0, to - 4), to).flat(); return { w: polyfit(d.map((o) => o.km), d.map((o) => o.min), 1), seen: d.map((o) => o.km) }; };
  let model = learn(8);
  let since = 0;
  const [error, moved, retrained]: [Vec, Vec, number[]] = [[], [], []];
  for (let t = 8; t < WEEKS + 8; t++) {
    const miss = (at: number) => mean(weeks[at].map((o) => Math.abs(polyval(model.w, o.km) - o.min)));
    error.push(miss(t));
    moved.push(psi(model.seen, weeks[t].map((o) => o.km)));
    since++;
    const known = t - p.delay;
    const alarm = p.policy === "calendar" ? since >= 8 : p.policy === "inputs" ? moved.at(-1)! > 0.2 : p.policy === "error" && since > p.delay && miss(known) > 2.4;
    if (alarm) { model = learn(known + 1); since = 0; retrained.push(t - 8); }
  }
  return { error, moved, retrained, after: mean(error.slice(14)) };
}

/* ------------------------------------------------- LLMOps: a prompt is code */
export const TOPICS = ["Opening hours", "Where is my order?", "Allergies", "Refunds", "Complaints"] as const;
export const PROMPTS = { old: "Version 1", brief: "“Answer briefly”", rule: "“Answer briefly, but always name the rule and the deadline”" } as const;
export type Prompt = keyof typeof PROMPTS;
const PASS: Record<Prompt, Vec> = { old: [0.92, 0.8, 0.86, 0.88, 0.7], brief: [0.99, 0.95, 0.84, 0.5, 0.86], rule: [0.98, 0.93, 0.88, 0.93, 0.85] };
export interface Item { topic: number; before: boolean; after: boolean }
/** The same questions to both versions. A judge who errs flips some verdicts. */
export function askBoth(p: { prompt: Prompt; n: number; judge: number }) {
  const r = rng(8);
  const items = range(p.n).map((i): Item => {
    const topic = i % TOPICS.length;
    const [hard, own, j1, j2] = [r(), r(), r(), r()];
    const good = (v: Prompt, luck: number) => (0.75 * hard + 0.25 * luck < PASS[v][topic]);
    return { topic, before: good("old", own) !== j1 < p.judge, after: good(p.prompt, own) !== j2 < p.judge };
  });
  const won = items.filter((x) => !x.before && x.after).length;
  const lost = items.filter((x) => x.before && !x.after).length;
  /** If both were equally good, how often would the split be this uneven by luck? */
  let tail = 0;
  const m = won + lost;
  let c = 0.5 ** m;
  for (let k = 0; k <= m; k++) { if (Math.abs(k - m / 2) >= Math.abs(won - m / 2) - 1e-9) tail += c; c = (c * (m - k)) / (k + 1); }
  const by = TOPICS.map((_, t) => { const v = items.filter((x) => x.topic === t); return { before: mean(v.map((x) => +x.before)), after: mean(v.map((x) => +x.after)) }; });
  return { items, won, lost, luck: m ? Math.min(1, tail) : 1, before: mean(items.map((x) => +x.before)), after: mean(items.map((x) => +x.after)), by };
}

/* ------------------------------------------------- LLMOps: where the money goes */
/** Dollars per million tokens. Invented, but in the proportions that are usual. */
export const PRICE = { in: 3, out: 15, cached: 0.3, small: 0.1 };
export function bill(p: { docs: number; steps: number; answer: number; cache: boolean; small: number }) {
  const r = rng(6);
  const part = { fixed: 0, docs: 0, history: 0, out: 0 };
  let [good, toSmall, wait] = [0, 0, 0];
  const n = 2000;
  for (let i = 0; i < n; i++) {
    const hard = r();
    const small = clamp(hard + normal(r, 0, 0.12), 0, 1) < p.small;
    const k = small ? PRICE.small : 1;
    toSmall += +small;
    good += +(r() < (small ? (hard < 0.55 ? 0.95 : 0.45) : 0.95));
    for (let s = 0; s < p.steps; s++) {
      const again = p.cache ? PRICE.cached : PRICE.in;
      part.fixed += 1500 * again * k;
      part.docs += p.docs * 400 * (s ? again : PRICE.in) * k;
      part.history += s * (p.answer + 300) * again * k;
      part.out += p.answer * PRICE.out * k;
      wait += 0.4 + p.answer / (small ? 160 : 70);
    }
  }
  const each = (v: number) => v / 1e6 / n;
  const parts = { fixed: each(part.fixed), docs: each(part.docs), history: each(part.history), out: each(part.out) };
  return { parts, each: sum(Object.values(parts)), good: good / n, toSmall: toSmall / n, wait: wait / n };
}

/* ------------------------------------------------- LLMOps: several nets */
export type Rights = "all" | "own" | "none";
const MAIL = (() => { const r = rng(15); return range(2000).map((i) => { const attack = i < 100; return { attack, first: clamp(normal(r, attack ? 0.66 : 0.25, 0.16), 0, 1), second: clamp(normal(r, attack ? 0.7 : 0.22, 0.18), 0, 1) }; }); })();
/** 100 attacks among 2,000 messages. The first net looks at the question, the second at the answer. */
export function guard(p: { strict: number; second: boolean; rights: Rights }) {
  const stops = (m: (typeof MAIL)[number]) => m.first > 1 - p.strict || (p.second && m.second > 0.6);
  const through = MAIL.filter((m) => m.attack && !stops(m)).length;
  const blocked = MAIL.filter((m) => !m.attack && stops(m)).length;
  return { mail: MAIL, through, blocked: blocked / 1900, leaked: through * { all: 5000, own: 1, none: 0 }[p.rights] };
}

/* ------------------------------------------------- AIOps: what is unusual? */
export const HOURS = 24 * 14;
export const INCIDENTS = [{ at: 24 * 8 + 3, long: 5, add: 28, name: "night" }, { at: 24 * 10 + 13, long: 5, add: -45, name: "noon" }, { at: 24 * 11 + 19, long: 5, add: 50, name: "evening" }, { at: 24 * 13 + 1, long: 8, add: 20, name: "slow" }];
const day = (h: number) => 60 + 40 * Math.sin(((h % 24) - 9) / 24 * 2 * Math.PI) + 12 * Math.exp(-(((h % 24) - 12.5) ** 2) / 3);
/** Orders per minute, hour by hour, for two weeks. */
export const TRAFFIC: Vec = (() => { const r = rng(5); return range(HOURS).map((h) => { const x = INCIDENTS.find((q) => h >= q.at && h < q.at + q.long); return Math.max(0, day(h) + normal(r, 0, 5) + (x ? x.add * (x.name === "slow" ? Math.min(1, (h - x.at + 1) / 4) : 1) : 0)); }); })();
export type Method = "fixed" | "recent" | "same-hour";
export function watch(p: { method: Method; k: number; row: number }) {
  const all = TRAFFIC.slice(0, 24 * 7);
  const band = TRAFFIC.map((_, h): [number, number] => {
    const base = p.method === "fixed" ? all : p.method === "recent" ? TRAFFIC.slice(Math.max(0, h - 12), Math.max(1, h)) : range(7).map((d) => TRAFFIC[h - 24 * (d + 1)]).filter((v) => v !== undefined);
    // Seven values say little about their spread, so all hours of the week are used for it.
    const sd = p.method === "same-hour" ? SPREAD : std(base) || 1;
    const mid = p.method === "same-hour" ? [...base].sort((a, b) => a - b)[Math.floor(base.length / 2)] ?? 0 : mean(base);
    return [mid - p.k * sd, mid + p.k * sd];
  });
  let run = 0;
  const alarms: number[] = [];
  for (let h = 24 * 7; h < HOURS; h++) { run = TRAFFIC[h] < band[h][0] || TRAFFIC[h] > band[h][1] ? run + 1 : 0; if (run >= p.row) alarms.push(h); }
  const inside = (h: number) => INCIDENTS.find((q) => h >= q.at && h < q.at + q.long + 1);
  const found = INCIDENTS.flatMap((q) => { const a = alarms.find((h) => inside(h) === q); return a === undefined ? [] : [a - q.at + 1]; });
  // Alarms in a row are one message.
  const calls = alarms.filter((h) => !inside(h) && !alarms.includes(h - 1)).length;
  return { band, alarms, found: found.length, after: found.length ? mean(found) : 0, false: calls };
}
const SPREAD = (() => { const week = range(24).map((h) => range(7).map((d) => TRAFFIC[d * 24 + h])); return Math.sqrt(mean(week.map((v) => std(v) ** 2)) * 7 / 6); })();

/* ------------------------------------------------- AIOps: many alerts, one cause */
/** Service → what it calls. */
export const CALLS: Record<string, string[]> = { app: ["orders", "chat"], orders: ["prices", "payments", "database"], chat: ["model", "search"], prices: ["features", "model"], payments: ["bank"], search: ["database"], features: ["database"], model: [], database: [], bank: [] };
export const PLACE: Record<string, [number, number]> = { app: [50, 8], orders: [28, 34], chat: [74, 34], prices: [32, 62], payments: [9, 62], search: [58, 62], model: [86, 90], features: [38, 90], database: [62, 90], bank: [10, 90] };
export interface Alert { at: number; who: string }
/** What is really broken. The same service chosen twice is still one cause. */
export const rootsOf = (cause: string, second: string) => [...new Set([cause, second])].filter((s) => s !== "none");
export function storm(cause: string, second: string, seed = 4): Alert[] {
  const r = rng(seed);
  const out: Alert[] = [];
  const spread = (root: string, start: number) => {
    const from = new Map([[root, start]]);
    for (const s of from.keys()) for (const c of Object.keys(CALLS)) if (CALLS[c].includes(s) && !from.has(c)) from.set(c, from.get(s)! + 0.5 + r() * 2);
    // Those close to the customer shout loudest, and a slow root may speak up late.
    for (const [who, t] of from) for (let i = 0; i < (who === root ? 5 : 6 + Math.floor(r() * 14)); i++) out.push({ at: t + (who === root ? 2.5 : 0) + r() * 9, who });
  };
  rootsOf(cause, second).forEach((root, i) => spread(root, 2 + 3 * i));
  return out.sort((a, b) => a.at - b.at);
}
/** Alerts to messages: by time only, or along the map of who calls whom. */
export function triage(alerts: Alert[], how: "each" | "time" | "map") {
  const count = new Map<string, number>();
  for (const a of alerts) count.set(a.who, (count.get(a.who) ?? 0) + 1);
  const ill = [...count.keys()];
  if (!ill.length) return { messages: 0, suspects: [] as string[], count };
  if (how === "map") { const roots = ill.filter((s) => !CALLS[s].some((c) => count.has(c))); return { messages: roots.length, suspects: roots, count }; }
  const loudest = ill.reduce((a, b) => (count.get(b)! > count.get(a)! ? b : a));
  let gaps = 1;
  for (let i = 1; i < alerts.length; i++) if (alerts[i].at - alerts[i - 1].at > 5) gaps++;
  return { messages: how === "each" ? alerts.length : gaps, suspects: [loudest], count };
}

/* ------------------------------------------------- The operations room: seven causes, seven screens */
export const CAUSES = {
  feed: "A supplier sends metres instead of kilometres", moved: "Guests order from further away", skew: "The app works out a feature differently", release: "The new model fails at night",
  prompt: "The new prompt broke the refunds", loop: "The assistant runs in circles", database: "The database is overloaded",
} as const;
export type Cause = keyof typeof CAUSES;
export const CURES: Record<Cause, string> = {
  feed: "Hold the file back, use yesterday's, and call the supplier.", moved: "Train again on the latest weeks.", skew: "Let training and app use the same code.", release: "Go back to the version before, then add a test for the night.",
  prompt: "Go back to the prompt before, then add these questions to the test set.", loop: "Limit the steps per question, then find out why the tool gives no answer.", database: "Relieve the database first. The other alarms end by themselves.",
};
export const SCREENS = { checks: "Data checks", inputs: "Shift of the inputs", feature: "Feature: training and app", releases: "Model releases", golden: "Prompt tests", traces: "Traces and cost", map: "Service map" } as const;
export type Screen = keyof typeof SCREENS;
export function look(cause: Cause, screen: Screen): string {
  const is = (...c: Cause[]) => c.includes(cause);
  switch (screen) {
    case "checks": return is("feed") ? "range(distance_km)   FAIL   largest value 8118\nfreshness            ok     2 h\nrow count            ok     312" : is("database") ? "range(distance_km)   ok     largest value 14\nfreshness            FAIL   newest row 9 h old\nrow count            FAIL   41" : "range(distance_km)   ok     largest value 14\nfreshness            ok     2 h\nrow count            ok     312";
    case "inputs": return is("feed", "moved") ? "PSI distance_km   0.61   far above 0.2\nPSI hour          0.03" : "PSI distance_km   0.04\nPSI hour          0.03";
    case "feature": return is("skew") ? "shop_late_share   training 0.34   app 34.1\nload              training 0.02   app 0.03" : is("database") ? "shop_late_share   training 0.34   app 0.35 (9 h old)\nload              training 0.02   app 0.03" : "shop_late_share   training 0.34   app 0.35\nload              training 0.02   app 0.03";
    case "releases": return is("release") ? "14:10  eta-model 58 → 59   all users\n       day    81% right → 83%\n       night  79% right → 60%" : is("feed", "moved", "skew") ? "14:10  eta-model 58 → 59   all users\n       day    81% right → 66%\n       night  79% right → 64%" : "14:10  eta-model 58 → 59   all users\n       day    81% right → 83%\n       night  79% right → 81%";
    case "golden": return is("prompt") ? "prompt 12 → 13   189 of 200 pass (before: 187)\nrefunds          19 of 40 pass (before: 37)" : "prompt 12 → 13   193 of 200 pass (before: 187)\nrefunds          38 of 40 pass (before: 37)";
    case "traces": return is("loop") ? "steps per question   23   (usual: 4)\ncost per question    0.61 (usual: 0.03)\nlast tool result     “no such order”, 19 times" : is("database") ? "steps per question   4    (usual: 4)\ncost per question    0.03 (usual: 0.03)\ntool find_order      31 s (usual: 0.2 s)" : "steps per question   4    (usual: 4)\ncost per question    0.03 (usual: 0.03)\ntool find_order      0.2 s (usual: 0.2 s)";
    case "map": return is("database") ? "database   5 alarms    calls nothing\nfeatures   9 alarms    calls database\nsearch     11 alarms   calls database\norders     17 alarms   calls database" : "no alarms";
  }
}
export const causesLeft = (cause: Cause, seen: Screen[]): Cause[] => (Object.keys(CAUSES) as Cause[]).filter((c) => seen.every((s) => look(c, s) === look(cause, s)));
export const shiftOf = (n: number): Cause => { const all = Object.keys(CAUSES) as Cause[]; return all[Math.floor(rng(n * 6151 + 29)() * all.length)]; };
