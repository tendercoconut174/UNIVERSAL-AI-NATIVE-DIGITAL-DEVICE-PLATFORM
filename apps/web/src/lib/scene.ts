import type { Diagram, Tone } from "@/domains/types";

/**
 * A declarative, serialisable description of a still visual.
 *
 * Lesson diagrams used to exist only as rendering instructions: a curve was a
 * function, a network was layer counts, and a screen reader got a label. A
 * scene is data — axes, series, bars, cells, nodes, edges, annotations — so
 * the renderer, a generated text alternative, a data table and (later) the
 * tutor can all reason over the same picture. No functions, no DOM, no React:
 * a scene survives JSON round-tripping unchanged.
 */
export interface ScenePoint { x: number; y: number; name?: string; tone?: Tone; id?: string }
export interface SceneSeries { name?: string; tone?: Tone; dash?: boolean; points: [number, number][] }
export interface SceneBar { name: string; value: number; tone?: Tone; note?: string; id?: string }
export interface SceneNode { id: string; label: string; sub?: string; tone?: Tone; group?: string }
export interface SceneEdge { from: string; to: string; label?: string }

export type SceneSpec =
  | { kind: "chart"; title: string; x: { range: [number, number]; name?: string }; y: { range: [number, number]; name?: string }; series: SceneSeries[]; points: ScenePoint[] }
  | { kind: "bars"; title: string; bars: SceneBar[] }
  | { kind: "cells"; title: string; grids: { name?: string; rows?: string[]; cols?: string[]; values: number[][] }[]; joins: string[] }
  | { kind: "flow"; title: string; nodes: SceneNode[]; edges: SceneEdge[]; back?: string }
  | { kind: "tokens"; title: string; rows: { name?: string; items: { label: string; tone?: Tone }[] }[] }
  | { kind: "net"; title: string; layers: { name: string; units: number }[] };

const num = (v: number) => (Number.isInteger(v) ? String(v) : String(+v.toFixed(3)));
const strip = (s: string) => s.replace(/\$/g, "");

/** Sample a curve diagram's functions into points: the one place functions become data. */
export function diagramToScene(d: Diagram): SceneSpec {
  switch (d.kind) {
    case "curve": {
      const series = d.lines.map((l) => {
        const points: [number, number][] = [];
        for (let k = 0; k <= 80; k++) {
          const x = d.x[0] + ((d.x[1] - d.x[0]) * k) / 80;
          const y = l.f(x);
          if (Number.isFinite(y) && y >= d.y[0] - 1e-9 && y <= d.y[1] + 1e-9) points.push([+x.toFixed(6) + 0, +y.toFixed(6) + 0]);
        }
        return { ...(l.name ? { name: l.name } : {}), ...(l.tone ? { tone: l.tone } : {}), ...(l.dash ? { dash: l.dash } : {}), points };
      });
      const names = d.lines.map((l) => l.name).filter(Boolean).join(", ");
      return {
        kind: "chart", title: names ? `Chart of ${names}` : "Chart",
        x: { range: d.x, ...(d.xName ? { name: d.xName } : {}) }, y: { range: d.y, ...(d.yName ? { name: d.yName } : {}) },
        series, points: (d.dots ?? []).map((q, i) => ({ x: q.x, y: q.y, ...(q.name ? { name: q.name } : {}), ...(q.tone ? { tone: q.tone } : {}), id: `point-${i}` })),
      };
    }
    case "bars":
      return { kind: "bars", title: "Bar chart", bars: d.items.map((b, i) => ({ name: strip(b.t), value: b.v, ...(b.tone ? { tone: b.tone } : {}), ...(b.note ? { note: b.note } : {}), id: `bar-${i}` })) };
    case "grids":
      return {
        kind: "cells", title: "Grids of numbers",
        grids: d.items.filter((g) => typeof g !== "string").map((g) => ({ ...(g.name ? { name: g.name } : {}), ...(g.rows ? { rows: g.rows } : {}), ...(g.cols ? { cols: g.cols } : {}), values: g.m })),
        joins: d.items.filter((g) => typeof g === "string"),
      };
    case "flow":
      return {
        kind: "flow", title: "Flow diagram", ...(d.back ? { back: d.back } : {}),
        nodes: d.nodes.map((n, i) => ({ id: `node-${i}`, label: strip(n.t), ...(n.s ? { sub: strip(n.s) } : {}), ...(n.tone ? { tone: n.tone } : {}) })),
        edges: d.nodes.slice(1).map((_, i) => ({ from: `node-${i}`, to: `node-${i + 1}` })),
      };
    case "tokens":
      return { kind: "tokens", title: "Token rows", rows: d.rows.map((r) => ({ ...(r.name ? { name: r.name } : {}), items: r.items.map((t) => ({ label: t.t, ...(t.tone ? { tone: t.tone } : {}) })) })) };
    case "net":
      return { kind: "net", title: "Network diagram", layers: d.layers.map((l) => ({ name: l.name, units: l.n })) };
  }
}

