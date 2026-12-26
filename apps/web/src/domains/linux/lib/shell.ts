import { rng } from "../../../lib/num.ts";

/** A very small shell: programs that read lines and write lines, joined by pipes. */
export const FILE = "access.log";
const WHO = ["10.0.0.7", "10.0.0.7", "10.0.0.7", "10.0.0.12", "10.0.0.12", "10.0.0.31", "10.0.0.44"];
const PAGE = ["/", "/menu", "/menu", "/order", "/login", "/login", "/photo.jpg"];
/** A web server's log: address, time, page and answer. One address keeps failing to log in. */
const r = rng(4);
const any = (xs: string[]) => xs[Math.floor(r() * xs.length)];
export const LOG: string[] = Array.from({ length: 60 }, (_, i) => {
  const thief = i % 4 === 2;
  const who = thief ? "10.0.0.31" : any(WHO.filter((x) => x !== "10.0.0.31"));
  const chance = r();
  return `${who} 14:${String(i).padStart(2, "0")} ${thief ? "/login" : any(PAGE)} ${thief ? 401 : chance < 0.06 ? 500 : chance < 0.14 ? 404 : 200}`;
});
export interface Stage { cmd: string; out: string[]; error?: string }

/** Splits at spaces and keeps what stands in quotes together. */
const words = (s: string): string[] => [...s.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function program(cmd: string, input: string[]): string[] {
  const [name, ...args] = words(cmd);
  const flags = args.filter((a) => /^-./.test(a)).map((a) => a.slice(1)).join("");
  const rest = args.filter((a) => !/^-./.test(a));
  const known = (allowed: string) => { for (const f of flags) if (!allowed.includes(f) && !/[\d,]/.test(f)) throw new Error(`${name}: this small shell does not know -${f}`); };
  switch (name) {
    case "cat": if (rest[0] !== FILE) throw new Error(`cat: ${rest[0] ?? "?"}: No such file or directory`); return LOG;
    case "grep": {
      known("vic");
      if (!rest[0]) throw new Error("grep: a word to look for is missing");
      const low = (s: string) => (flags.includes("i") ? s.toLowerCase() : s);
      const hits = input.filter((l) => low(l).includes(low(rest[0])) !== flags.includes("v"));
      return flags.includes("c") ? [String(hits.length)] : hits;
    }
    case "cut": {
      const n = args.map((a, i) => (a === "-f" ? args[i + 1] : /^-f\d/.test(a) ? a.slice(2) : "")).find(Boolean);
      if (!n || !/^\d+(,\d+)*$/.test(n)) throw new Error("cut: say which columns, for example cut -d ' ' -f 1");
      return input.map((l) => n.split(",").map((k) => l.split(" ")[Number(k) - 1] ?? "").join(" "));
    }
    case "sort": {
      known("nru");
      const num = (s: string) => parseFloat(s) || 0;
      const all = [...input].sort((a, b) => (flags.includes("n") ? num(a) - num(b) : 0) || compare(a, b));
      if (flags.includes("r")) all.reverse();
      return flags.includes("u") ? all.filter((l, i) => l !== all[i - 1]) : all;
    }
    case "uniq": {
      known("c");
      const runs: [string, number][] = [];
      for (const l of input) if (runs.at(-1)?.[0] === l) runs.at(-1)![1]++; else runs.push([l, 1]);
      return runs.map(([l, n]) => (flags.includes("c") ? `${String(n).padStart(4)} ${l}` : l));
    }
    case "head": case "tail": { const n = Number(/\d+/.exec(args.join(" "))?.[0] ?? 10); return name === "head" ? input.slice(0, n) : n ? input.slice(-n) : []; }
    case "wc": if (flags !== "l") throw new Error("wc: only wc -l is known here"); return [String(input.length)];
    default: throw new Error(`${name ?? ""}: command not found`);
  }
}
/** Splits at pipes that are not inside quotes. */
const parts = (line: string): string[] => (line.match(/(?:"[^"]*"|'[^']*'|[^|])+/g) ?? []).map((s) => s.trim());
/** Runs a line and keeps what comes out of every program on the way. */
export function run(line: string): Stage[] {
  const stages: Stage[] = [];
  let now: string[] = [];
  for (const cmd of parts(line)) {
    try { now = program(cmd, now); stages.push({ cmd, out: now }); } catch (e) { stages.push({ cmd, out: [], error: (e as Error).message }); break; }
  }
  return stages;
}
