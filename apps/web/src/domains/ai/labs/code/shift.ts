import { js, raw, type Code } from "../../../../labs/kit/program.ts";

/** Programs behind the newer benches of the course on operations. Those of its first edition are in networks.ts and engineering.ts. */
export const shift: Record<string, Code> = {
  "label-agreement": (p) => js`
// The table: what Asha said (rows), what Ben said (columns).
const { table } = twoPeople({ n: ${p.n}, common: ${p.common}, clear: ${p.clear} }, ${p.seed});
const n = sum(table.flat());
const same = sum(table.map((row, i) => row[i])) / n;

// Luck: each label as often as both use it, drawn by lot.
const asha = table.map(row => sum(row) / n);
const ben = table.map((_, i) => sum(table.map(row => row[i])) / n);
const luck = sum(asha.map((a, i) => a * ben[i]));

show("They agree", pct(same));
show("Agreement by luck alone", pct(luck));
show("Kappa", fmt((same - luck) / (1 - luck), 2));
`,
  "column-storage": (p) => js`
const need = LOOKUPS[${p.ask}].need, columns = ${p.columns}, folders = ${p.folders};
const one = ${p.ask} === "one";
const days = folders ? LOOKUPS[${p.ask}].days : 100, rows = 1e6;       // a million orders a day
const row = sum(FIELDS.map(f => f.bytes));

const bytes = columns
  ? (one ? 1e5 : days * rows) * sum(need.map(i => FIELDS[i].bytes * FIELDS[i].packed))   // only the columns asked for
  : (one ? 1 : days * rows) * row;                                                      // always whole rows
show("Read from the disk", bytes >= 1e9 ? fmt(bytes / 1e9, 1) + " GB" : bytes >= 1e6 ? fmt(bytes / 1e6, 0) + " MB" : fmt(bytes, 0) + " bytes");

const names = ["Pune", "Pune", "Pune", "Delhi", "Delhi"];
show("Packed column", runs(names).map(([n, v]) => n + " × " + v).join(", "));
`,
  "event-logs": (p) => js`
const r = rng(${p.seed}), n = 200, counted = range(n).map(() => 0);
let place = 0;                                   // the note: how far have I read?
while (place < n) {
  const end = Math.min(n, place + ${p.batch});
  const crash = r() < ${p.crash};
  const upTo = crash ? place + Math.floor(r() * (end - place)) : (r(), end);
  ${raw({ before: `const start = place;
  place = end;                                   // note first ...
  for (let i = start; i < upTo; i++) counted[i]++;   // ... then work`, after: `for (let i = place; i < upTo; i++) counted[i]++;   // work first ...
  if (!crash) place = end;                       // ... then note`, together: `if (crash) continue;                           // nothing was saved
  for (let i = place; i < end; i++) counted[i]++;
  place = end;                                   // saved in the same step` }[p.commit as string]!)}
}
show("Orders counted", sum(counted));
show("Never counted", counted.filter(c => c === 0).length);
show("Counted again", sum(counted.map(c => Math.max(0, c - 1))));

let queue = 0, longest = 0;
for (let minute = 0; minute < 60; minute++) {
  const come = minute >= 10 && minute < 30 ? 900 : 300;
  queue = Math.max(0, queue + come - 250 * Math.min(${p.readers}, 3));   // one part, one reader
  longest = Math.max(longest, queue);
}
show("Longest queue", fmt(longest, 0));
`,
  "ci-cd": (p) => js`
const order = ${{ cheap: [0, 1, 2, 3, 4], dear: [4, 3, 2, 1, 0], last: [4] }[p.line as string]!};
const chance = [0.1, 0.15, 0.1, 0.1, 0.1];       // of each kind of fault in a change
const r = rng(11), heard = [];
let minutes = 0, escaped = 0;
for (let change = 0; change < 400; change++) {
  const faults = chance.map(p => r() < p);
  let t = 0, stopped = false;
  for (const s of order) {
    t += STAGES[s].minutes;
    if (faults[s]) { stopped = true; break; }     // stop at the first failure
  }
  minutes += t;
  if (stopped) heard.push(t);
  else if (faults.some(Boolean)) escaped++;
}
const m = mean(heard);
show("Until the author hears of a fault", m < 60 ? fmt(m, 0) + " min" : fmt(m / 60, 1) + " h");
show("Computer time per change", fmt(minutes / 60 / 400, 1) + " h");
show("Released with a fault", pct(escaped / 400));
`,
  "ab-testing": (p) => js`
const { line, stop } = abTest({ lift: ${p.lift}, perDay: ${p.perDay}, days: ${p.days}, peek: ${p.peek} }, ${p.seed});
const n = stop * ${p.perDay};                      // guests in each group
// Orders in both groups, worked back from the test:
const { diff, lo, hi } = line[line.length - 1];
show("Difference measured", fmt(100 * diff, 1) + " points");
show("95% range", fmt(100 * lo, 1) + " to " + fmt(100 * hi, 1));
show("Days", stop);

// The range by hand, for 20% in A:
const se = Math.sqrt(0.2 * 0.8 / n + (0.2 + diff) * (0.8 - diff) / n);
show("About plus or minus", fmt(196 * se, 1) + " points");

const o = { lift: ${p.lift}, perDay: ${p.perDay}, days: ${p.days}, peek: ${p.peek} };
let better = 0, worse = 0;
for (let i = 0; i < 1000; i++) {
  const t = abTest(o, 1000 + i);
  if (t.sure && t.end.diff > 0) better++;
  if (t.sure && t.end.diff < 0) worse++;
}
show("Of 1,000 such tests, call B better", pct(better / 1000));
show("Call B worse", pct(worse / 1000));
`,
  "error-budgets": (p) => js`
