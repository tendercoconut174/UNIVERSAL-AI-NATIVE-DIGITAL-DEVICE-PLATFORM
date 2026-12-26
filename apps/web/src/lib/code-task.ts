import type { CodeTask } from "../curriculum/exercises.ts";

/** An argument as code. Functions are written as text such as "x => x * x". */
export const literal = (v: unknown): string => (typeof v === "string" && v.includes("=>") ? `(${v})` : JSON.stringify(v));
/** The learner's program followed by its tests. Each test shows "ok" or what came out instead. */
export const withTests = (code: string, t: CodeTask): string => `${code}
{
  const same$ = (a, b) => Array.isArray(b) ? Array.isArray(a) && a.length === b.length && b.every((v, i) => same$(a[i], v)) : typeof b === "number" ? typeof a === "number" && Math.abs(a - b) < 6e-4 * Math.max(1, Math.abs(b)) : String(a) === String(b);
  const tell$ = (v) => v === undefined ? "nothing" : JSON.stringify(v, (_, x) => typeof x === "number" && !Number.isFinite(x) ? String(x) : typeof x === "number" ? +x.toFixed(4) : x);
${t.tests.map(([args, want], i) => `  try { const got$ = ${t.name}(${args.map(literal).join(", ")}); show("${i}", same$(got$, ${JSON.stringify(want)}) ? "ok" : tell$(got$)); } catch (e) { show("${i}", String(e)); }`).join("\n")}
}`;
