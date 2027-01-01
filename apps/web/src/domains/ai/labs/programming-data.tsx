"use client";

import { Bar, Bench, C, Cells, Choice, Curve, Dot, Note, Plot, Slider, Terminal, Toggle, useParams, Wide } from "./kit";

/* ------------------------------------------------- shapes and broadcasting */
export function ShapesAndBroadcasting() {
  const [p, set] = useParams({ aRows: 2, aCols: 3, bRows: 1, bCols: 3, sumAlong: "all" as string });
  const gridA = Array.from({ length: p.aRows }, (_, i) => Array.from({ length: p.aCols }, (_, j) => 10 * (i + 1) + (j + 1)));
  const gridB = Array.from({ length: p.bRows }, (_, i) => Array.from({ length: p.bCols }, (_, j) => i + j + 1));
  const rowsFit = p.aRows === p.bRows || p.aRows === 1 || p.bRows === 1;
  const colsFit = p.aCols === p.bCols || p.aCols === 1 || p.bCols === 1;
  const fits = rowsFit && colsFit;
  const rRows = Math.max(p.aRows, p.bRows);
  const rCols = Math.max(p.aCols, p.bCols);
  const result = fits
    ? Array.from({ length: rRows }, (_, i) =>
        Array.from({ length: rCols }, (_, j) => gridA[Math.min(i, p.aRows - 1)][Math.min(j, p.aCols - 1)] + gridB[Math.min(i, p.bRows - 1)][Math.min(j, p.bCols - 1)]),
      )
    : [];
  const total = result.flat().reduce((a, b) => a + b, 0);
  const axisSums = !fits
    ? []
    : p.sumAlong === "axis0"
      ? Array.from({ length: rCols }, (_, j) => result.reduce((a, row) => a + row[j], 0))
      : p.sumAlong === "axis1"
        ? result.map((row) => row.reduce((a, b) => a + b, 0))
        : [];
  const stretched =
    !fits ? "does not fit"
    : p.aRows === p.bRows && p.aCols === p.bCols ? "exact fit, nothing stretched"
    : p.bRows === 1 && p.bCols === 1 ? "one number stretched everywhere"
    : p.bRows === 1 ? "b's row stretched down"
    : p.bCols === 1 ? "b's column stretched across"
    : p.aRows === 1 ? "a's row stretched down"
    : "a's column stretched across";
  const show = (m: number[][]) => m.map((row) => `  [${row.join(", ")}]`).join("\n");
  const stage = fits
    ? `a has shape (${p.aRows}, ${p.aCols})    b has shape (${p.bRows}, ${p.bCols})\n\na + b  ->  shape (${rRows}, ${rCols})\n${show(result)}\n\nresult.sum()${p.sumAlong === "all" ? "" : p.sumAlong === "axis0" ? "(axis=0)" : "(axis=1)"}  ->  ${p.sumAlong === "all" ? total : `[${axisSums.join(", ")}]`}\n\na.reshape(${p.aCols}, ${p.aRows}).shape is (${p.aCols}, ${p.aRows}):\nthe same ${p.aRows * p.aCols} entries, dealt into a new shape.`
    : `a has shape (${p.aRows}, ${p.aCols})    b has shape (${p.bRows}, ${p.bCols})\n\na + b  ->  error\n\nIn plain English: ${!rowsFit ? `the rows do not fit — ${p.aRows} against ${p.bRows}, and neither is 1, so neither side can stretch` : `the columns do not fit — ${p.aCols} against ${p.bCols}, and neither is 1, so neither side can stretch`}.\nNumPy says: operands could not be broadcast together\nwith shapes (${p.aRows},${p.aCols}) (${p.bRows},${p.bCols}).`;
  return (
    <Bench p={p}
      stage={
        <div className="grid items-start gap-3 sm:grid-cols-[auto_auto_1fr]">
          <Cells label={`Grid a, ${p.aRows} rows by ${p.aCols} columns`} m={gridA} digits={0} size={44} />
          <Cells label={`Grid b, ${p.bRows} rows by ${p.bCols} columns`} m={gridB} digits={0} size={44} />
          <Terminal label="Adding the two grids, or why they do not fit">{stage}</Terminal>
        </div>
      }
      readout={[
        { label: "Result shape", value: fits ? `(${rRows}, ${rCols})` : "error", tone: fits ? "goal" : "neg" },
        { label: "Sum", value: fits ? (p.sumAlong === "all" ? total : `[${axisSums.join(", ")}]`) : "—", tone: "pos" },
        { label: "Broadcasting", value: stretched },
      ]}
      say={
        !fits
          ? `Compare the shapes from the right: (${p.aRows}, ${p.aCols}) against (${p.bRows}, ${p.bCols}). A side can stretch only when it is 1, or when both sides already match. Here one side does neither, so NumPy refuses rather than guessing.`
          : p.sumAlong === "axis0"
            ? "Summing along axis 0 collapses the rows away, leaving one total per column. The result has as many numbers as there are columns."
            : p.sumAlong === "axis1"
              ? "Summing along axis 1 collapses the columns away, leaving one total per row. The result has as many numbers as there are rows."
              : stretched === "exact fit, nothing stretched"
                ? "The shapes already match, so entries pair up one to one and nothing needs stretching."
                : `The smaller side is stretched — repeated, not copied into memory — until the shapes match, and only then are matching entries added. The result takes the larger size on each side: (${rRows}, ${rCols}).`
      }
    >
      <Slider label="Rows in a" min={1} max={4} step={1} value={p.aRows} onChange={(aRows) => set({ aRows })} />
      <Slider label="Columns in a" min={1} max={4} step={1} value={p.aCols} onChange={(aCols) => set({ aCols })} />
      <Slider label="Rows in b" min={1} max={4} step={1} value={p.bRows} onChange={(bRows) => set({ bRows })} />
      <Slider label="Columns in b" min={1} max={4} step={1} value={p.bCols} onChange={(bCols) => set({ bCols })} />
      <Wide><Choice label="Sum along" value={p.sumAlong} options={[["all", "Everything, one number"], ["axis0", "Axis 0: down the rows"], ["axis1", "Axis 1: across the columns"]]} onChange={(sumAlong) => set({ sumAlong })} /></Wide>
    </Bench>
  );
}

