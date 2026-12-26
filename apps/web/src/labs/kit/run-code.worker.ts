import * as ml from "@/lib/ml";
import * as jepa from "@/lib/jepa";
import * as research from "@/lib/research";
import * as robot from "@/lib/robot";
import * as tensor from "@/lib/tensor";
import * as texts from "@/lib/texts";
import * as transformer from "@/lib/transformer";
import * as words from "@/lib/words";
import * as story from "@/lib/story";
import { fmt } from "@/lib/utils";
import * as pictures from "../pictures";

export interface Reply { rows: { label: string; value: string }[]; error?: string }

/** A number, a list or a table, short enough to read. */
function text(v: unknown): string {
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : Math.abs(v) >= 1e-3 && Math.abs(v) < 1e6 ? String(+v.toPrecision(5)) : v.toExponential(2);
  if (Array.isArray(v)) {
    const cut = v.slice(0, 40);
    const more = v.length > 40 ? `, … ${v.length - 40} more` : "";
    return Array.isArray(v[0]) ? "\n" + cut.map((r) => "  " + text(r)).join("\n") + more : `[${cut.map(text).join(", ")}${more}]`;
  }
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

self.onmessage = ({ data }: MessageEvent<string>) => {
  const rows: Reply["rows"] = [];
  const show = (label: string, value: unknown) => { if (rows.length < 200) rows.push({ label, value: text(value) }); };
  const scope = {
    ...tensor, ...transformer, ...texts, ...jepa, ...robot, ...research, ...ml, ...words, ...story, ...pictures, fmt, show,
    pct: (v: number) => `${fmt(v * 100, 0)}%`,
    console: { log: (...a: unknown[]) => show("", a.map(text).join(" ")) },
  };
  let error: string | undefined;
  try {
    // The braces let the program use a name such as `mean` for something of its own.
    new Function(...Object.keys(scope), `"use strict"; {\n${data}\n}`)(...Object.values(scope));
  } catch (e) {
    error = String(e);
  }
  self.postMessage({ rows, error } satisfies Reply);
};