/** Structural checks a scene must pass before anything renders or describes it. */
export function validateScene(s: SceneSpec): string[] {
  const bad: string[] = [];
  const finite = (v: number, what: string) => { if (!Number.isFinite(v)) bad.push(`${what} is not finite`); };
  switch (s.kind) {
    case "chart": {
      if (s.x.range[0] >= s.x.range[1]) bad.push("x range is empty");
      if (s.y.range[0] >= s.y.range[1]) bad.push("y range is empty");
      if (!s.series.length && !s.points.length) bad.push("chart has no series or points");
      s.series.forEach((l, i) => { if (l.points.length < 2) bad.push(`series ${i} has fewer than two points`); l.points.forEach(([x, y]) => { finite(x, "point x"); finite(y, "point y"); }); });
      s.points.forEach((p) => { finite(p.x, "point x"); finite(p.y, "point y"); });
      break;
    }
    case "bars":
      if (!s.bars.length) bad.push("bars scene is empty");
      s.bars.forEach((b) => finite(b.value, `bar ${b.name}`));
      break;
    case "cells":
      if (!s.grids.length) bad.push("cells scene is empty");
      s.grids.forEach((g, i) => {
        const w = g.values[0]?.length ?? 0;
        if (!w || g.values.some((r) => r.length !== w)) bad.push(`grid ${i} is ragged`);
        g.values.flat().forEach((v) => finite(v, "cell"));
      });
      break;
    case "flow": {
      const ids = new Set(s.nodes.map((n) => n.id));
      if (ids.size !== s.nodes.length) bad.push("flow node ids repeat");
      s.edges.forEach((e) => { if (!ids.has(e.from) || !ids.has(e.to)) bad.push(`edge ${e.from}->${e.to} dangles`); });
      break;
    }
    case "tokens":
      if (!s.rows.length || s.rows.some((r) => !r.items.length)) bad.push("tokens scene has an empty row");
      break;
    case "net":
      if (s.layers.length < 2 || s.layers.some((l) => l.units < 1)) bad.push("net needs at least two non-empty layers");
      break;
  }
  return bad;
}

function trend(points: [number, number][]): string {
  if (points.length < 2) return "";
  const [x0, y0] = points[0];
  const [x1, y1] = points[points.length - 1];
  const lo = points.reduce((a, p) => (p[1] < a[1] ? p : a));
  const hi = points.reduce((a, p) => (p[1] > a[1] ? p : a));
  const dir = Math.abs(y1 - y0) < 1e-9 ? "stays level" : y1 > y0 ? "rises" : "falls";
  let s = `starts at (${num(x0)}, ${num(y0)}), ${dir} to (${num(x1)}, ${num(y1)})`;
  if (hi[1] > Math.max(y0, y1) + 1e-9) s += `, peaking at (${num(hi[0])}, ${num(hi[1])})`;
  if (lo[1] < Math.min(y0, y1) - 1e-9) s += `, dipping to (${num(lo[0])}, ${num(lo[1])})`;
  return s;
}

/** A text alternative generated from the data, never hand-written per lesson. */
export function describeScene(s: SceneSpec): string {
  switch (s.kind) {
    case "chart": {
      const axes = `${s.y.name ?? "y"} against ${s.x.name ?? "x"}, x from ${num(s.x.range[0])} to ${num(s.x.range[1])}, y from ${num(s.y.range[0])} to ${num(s.y.range[1])}`;
      const lines = s.series.map((l) => `${l.name ?? "A line"} ${trend(l.points)}`).join(". ");
      const dots = s.points.length ? ` Marked points: ${s.points.map((p) => `${p.name ?? "point"} at (${num(p.x)}, ${num(p.y)})`).join(", ")}.` : "";
      return `${s.title}. ${axes}. ${lines}.${dots}`;
    }
    case "bars": {
      const sorted = [...s.bars].sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
      return `${s.title}. ${s.bars.map((b) => `${b.name}: ${b.note ?? num(b.value)}`).join(", ")}. Largest is ${sorted[0].name}.`;
    }
    case "cells":
      return `${s.title}. ${s.grids.map((g) => `${g.name ?? "A grid"} is ${g.values.length} rows by ${g.values[0]?.length ?? 0} columns: ${g.values.map((r) => r.map(num).join(", ")).join("; ")}`).join(". ")}.`;
    case "flow":
      return `${s.title}: ${s.nodes.map((n) => n.sub ? `${n.label} (${n.sub})` : n.label).join(", then ")}.${s.back ? ` ${s.back}.` : ""}`;
    case "tokens":
      return `${s.title}. ${s.rows.map((r) => `${r.name ? `${r.name}: ` : ""}${r.items.map((t) => t.label).join(" | ")}`).join(". ")}.`;
    case "net":
      return `${s.title} with ${s.layers.length} layers, fully connected between neighbours: ${s.layers.map((l) => `${l.name}, ${l.units} units`).join("; ")}.`;
  }
}

/** Rows for a screen-reader data table, where the scene has tabular data. */
export function sceneDataRows(s: SceneSpec): { head: string[]; rows: string[][] } | null {
  switch (s.kind) {
    case "bars":
      return { head: ["Item", "Value"], rows: s.bars.map((b) => [b.name, b.note ?? num(b.value)]) };
    case "cells": {
      const g = s.grids[0];
      if (!g || s.grids.length > 1) return null;
      return {
        head: ["", ...(g.cols ?? g.values[0].map((_, j) => `Column ${j + 1}`))],
        rows: g.values.map((r, i) => [g.rows?.[i] ?? `Row ${i + 1}`, ...r.map(num)]),
      };
    }
    case "chart":
      return s.points.length ? { head: ["Point", s.x.name ?? "x", s.y.name ?? "y"], rows: s.points.map((p) => [p.name ?? "point", num(p.x), num(p.y)]) } : null;
    default:
      return null;
  }
}

/** Element ids a tutor may highlight; empty where the scene has no addressable parts. */
export function sceneHighlights(s: SceneSpec): { id: string; label: string }[] {
  switch (s.kind) {
    case "chart": return s.points.map((p) => ({ id: p.id!, label: p.name ?? `point (${num(p.x)}, ${num(p.y)})` }));
    case "bars": return s.bars.map((b) => ({ id: b.id!, label: b.name }));
    case "flow": return s.nodes.map((n) => ({ id: n.id, label: n.label }));
    case "net": return s.layers.map((l, i) => ({ id: `layer-${i}`, label: l.name }));
    default: return [];
  }
}
