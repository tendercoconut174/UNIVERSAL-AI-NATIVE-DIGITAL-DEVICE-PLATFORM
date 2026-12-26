/** Tables of data: reading CSV files, describing columns, and turning them into numbers a model can learn from. */
import { clamp, mean, normal, range, rng, shuffle, std, type Mat, type Vec } from "./ml.ts";

export interface Sheet { name: string; columns: string[]; rows: string[][] }
export const MAX_ROWS = 5000;

/** Reads a CSV file. Finds the separator by itself and understands quoted cells. */
export function parseCsv(text: string, name = "Your file"): Sheet {
  const head = text.replace(/^\uFEFF/, "");
  const first = head.slice(0, head.search(/\r?\n|$/));
  const sep = [",", ";", "\t"].map((s) => ({ s, n: first.split(s).length })).sort((a, b) => b.n - a.n)[0].s;
  const rows: string[][] = [[]];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < head.length; i++) {
    const c = head[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (head[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = ""; }
    else if (c === sep) { rows[rows.length - 1].push(cell.trim()); cell = ""; }
    else if (c === "\n") {
      rows[rows.length - 1].push(cell.trim());
      cell = "";
      rows.push([]);
    } else if (c !== "\r") cell += c;
  }
  rows[rows.length - 1].push(cell.trim());
  const full = rows.filter((r) => r.some(Boolean));
  if (full.length < 11) throw new Error("The file needs a line of column names and at least 10 rows.");
  const columns = full[0].map((c, i) => c || `column ${i + 1}`).map((c, i, all) => (all.indexOf(c) < i ? `${c} (${i + 1})` : c));
  if (columns.length < 2) throw new Error("The file needs at least two columns.");
  return { name, columns, rows: full.slice(1).map((r) => columns.map((_, i) => r[i] ?? "")) };
}

const EMPTY = new Set(["", "na", "n/a", "nan", "null", "none", "?"]);
export const missing = (v: string) => EMPTY.has(v.toLowerCase());
const asNumber = (v: string) => (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(v) ? Number(v) : NaN);

export interface Column { name: string; kind: "number" | "words" | "id"; missing: number; values: string[]; low: number; high: number; mid: number; spread: number; counts: { name: string; n: number }[] }
/** What a column holds. `counts` is a histogram for numbers and the most common entries for words. */
export function describe(s: Sheet, c: number): Column {
  const cells = s.rows.map((r) => r[c]);
  const there = cells.filter((v) => !missing(v));
  const nums = there.map(asNumber);
  const number = there.length > 0 && nums.every((v) => !Number.isNaN(v));
  const seen = new Map<string, number>();
  there.forEach((v) => seen.set(v, (seen.get(v) ?? 0) + 1));
  const values = [...seen].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map((v) => v[0]);
  const base = { name: s.columns[c], missing: cells.length - there.length, values };
  if (!number) return { ...base, kind: values.length > 30 && values.length > there.length * 0.5 ? "id" : "words", low: 0, high: 0, mid: 0, spread: 0, counts: values.slice(0, 8).map((name) => ({ name, n: seen.get(name)! })) };
  const [low, high] = [nums.reduce((a, b) => Math.min(a, b), Infinity), nums.reduce((a, b) => Math.max(a, b), -Infinity)];
  const bins = range(10).map(() => 0);
  nums.forEach((v) => { bins[clamp(Math.floor(((v - low) / (high - low || 1)) * 10), 0, 9)]++; });
  const running = values.length === there.length && there.length > 20 && nums.every((v, i) => i === 0 || v - nums[i - 1] === 1);
  return { ...base, kind: running ? "id" : "number", low, high, mid: mean(nums), spread: std(nums), counts: bins.map((n, i) => ({ name: String(+(low + ((high - low) * i) / 10).toPrecision(3)), n })) };
}

/** How a column becomes numbers. The averages come from the training rows only, so that nothing about the test rows leaks in. */
export type Recipe = { from: string } & ({ kind: "number"; mid: number; spread: number } | { kind: "words"; values: string[] });
export interface Task { kind: "class" | "number"; target: string; classes: string[]; mid: number; spread: number }
export interface Ready { recipe: Recipe[]; names: string[]; task: Task; X: Mat; Y: Vec; rows: { train: number[]; check: number[]; test: number[] } }

export const encodeRow = (recipe: Recipe[], get: (column: string) => string): Vec =>
  recipe.flatMap((q) => { const v = get(q.from); return q.kind === "number" ? [missing(v) || Number.isNaN(asNumber(v)) ? 0 : (asNumber(v) - q.mid) / q.spread] : q.values.map((w) => +(w === v)); });

/** Splits the rows 70 / 15 / 15 and turns every column into numbers. */
export function prepare(s: Sheet, target: string, leaveOut: string[], seed: number): Ready {
  const t = s.columns.indexOf(target);
  const goal = describe(s, t);
  const kind = goal.kind === "number" && goal.values.length > 10 ? "number" : "class";
  if (kind === "class" && (goal.values.length < 2 || goal.values.length > 12)) throw new Error(goal.values.length < 2 ? `“${target}” always has the same value, so there is nothing to predict.` : `“${target}” has ${goal.values.length} different entries. Choose a column with at most 12, or one with numbers.`);
  const usable = shuffle(range(s.rows.length).filter((i) => !missing(s.rows[i][t])), rng(seed)).slice(0, MAX_ROWS);
  const [a, b] = [Math.round(usable.length * 0.7), Math.round(usable.length * 0.85)];
  const rows = { train: usable.slice(0, a), check: usable.slice(a, b), test: usable.slice(b) };
  const part: Sheet = { ...s, rows: rows.train.map((i) => s.rows[i]) };
  const recipe = s.columns.flatMap((name, c): Recipe[] => {
    if (c === t || leaveOut.includes(name)) return [];
    const d = describe(part, c);
    const kindOf = describe(s, c).kind;
    if (kindOf === "id" || d.values.length < 2) return [];
    return [kindOf === "number" ? { from: name, kind: "number", mid: d.mid, spread: d.spread || 1 } : { from: name, kind: "words", values: d.values.slice(0, 12) }];
  });
  if (!recipe.length) throw new Error("No column is left to predict from.");
  const at = new Map(s.columns.map((c, i) => [c, i]));
  const order = [...usable];
  const X = order.map((i) => encodeRow(recipe, (c) => s.rows[i][at.get(c)!]));
  const nums = rows.train.map((i) => Number(s.rows[i][t]));
  const task: Task = { kind, target, classes: kind === "class" ? [...goal.values].sort() : [], mid: kind === "number" ? mean(nums) : 0, spread: kind === "number" ? std(nums) || 1 : 1 };
  const Y = order.map((i) => (kind === "class" ? task.classes.indexOf(s.rows[i][t]) : (Number(s.rows[i][t]) - task.mid) / task.spread));
  // X and Y are in the shuffled order: training rows first, then checking, then testing.
  return { recipe, names: recipe.flatMap((q) => (q.kind === "number" ? [q.from] : q.values.map((v) => `${q.from}: ${v}`))), task, X, Y, rows };
}
export const parts = (d: Ready) => { const [a, b] = [d.rows.train.length, d.rows.train.length + d.rows.check.length]; return { train: range(a), check: range(b - a).map((i) => i + a), test: range(d.X.length - b).map((i) => i + b) }; };

/** Made-up tables to practise on. `later` is the same world some years on, with other habits and prices. */
export const TABLES: Record<string, { name: string; target: string; about: string; make: (n: number, seed: number, later?: boolean) => Sheet }> = {
  flats: {
    name: "Flat prices", target: "price", about: "Predict a number: the price of a flat from its size, age, distance to the centre and district.",
    make: (n, seed, later) => {
      const r = rng(seed);
      const columns = ["size", "rooms", "age", "distance", "district", "lift", "price"];
      return { name: "Flat prices", columns, rows: range(n).map(() => {
        const size = Math.round(clamp(normal(r, 75, 28), 20, 200));
        const rooms = clamp(Math.round(size / 28 + normal(r, 0, 0.6)), 1, 7);
        const [age, distance] = [Math.round(r() * 80), +(r() * 20).toFixed(1)];
        const district = ["north", "south", "east", "harbour"][Math.floor(r() * 4)];
        const lift = r() < 0.5 ? "yes" : "no";
        const base = size * (3.2 - 0.09 * distance + (district === "harbour" ? (later ? -0.2 : 0.9) : 0)) + (age < 10 ? 30 : age > 60 ? 15 : 0) + (lift === "yes" ? 9 : 0);
        return [size, rooms, r() < 0.03 ? "" : age, distance, district, lift, Math.round((later ? 1.35 : 1) * base + normal(r, 0, 12))].map(String);
      }) };
    },
  },
  customers: {
    name: "Leaving customers", target: "left", about: "Predict yes or no: will a customer cancel? Only about one in six does, so accuracy alone misleads.",
    make: (n, seed, later) => {
      const r = rng(seed);
      return { name: "Leaving customers", columns: ["months", "bill", "calls to support", "contract", "app user", "left"], rows: range(n).map(() => {
        const months = Math.floor(r() ** 1.5 * 60) + 1;
        const bill = Math.round(clamp(normal(r, 45, 18), 8, 120));
        const calls = Math.floor(-Math.log(1 - r()) * 1.3);
        const contract = r() < 0.45 ? "monthly" : r() < 0.6 ? "one year" : "two years";
        const app = r() < 0.6 ? "yes" : "no";
        const z = -2.05 + (contract === "monthly" ? 1.7 : 0) + 0.65 * calls + 0.022 * (bill - 45) * (later ? 3 : 1) - 0.035 * months + (app === "no" ? 0.6 : 0) * (later ? -1 : 1);
        return [months, bill, calls, contract, app, r() < 1 / (1 + Math.exp(-1.4 * z)) ? "yes" : "no"].map(String);
      }) };
    },
  },
  spiral: {
    name: "Three spirals", target: "arm", about: "Predict one of three classes from two numbers. No straight line can do it, so models differ clearly.",
    make: (n, seed, later) => {
      const r = rng(seed);
      return { name: "Three spirals", columns: ["x", "y", "arm"], rows: range(n).map((i) => {
        const t = 0.08 + 0.92 * r();
        const a = t * 4.2 + ((i % 3) * 2 * Math.PI) / 3 + (later ? 0.6 : 0);
        return [(t * Math.cos(a) + normal(r, 0, 0.035)).toFixed(3), (t * Math.sin(a) + normal(r, 0, 0.035)).toFixed(3), ["red", "green", "violet"][i % 3]];
      }) };
    },
  },
};