/* ---------------------------------------------------------------- plotting */
const CUPS = [42, 45, 44, 47, 50, 49, 52, 51, 54, 53, 56, 58, 57, 60];

export function PlottingBench() {
  const [p, set] = useParams({ mode: "scatter" as string, axisStart: 0, bins: 4 });
  const low = Math.min(...CUPS);
  const high = Math.max(...CUPS);
  const riseFills = Math.round(((high - low) / (62 - p.axisStart)) * 100);
  const width = (high - low) / p.bins;
  const counts = Array.from({ length: p.bins }, () => 0);
  for (const v of CUPS) counts[Math.min(p.bins - 1, Math.floor((v - low) / width))] += 1;
  const fullest = Math.max(...counts);
  const histogram = p.mode === "histogram";
  return (
    <Bench p={p}
      stage={
        histogram ? (
          <Plot x={[40.5, 61.5]} y={[0, 9]} label={`Histogram of cups sold on 14 days, in ${p.bins} bins. Bin counts: ${counts.join(", ")}.`} xLabel="Cups sold in a day" yLabel="Days">
            {counts.map((n, i) => (
              <Bar key={i} x={low + width * (i + 0.5)} width={width * 0.92} y={n} color={n === fullest ? C.goal : C.neg} />
            ))}
            {counts.map((n, i) => (
              <Note key={i} x={low + width * (i + 0.5)} y={n} dy={-6} anchor="middle">{n}</Note>
            ))}
          </Plot>
        ) : (
          <Plot x={[0, 15]} y={[p.axisStart, 62]} label={`${p.mode === "line" ? "Line chart" : "Scatter plot"} of cups sold on each of 14 days, from 42 up to 60 cups. The vertical axis starts at ${p.axisStart}.`} xLabel="Day" yLabel="Cups sold">
            {p.mode === "line" && <Curve pts={CUPS.map((v, i) => [i + 1, v] as [number, number])} color={C.neg} />}
            {CUPS.map((v, i) => (
              <Dot key={i} x={i + 1} y={v} r={p.mode === "line" ? 3.5 : 5} color={C.pos} />
            ))}
            <Note x={1} y={CUPS[0]} dy={16}>42</Note>
            <Note x={14} y={CUPS[13]} dx={-4} dy={-8} anchor="end">60</Note>
          </Plot>
        )
      }
      readout={
        histogram
          ? [
              { label: "Days plotted", value: CUPS.length, tone: "pos" as const },
              { label: "Bins", value: p.bins },
              { label: "Fullest bin", value: `${fullest} days`, tone: "goal" as const },
            ]
          : [
              { label: "Points", value: CUPS.length, tone: "pos" as const },
              { label: "Cups range", value: `${low} to ${high}` },
              { label: "Rise fills", value: `${riseFills}% of the height`, tone: p.axisStart > 0 ? ("neg" as const) : ("goal" as const) },
            ]
      }
      say={
        histogram
          ? `The same 14 days, counted into ${p.bins} bins of ${width % 1 === 0 ? width : width.toFixed(1)} cups each: ${counts.join(", ")}. ${p.bins <= 3 ? "With few, wide bins the days look evenly spread." : "With more, narrower bins the counts jump about, and a couple of bins stand out as peaks that are really just two or three days."} The count axis always starts at nought here, so bar heights stay honest.`
          : p.axisStart === 0
            ? `The axis starts at nought, so the rise from 42 to 60 cups fills only ${riseFills}% of the height. That is the honest story: a gentle climb, not a doubling.`
            : `The axis now starts at ${p.axisStart}, cutting away everything below. The same rise from 42 to 60 fills ${riseFills}% of the height and looks dramatic, although not one cup has changed. The numbers are true; the picture is not.`
      }
    >
      <Wide><Choice label="Kind of plot" value={p.mode} options={[["scatter", "Scatter"], ["line", "Line"], ["histogram", "Histogram"]]} onChange={(mode) => set({ mode })} /></Wide>
      <Slider label="Vertical axis starts at" min={0} max={40} step={5} value={p.axisStart} onChange={(axisStart) => set({ axisStart })} />
      <Slider label="Histogram bins" min={2} max={6} step={1} value={p.bins} onChange={(bins) => set({ bins })} />
    </Bench>
  );
}