const goal = ${p.goal}, perMinute = 100, minutes = 30 * 24 * 60;
const allowed = (1 - goal) * minutes * perMinute;
show("Errors allowed in 30 days", fmt(allowed, 0).replace(/\B(?=([0-9]{3})+$)/g, ","));

let used = 0, empty = -1;
for (let m = 0; m < minutes; m++) {
  let share = 0.0002;                            // a few errors are always there
  for (const f of FAULTY[${p.month}]) if (m >= f.from && m < f.from + f.long) share += f.share;
  used += Math.min(1, share) * perMinute;
  if (empty < 0 && m % 60 === 59 && used > allowed - 0.001) empty = Math.floor(m / 1440) + 1;
}
show("Budget left", pct(1 - used / allowed));
show("Budget used up", empty < 0 ? "never" : "on day " + empty);
`,
  "feedback-loops": (p) => js`
// One app, 200 days. It shows 3 of 12 restaurants a day and learns only from those.
const r = rng(${p.seed}), quality = range(12).map(i => 0.35 + 0.045 * (i * 5 % 12));
const good = range(12).map(() => 0), seen = range(12).map(() => 0);
const serve = i => { seen[i]++; good[i] += r() < quality[i] ? 1 : 0; };
for (const i of range(12)) { serve(i); serve(i); }

for (let day = 0; day < 200; day++) {
  if (${p.improve} && day === 40) quality[0] = 0.95;                  // a new cook
  const believed = i => (good[i] + 1) / (seen[i] + 2);
  const list = range(12).map(i => [i, believed(i)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const today = [];
  for (let k = 0; k < 3; k++) {
    const place = r() < ${p.chance} ? Math.floor(r() * list.length) : 0;   // by lot, or the best
    today.push(...list.splice(place, 1));
  }
  for (const i of today) for (let guest = 0; guest < 4; guest++) serve(i);
}
range(12).forEach(i => show("Restaurant " + (i + 1), "true " + pct(quality[i]) + ", believed " + pct((good[i] + 1) / (seen[i] + 2)) + ", shown on " + (seen[i] - 2) / 4 + " days"));
`,
  "llm-tracing": (p) => js`
const steps = traceOf(${p.visit}, ${p.fix}).slice(1);        // the first line is the whole question
for (const s of steps) show(s.name, fmt(s.to - s.from, 1) + " s" + (s.tokens ? ", " + s.tokens + " tokens" : "") + (s.note ? ", " + s.note : ""));

show("Time", fmt(steps[steps.length - 1].to, 1) + " s");
show("Tokens", sum(steps.map(s => s.tokens)).toLocaleString("en"));
show("Cost", fmt(sum(steps.map(s => s.cents)), 1) + " cents");
show("Steps", steps.length);

const slowest = [...steps].sort((a, b) => (b.to - b.from) - (a.to - a.from))[0];
show("Slowest step", slowest.name);
`,
  "prompt-injection": (p) => js`
const there = ${p.where} !== "none";
// How often a model follows a hidden order. These two numbers are assumptions.
let obeys = there ? (${p.where} === "page" ? 0.4 : 0.3) : 0;
if (${p.mark}) obeys *= 0.25;                    // marked as foreign: less often, never "never"

const sees = ${p.split} ? 0 : obeys;            // the reader has no way to reach addresses
const sent = ${p.confirm} ? sees * 0.1 : sees;  // a person overlooks one in ten
show("One attack succeeds", fmt(100 * sent, 1) + "%");
const any = 1 - (1 - sent) ** ${p.tries};
show("At least one of ${p.tries}", fmt(100 * any, any > 0.99 && any < 1 ? 1 : 0) + "%");
`,
  "capacity-planning": (p) => js`
const past = PEAKS.slice(-${p.past}), n = past.length, first = 60 - n;
const middle = (n - 1) / 2, usual = mean(past);
const growth = sum(past.map((v, i) => (i - middle) * (v - usual))) / sum(past.map((_, i) => (i - middle) ** 2));
const start = usual - growth * middle;
show("More orders each day", fmt(growth, 1));

// How far each day of the week usually lies above or below the line.
const day = range(7).map(k => mean(past.map((v, i) => [i, v / (start + growth * i)]).filter(([i]) => (i + first) % 7 === k).map(x => x[1])));
const forecast = d => (start + growth * (d - first)) * (${p.week} ? day[d % 7] : 1);

const room = ${p.servers} * 100 * (1 - ${p.spare});
const full = range(300).findIndex(d => forecast(60 + d) > room);
show("Forecast: full", full < 0 ? "not in sight" : full ? "in " + full + " days" : "already now");
`,
  "logs-and-traces": (p) => js`
const orders = hourOf(${p.fail}), r = rng(4);
const isBad = o => !o.ok || total(o) > 1000;
show("Orders that failed", orders.filter(o => !o.ok).length + " of 600");

// Keep the trace of every bad order, and of a few good ones.
const kept = orders.filter(o => isBad(o) || r() < ${p.keep});
show("Traces kept", kept.length + " of 600");
show("Bad orders among them", kept.filter(isBad).length + " of " + orders.filter(isBad).length);

// When: failures before and after minute 30
const share = list => mean(list.map(o => o.ok ? 0 : 1));
show("Failed before and after", pct(share(orders.filter(o => o.at < 30))) + ", " + pct(share(orders.filter(o => o.at >= 30))));
// Where: the slowest part, on average over the bad orders
for (const part of ["app", "menu", "chat", "payments"]) show(part, fmt(mean(orders.filter(isBad).map(o => o.ms[part])), 0) + " ms");
// Why: the lines they wrote
show("Most common line", orders.filter(o => o.log).at(-1).log);
`,
};
