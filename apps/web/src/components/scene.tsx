import { useId } from "react";
import type { Tone } from "@/domains/types";
import { describeScene, sceneDataRows, type SceneSpec } from "@/lib/scene";

const LINE: Record<Tone, string> = { pos: "var(--brand)", neg: "#2b7fc4", goal: "var(--good)", plain: "var(--ink)" };

/**
 * Renders a scene spec as accessible SVG. The picture keeps the site's
 * identity; the description and data table are generated from the same data,
 * so what a screen reader hears cannot drift from what is drawn. `highlight`
 * is the tutor's handle: one addressable element (point, layer) ringed.
 */
export function Scene({ scene, highlight }: { scene: SceneSpec; highlight?: string }) {
  const id = useId();
  const desc = describeScene(scene);
  const table = sceneDataRows(scene);
  return (
    <div>
      {scene.kind === "chart" && <ChartScene scene={scene} highlight={highlight} labelledBy={`${id}-t`} describedBy={`${id}-d`} />}
      {scene.kind === "net" && <NetScene scene={scene} highlight={highlight} labelledBy={`${id}-t`} describedBy={`${id}-d`} />}
      <p id={`${id}-t`} className="sr-only">{scene.title}</p>
      <p id={`${id}-d`} className="sr-only">{desc}</p>
      {table && (
        <table className="sr-only">
          <caption>{scene.title} data</caption>
          <thead><tr>{table.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
          <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
      )}
    </div>
  );
}

function ChartScene({ scene, highlight, labelledBy, describedBy }: {
  scene: Extract<SceneSpec, { kind: "chart" }>; highlight?: string; labelledBy: string; describedBy: string;
}) {
  const [w, h, p] = [460, 230, 26];
  const sx = (v: number) => p + ((v - scene.x.range[0]) / (scene.x.range[1] - scene.x.range[0])) * (w - 2 * p);
  const sy = (v: number) => h - p - ((v - scene.y.range[0]) / (scene.y.range[1] - scene.y.range[0])) * (h - 2 * p);
  const zero = (r: [number, number]) => (r[0] <= 0 && r[1] >= 0 ? 0 : r[0]);
  const names = scene.series.map((l) => l.name).filter(Boolean).join(", ");
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-labelledby={labelledBy} aria-describedby={describedBy} className="block w-full max-w-lg overflow-visible">
        <line x1={p} x2={w - p} y1={sy(zero(scene.y.range))} y2={sy(zero(scene.y.range))} stroke="var(--rule)" strokeWidth={1.5} />
        <line x1={sx(zero(scene.x.range))} x2={sx(zero(scene.x.range))} y1={p} y2={h - p} stroke="var(--rule)" strokeWidth={1.5} />
        {scene.x.name && <text x={w - p} y={h - 4} textAnchor="end" fontSize={14} fill="var(--soft)">{scene.x.name}</text>}
        {scene.y.name && <text x={p} y={16} fontSize={14} fill="var(--soft)">{scene.y.name}</text>}
        {scene.series.map((l, i) => (
          <path
            key={i} fill="none" stroke={LINE[l.tone ?? "plain"]} strokeWidth={2.5}
            strokeDasharray={l.dash ? "5 5" : undefined} strokeLinejoin="round"
            d={l.points.map(([x, y], k) => `${k ? "L" : "M"}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join("")}
          />
        ))}
        {scene.points.map((q, i) => (
          <g key={i} tabIndex={0} role="img" aria-label={`${q.name ?? "Point"} at ${q.x}, ${q.y}`}>
            {highlight === q.id && <circle cx={sx(q.x)} cy={sy(q.y)} r={11} fill="none" stroke="var(--brand)" strokeWidth={2.5} />}
            <circle cx={sx(q.x)} cy={sy(q.y)} r={5} fill={LINE[q.tone ?? "goal"]} />
            {q.name && <text x={sx(q.x) + 8} y={sy(q.y) - 8} fontSize={14} fill="var(--ink)">{q.name}</text>}
          </g>
        ))}
      </svg>
      {names && (
        <ul className="mt-1 flex flex-wrap gap-x-4 text-sm">
          {scene.series.filter((l) => l.name).map((l, i) => <li key={i} className="flex items-center gap-1.5"><span className="h-0.5 w-5" style={{ background: LINE[l.tone ?? "plain"] }} />{l.name}</li>)}
        </ul>
      )}
    </div>
  );
}

function NetScene({ scene, highlight, labelledBy, describedBy }: {
  scene: Extract<SceneSpec, { kind: "net" }>; highlight?: string; labelledBy: string; describedBy: string;
}) {
  const layers = scene.layers;
  const w = 460;
  const h = 210;
  const x = (l: number) => 50 + (l * (w - 100)) / (layers.length - 1);
  const y = (l: number, i: number) => 88 + (i - (layers[l].units - 1) / 2) * Math.min(38, 160 / layers[l].units);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-labelledby={labelledBy} aria-describedby={describedBy} className="block w-full max-w-lg">
      {layers.slice(1).map((lay, l) => Array.from({ length: lay.units }, (_, j) => Array.from({ length: layers[l].units }, (_, i) => (
        <line key={`${l}-${i}-${j}`} x1={x(l)} y1={y(l, i)} x2={x(l + 1)} y2={y(l + 1, j)} stroke={(i * 3 + j * 2 + l) % 3 ? "#e07a2f" : "#2b7fc4"} strokeOpacity={0.45} strokeWidth={1 + ((i + 2 * j) % 3) * 0.8} />
      ))))}
      {layers.map((lay, l) => (
        <g key={l} tabIndex={0} role="img" aria-label={`${lay.name} layer, ${lay.units} units`}>
          {highlight === `layer-${l}` && <rect x={x(l) - 20} y={8} width={40} height={h - 36} rx={10} fill="none" stroke="var(--brand)" strokeWidth={2.5} />}
          {Array.from({ length: lay.units }, (_, i) => <circle key={i} cx={x(l)} cy={y(l, i)} r={11} fill="var(--sheet)" stroke="var(--ink)" strokeWidth={2} />)}
          <text x={x(l)} y={h - 6} textAnchor="middle" fontSize={15} fill="var(--soft)">{lay.name}</text>
        </g>
      ))}
    </svg>
  );
}