/* ---------------------------------------------------------- tables, pandas */
interface Row { day: string; drink: string; cups: number; takings: number | null }
const ROWS: Row[] = [
  { day: "Mon", drink: "tea", cups: 8, takings: 17 },
  { day: "Tue", drink: "tea", cups: 10, takings: 21 },
  { day: "Wed", drink: "tea", cups: 12, takings: 25 },
  { day: "Thu", drink: "tea", cups: 14, takings: 29 },
  { day: "Mon", drink: "coffee", cups: 16, takings: 49 },
  { day: "Tue", drink: "coffee", cups: 19, takings: 58 },
  { day: "Wed", drink: "coffee", cups: 22, takings: 67 },
  { day: "Thu", drink: "coffee", cups: 25, takings: 78 },
  { day: "Mon", drink: "cake", cups: 3, takings: 10 },
  { day: "Tue", drink: "cake", cups: 5, takings: 16 },
  { day: "Wed", drink: "cake", cups: 7, takings: 22 },
  { day: "Thu", drink: "cake", cups: 9, takings: 28 },
];

export function TablesWithPandas() {
  const [p, set] = useParams({ view: "all" as string, missing: false });
  const rows = ROWS.map((r) => (p.missing && r.drink === "coffee" && r.day === "Thu" ? { ...r, takings: null } : r));
  const coffee = rows.filter((r) => r.drink === "coffee");
  const coffeeTakings = coffee.map((r) => r.takings).filter((v): v is number => v !== null);
  const coffeeMean = coffeeTakings.reduce((a, b) => a + b, 0) / coffeeTakings.length;
  const drinks = ["tea", "coffee", "cake"];
  const group = drinks.map((drink) => {
    const mine = rows.filter((r) => r.drink === drink);
    const takings = mine.map((r) => r.takings).filter((v): v is number => v !== null);
    return {
      drink,
      meanCups: mine.reduce((a, r) => a + r.cups, 0) / mine.length,
      meanTakings: takings.reduce((a, b) => a + b, 0) / takings.length,
      averaged: takings.length,
    };
  });
  const shown = p.view === "coffee" ? coffee : rows;
  const line = (r: Row) => `  ${r.day}   ${r.drink.padEnd(7)} ${String(r.cups).padStart(4)}   ${r.takings === null ? "  NaN" : String(r.takings).padStart(4)}`;
  const stage =
    p.view === "group"
      ? `orders.groupby("drink")[["cups", "takings"]].mean()\n\ndrink    mean cups   mean takings   values averaged\n${group.map((g) => `${g.drink.padEnd(8)} ${String(g.meanCups).padStart(9)}   ${String(g.meanTakings).padStart(12)}   ${String(g.averaged).padStart(15)}`).join("\n")}\n\nThree rows out, one per drink. Each mean is over\nthat drink's own rows only.`
      : `${p.view === "coffee" ? `orders[orders["drink"] == "coffee"]\n\n` : ""}day   drink    cups   takings (£)\n${shown.map(line).join("\n")}\n\n${shown.length} rows${p.view === "coffee" ? " kept by the filter, out of 12" : " in the table"}${p.missing ? ". Thursday's coffee takings were never written down: NaN, not nought." : "."}`;
  return (
    <Bench p={p}
      stage={<Terminal tall label="A café table of 12 rows, filtered or grouped by drink">{stage}</Terminal>}
      readout={[
        { label: "Rows in result", value: p.view === "group" ? 3 : shown.length, tone: "pos" },
        { label: "Coffee mean takings", value: `£${coffeeMean}`, tone: "goal" },
        { label: "Missing values", value: p.missing ? 1 : 0, tone: p.missing ? "neg" : "ink" },
      ]}
      say={
        p.view === "group"
          ? p.missing
            ? "Grouping still gives one row per drink, but coffee's mean takings is now £58, worked out from the three values that exist. Pandas skips the missing one rather than treating it as nought — which would have given a misleading £43.50."
            : "Group-by splits the table into one pile per drink, works out each pile's mean, and hands back one row per drink. Coffee takes £63 a day on average, well ahead of tea at £23 and cake at £19."
          : p.view === "coffee"
            ? p.missing
              ? "The filter still keeps all four coffee rows — the row exists, only its takings are missing. The mean is over the three recorded values, so it falls from £63 to £58, and the missing day is silently left out. Worth knowing before you quote it."
              : "The filter keeps the four coffee rows and drops the other eight. Their takings, 49, 58, 67 and 78, average £63 a day."
            : p.missing
              ? "One cell is now NaN: Thursday's coffee takings were never recorded. The row is still there, and any mean over takings quietly uses the other eleven values."
              : "Twelve rows, four columns: a day, a drink, cups sold and takings in pounds. Filter it, or group it by drink, and watch what each operation keeps."
      }
    >
      <Wide><Choice label="Look at" value={p.view} options={[["all", "The whole table"], ["coffee", "Filter: coffee only"], ["group", "Group by drink, means"]]} onChange={(view) => set({ view })} /></Wide>
      <Wide><Toggle label="Thursday's coffee takings were never recorded (missing)" on={p.missing} onChange={(missing) => set({ missing })} /></Wide>
    </Bench>
  );
}
