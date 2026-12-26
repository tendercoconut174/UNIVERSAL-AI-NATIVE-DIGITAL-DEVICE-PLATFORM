"use client";

import { useMemo, useState } from "react";
import { Download, Timer, Upload } from "lucide-react";
import { asJob, asJson, asOnnx, asPython } from "@/domains/ai/lib/export";
import { describe, encodeRow, parseCsv, parts as split, prepare, TABLES, type Column, type Ready, type Sheet } from "@/domains/ai/lib/data";
import { argmax, range, rng, type Activation, type Mat, type Vec } from "@/domains/ai/lib/ml";
import { apply, bytes, copyMlp, finish, lossOf, makeModel, mlpAdam, mlpEpoch, predictAll, reliance, report, rounds, shrink, sizeOfModel, trainMore, type Kind, type Mlp, type Model, type Setup } from "@/domains/ai/lib/models";
import { cn, fmt } from "@/lib/utils";
import { actName, Bench, C, Cells, Choice, Dot, LabButton, Odds, Plot, Seg, Slider, Toggle, Transport, Trend, useParams, useSim, useTicker } from "./kit";

const pct = (v: number) => `${fmt(v * 100, 0)}%`;
const size = (b: number) => (b >= 1024 ? `${fmt(b / 1024, 1)} KB` : `${b} bytes`);
const VIEWS = [["data", "1 Data"], ["look", "2 Inspect"], ["train", "3 Train"], ["test", "4 Test"], ["adapt", "5 Fine-tune"], ["shrink", "6 Shrink"], ["export", "7 Take it with you"]] as const;
const KINDS = [["guess", "Always guess"], ["linear", "Linear"], ["network", "Network"], ["forest", "Forest"], ["near", "Neighbours"]] as const;
const list = (s: string): string[] => JSON.parse(s) as string[];
function save(name: string, content: BlobPart) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([content])), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const Box = ({ children, title }: { children: React.ReactNode; title?: string }) => <div className="min-w-0 rounded-lg bg-bench-deep p-4 text-sm">{title && <p className="mb-2.5 text-bench-soft">{title}</p>}{children}</div>;
function Table({ head, rows, mark, wrap }: { head: string[]; rows: React.ReactNode[][]; mark?: number; wrap?: boolean }) {
  return <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{head.map((h, i) => <th key={i} scope="col" className={cn("py-1.5 pr-4 text-left align-bottom font-normal text-bench-soft last:pr-0", !wrap && "whitespace-nowrap", i === mark && "font-semibold text-goal")}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-t border-bench-line">{r.map((c, j) => <td key={j} className={cn("py-1.5 pr-4 tabular-nums last:pr-0", !wrap && "whitespace-nowrap")}>{c}</td>)}</tr>)}</tbody></table></div>;
}
function FileButton({ onSheet, onError, children }: { onSheet: (s: Sheet) => void; onError: (e: string) => void; children: React.ReactNode }) {
  return (
    <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md bg-bench-raise px-4 text-sm font-semibold focus-within:outline-2 focus-within:outline-goal hover:bg-bench-line [&_svg]:size-4">
      <Upload /> {children}
      <input type="file" accept=".csv,.tsv,.txt,text/csv" className="sr-only" onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        if (f.size > 8e6) return onError("This file is larger than 8 MB. Take a smaller part of it.");
        try { onSheet(parseCsv(await f.text(), f.name)); } catch (x) { onError(x instanceof Error ? x.message : String(x)); }
      }} />
    </label>
  );
}
const inUnits = (d: Ready, v: number) => v * d.task.spread + d.task.mid;
const saysWhat = (d: Ready, p: Vec) => (d.task.kind === "class" ? d.task.classes[argmax(p)] : String(+inUnits(d, p[0]).toPrecision(4)));
const scoreName = (d: Ready) => (d.task.kind === "class" ? "right" : "explained");

/** A complete small project: your data, a real model, honest tests and a file you can take away. */
export function Workbench() {
  const [p, set] = useParams({ table: "flats" as string, n: 800, target: "price" as string, out: "[]" as string, view: "data" as string, kind: "network" as string, layers: 2, units: 16, act: "tanh" as string, rate: -2, decay: 0, dropout: 0, even: false, best: true, trees: 30, depth: 8, k: 7, seed: 1, playing: false });
  const [own, setOwn] = useState<Sheet | null>(null);
  const [error, setError] = useState("");
  const sheet = useMemo(() => (p.table === "own" && own ? own : (TABLES[p.table] ?? TABLES.flats).make(p.n, 1)), [p.table, p.n, own]);
  const columns = useMemo(() => sheet.columns.map((_, i) => describe(sheet, i)), [sheet]);
  const target = sheet.columns.includes(p.target) ? p.target : sheet.columns[sheet.columns.length - 1];
  const ready = useMemo(() => { try { return prepare(sheet, target, list(p.out), 1); } catch (e) { return e instanceof Error ? e.message : String(e); } }, [sheet, target, p.out]);
  const take = (s: Sheet) => { setError(""); setOwn(s); set({ table: "own", target: s.columns[s.columns.length - 1], out: "[]", view: "look", playing: false }); };
  const start = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <Choice label="Practice tables, made up for this site" value={p.table} options={Object.entries(TABLES).map(([k, t]) => [k, t.name] as const)} onChange={(k) => { setError(""); set({ table: k, target: TABLES[k].target, out: "[]", playing: false }); }} />
        <FileButton onSheet={take} onError={setError}>Your own CSV file</FileButton>
      </div>
      {error && <p role="alert" className="text-sm text-pos">{error}</p>}
      <p className="text-sm text-bench-soft">{p.table === "own" && own ? `${own.name}: ${own.rows.length.toLocaleString("en")} rows. The file stays on this device. Nothing is uploaded.${own.rows.length > 5000 ? " 5,000 rows drawn at random are used." : ""}` : (TABLES[p.table] ?? TABLES.flats).about}</p>
      <Box title="The first rows"><Table head={sheet.columns} mark={sheet.columns.indexOf(target)} rows={sheet.rows.slice(0, 6).map((r) => r.map((c, i) => <span key={i} className={cn(!c && "text-pos")}>{c || "missing"}</span>))} /></Box>
      {p.table !== "own" && <Slider label="Rows" min={100} max={3000} step={100} value={p.n} onChange={(n) => set({ n })} />}
      <label className="block text-sm"><span className="mb-1.5 block text-bench-soft">Column to predict</span><select value={target} onChange={(e) => set({ target: e.target.value, out: "[]" })} className="h-11 w-full max-w-sm rounded-md bg-bench-raise px-3 text-base">{sheet.columns.map((c) => <option key={c}>{c}</option>)}</select></label>
    </div>
  );
  const tabs = <Choice label="A project from start to finish" value={p.view} options={VIEWS} onChange={(view) => set({ view })} />;
  if (typeof ready === "string") return <Bench stage={<div className="space-y-5">{tabs}{start}<p role="alert" className="text-pos">{ready}</p></div>} />;
  return <Project key={sheet.name + sheet.rows.length} d={ready} sheet={sheet} columns={columns} tabs={tabs} start={start} p={p} set={set} />;
}

interface Settings extends Record<string, number | string | boolean> { table: string; out: string; view: string; kind: string; layers: number; units: number; act: string; rate: number; decay: number; dropout: number; even: boolean; best: boolean; trees: number; depth: number; k: number; seed: number; playing: boolean }
function Project({ d, sheet, columns, tabs, start, p, set }: { d: Ready; sheet: Sheet; columns: Column[]; tabs: React.ReactNode; start: React.ReactNode; p: Settings; set: (q: Partial<Settings>) => void }) {
  const setup: Setup = { kind: p.kind as Kind, layers: p.layers, units: p.units, act: p.act as Activation, rate: 10 ** p.rate, decay: p.decay, dropout: p.dropout, even: p.even, batch: 32, trees: p.trees, depth: p.depth, k: p.k, seed: p.seed };
  const rows = useMemo(() => split(d), [d]);
  const isNet = p.kind === "network" || p.kind === "linear";
  // Learning rate, decay and dropout may change while a network trains. Everything else starts a new model.
  const id = JSON.stringify([d.task, d.names, d.X.length, d.X[0], p.kind, ...(isNet ? [p.kind === "network" ? [p.layers, p.units, p.act] : 0, p.even] : p.kind === "forest" ? [p.trees, p.depth] : [p.k]), p.seed]);
  const pick = (m: Mat, i: number[]) => i.map((k) => m[k]);
  const at = (i: number[]) => i.map((k) => d.Y[k]);
  const [{ live: s }, step, restart] = useSim(id, () => ({ live: { m: makeModel(d, setup, rows.train), a: [] as number[], b: [] as number[] } }));
  const most = rounds(setup);
  const done = s.m.t >= most;
  const go = (count: number) => step(({ live }) => {
    live.m.setup = setup;
    const until = performance.now() + 30;
    for (let i = 0; i < count && live.m.t < most && (i === 0 || performance.now() < until); i++) {
      trainMore(live.m, d, rows.train, rows.check);
      live.a = [...live.a, lossOf(predictAll(live.m, pick(d.X, rows.train.slice(0, 400))), at(rows.train.slice(0, 400)), d.task)];
      live.b = [...live.b, lossOf(predictAll(live.m, pick(d.X, rows.check)), at(rows.check), d.task)];
    }
    return { live };
  });
  useTicker(p.playing && !done, () => go(5), 24);
  const model: Model = p.best && s.m.best ? { ...s.m, mlp: s.m.best.mlp } : s.m;
  const check = report(predictAll(model, pick(d.X, rows.check)), at(rows.check), d.task);
  const word = scoreName(d);
  const ready = most === 0 || s.m.t > 0;
  const saved = model.mlp && ready ? { recipe: d.recipe, task: d.task, mlp: model.mlp } : null;
  const wait = <p className="text-bench-soft">Train the model first, in step 3.</p>;
  const netOnly = <p className="text-bench-soft">This step works with a linear model or a network. Choose one below.</p>;
  return (
    <Bench p={p} steps={s.m.t}
      stage={
        <div className="space-y-5">
          {tabs}
          {p.view === "data" && start}
          {p.view === "look" && <Inspect d={d} columns={columns} sheet={sheet} out={list(p.out)} onOut={(o) => set({ out: JSON.stringify(o) })} />}
          {p.view === "train" && <div className="space-y-4">
            {most > 0 ? <Transport play="Train" playing={p.playing && !done} disabled={done} onPlay={(playing) => set({ playing })} onStep={() => go(1)} onReset={() => { restart(); set({ playing: false }); }} /> : <p className="text-sm text-bench-soft">{p.kind === "guess" ? "This model always gives the most common answer, or the average. Every other model has to beat it." : "This model does not train. It keeps all training rows and looks up the most similar ones."}</p>}
            {most > 0 && <Trend series={[{ v: s.a, color: C.pos, name: "training rows" }, { v: s.b, color: C.neg, name: "checking rows" }]} label="Loss during training" h={210} xName={p.kind === "forest" ? "trees" : "passes over the data"} />}
            <p className="text-sm text-bench-soft">{rows.train.length} rows to learn from, {rows.check.length} to check choices such as the learning rate, and {rows.test.length} kept for the final test. {d.X[0].length} numbers go in.{s.m.best && p.best ? ` The best moment so far was pass ${s.m.best.t}. Its weights are used.` : ""}</p>
          </div>}
          {p.view === "test" && (ready ? <Test key={id} m={model} d={d} sheet={sheet} rows={rows.test} busy={p.playing && !done} /> : <Box>{wait}</Box>)}
          {p.view === "adapt" && (!saved ? <Box>{isNet ? wait : netOnly}</Box> : <Adapt key={id} mlp={saved.mlp} d={d} setup={setup} table={p.table} columns={sheet.columns} test={rows.test} />)}
          {p.view === "shrink" && (!saved ? <Box>{isNet ? wait : netOnly}</Box> : <Shrink key={id} mlp={saved.mlp} d={d} rows={rows.test} />)}
          {p.view === "export" && (!saved ? <Box>{isNet ? wait : netOnly}</Box> : (
            <div className="space-y-4">
              <ul className="space-y-4 text-sm">
                {([
                  ["model.py", "A Python program", "Contains the model and the preparation of the columns. Needs only numpy. Run it with python model.py data.csv.", () => asPython(saved)],
                  ["model.onnx", "An ONNX file", `Runs in ONNX Runtime on phones, servers and in browsers. It expects the ${d.X[0].length} prepared numbers per row, in the order listed in the JSON file.`, () => asOnnx(saved)],
                  ["model.json", "The bare numbers", "Every weight, every average and every word list, to read or to load in a program of your own.", () => asJson(saved)],
                  ["train.py", "A PyTorch training job", "The same model as a program for a computer with a graphics card. For more data and larger networks, train there and not in the browser.", () => asJob(saved, setup, Math.max(10, s.m.best?.t ?? 50))],
                ] as [string, string, string, () => BlobPart][]).map(([name, title, about, make]) => <li key={name} className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-bench-deep p-4"><span className="min-w-56 flex-1"><b className="block text-base">{title}</b><span className="text-bench-soft">{about}</span></span><LabButton onClick={() => save(name, make())}><Download /> {name}</LabButton></li>)}
              </ul>
            </div>
          ))}
        </div>
      }
      readout={[{ label: d.task.kind === "class" ? "Right on checking rows" : "Variation explained, checking rows", value: ready ? pct(check.score) : "not trained", tone: "goal" }, ...(d.task.kind === "number" ? [{ label: "Typical error", value: ready ? fmt(check.typical, check.typical < 10 ? 2 : 0) : "–", tone: "pos" as const }] : []), { label: p.kind === "forest" ? "Trees" : "Passes", value: s.m.t }, { label: "Numbers in the model", value: sizeOfModel(model).toLocaleString("en") }]}
      say={p.view === "test" ? `The score that counts: ${word} on rows that played no part in training or in your choices. Look here last, and rarely.` : p.kind === "guess" ? "The model to beat. If yours is no better than this, it has learned nothing useful." : "Everything runs on this device: preparing the columns, training and testing. Keep runs with different models and compare them."}
    >
      <Choice label="Model" value={p.kind} options={KINDS} onChange={(kind) => set({ kind })} />
      {p.kind === "network" && <><Choice label="Activation" value={p.act} options={(["tanh", "relu", "gelu", "sigmoid"] as const).map((a) => [a, actName[a]] as const)} onChange={(act) => set({ act })} /><Slider label="Hidden layers" min={1} max={4} step={1} value={p.layers} onChange={(layers) => set({ layers })} /><Slider label="Units in each" min={2} max={64} step={2} value={p.units} onChange={(units) => set({ units })} /><Slider label="Dropout" min={0} max={0.6} step={0.05} value={p.dropout} show={pct} onChange={(dropout) => set({ dropout })} /></>}
      {isNet && <><Slider label="Learning rate" min={-4} max={-0.5} step={0.25} value={p.rate} show={(v) => fmt(10 ** v, 4)} onChange={(rate) => set({ rate })} /><Slider label="Penalty on large weights" min={0} max={0.05} step={0.001} value={p.decay} show={(v) => fmt(v, 3)} onChange={(decay) => set({ decay })} /><Toggle label="Use the best moment, not the last one" on={p.best} onChange={(best) => set({ best })} />{d.task.kind === "class" && <Toggle label="Show every class equally often" on={p.even} onChange={(even) => set({ even })} />}</>}
      {p.kind === "forest" && <><Slider label="Trees to grow" min={1} max={80} step={1} value={p.trees} onChange={(trees) => set({ trees })} /><Slider label="Questions per tree, at most" min={1} max={14} step={1} value={p.depth} onChange={(depth) => set({ depth })} /></>}
      {p.kind === "near" && <Slider label="Neighbours asked" min={1} max={50} step={1} value={p.k} onChange={(k) => set({ k })} />}
      <Slider label="Starting weights" min={1} max={9} step={1} value={p.seed} onChange={(seed) => set({ seed })} />
    </Bench>
  );
}

function Inspect({ d, columns, sheet, out, onOut }: { d: Ready; columns: Column[]; sheet: Sheet; out: string[]; onOut: (o: string[]) => void }) {
  const goal = sheet.columns.indexOf(d.task.target);
  // How well one column alone tells the target, by guessing the average of its group. Close to 1 is suspicious.
  const alone = useMemo(() => {
    const y: Vec[] = sheet.rows.map((r) => (d.task.kind === "class" ? d.task.classes.map((c) => +(c === r[goal])) : [Number(r[goal])]));
    return columns.map((c, i) => {
      if (i === goal || c.kind === "id") return 0;
      const groups = new Map<string, Vec[]>();
      sheet.rows.forEach((r, k) => { if (!r[goal]) return; const g = c.kind === "words" ? r[i] : r[i] === "" ? "missing" : String(Math.min(19, Math.floor(((Number(r[i]) - c.low) / (c.high - c.low || 1)) * 20))); groups.set(g, [...(groups.get(g) ?? []), y[k]]); });
      const all = [...groups.values()].flat();
      const vary = (v: Vec[]) => (v[0] ?? []).reduce((t, _, j) => { const m = v.reduce((a, q) => a + q[j], 0) / v.length; return t + v.reduce((a, q) => a + (q[j] - m) ** 2, 0); }, 0);
      return 1 - [...groups.values()].reduce((t, g) => t + vary(g), 0) / (vary(all) || 1);
    });
  }, [sheet, columns, d, goal]);
  const most = d.task.kind === "class" ? columns[goal].counts : [];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {columns.map((c, i) => {
        const top = Math.max(...c.counts.map((q) => q.n), 1);
        return (
          <Box key={c.name}>
            <div className="flex items-start justify-between gap-3"><b className={cn("text-base break-words", i === goal && "text-goal")}>{c.name}{i === goal && " (to predict)"}</b>
              {i !== goal && c.kind !== "id" && <Toggle label="use" on={!out.includes(c.name)} onChange={(on) => onOut(on ? out.filter((o) => o !== c.name) : [...out, c.name])} />}</div>
            <p className="mb-2 text-bench-soft">{c.kind === "id" ? "Different in every row, like a serial number. Left out, because nothing can be learned from it." : c.kind === "number" ? `${+c.low.toPrecision(4)} to ${+c.high.toPrecision(4)}, average ${+c.mid.toPrecision(4)}` : `${c.values.length} different entries`}{c.missing > 0 && <span className="text-pos">, {c.missing} missing</span>}</p>
            {c.kind === "number" ? <div className="flex h-14 items-end gap-0.5" role="img" aria-label={`How often each range of ${c.name} occurs`}>{c.counts.map((q) => <span key={q.name} title={`from ${q.name}: ${q.n}`} className={cn("flex-1 rounded-t-sm", i === goal ? "bg-goal" : "bg-neg")} style={{ height: `${(100 * q.n) / top}%` }} />)}</div>
              : c.kind === "words" && <Odds items={c.counts.slice(0, 5).map((q) => ({ name: q.name, p: q.n / sheet.rows.length, color: i === goal ? C.goal : C.neg }))} />}
            {i !== goal && c.kind !== "id" && <p className={cn("mt-2 text-xs", alone[i] > 0.95 ? "text-pos" : "text-bench-soft")}>{alone[i] > 0.95 ? "This column alone almost gives the answer. Would you really know it beforehand? If not, switch it off." : `On its own it explains ${pct(alone[i])} of the target.`}</p>}
          </Box>
        );
      })}
      {most.length > 0 && most[0].n > 0.75 * sheet.rows.length && <p className="text-sm text-pos sm:col-span-2">{pct(most[0].n / sheet.rows.length)} of the rows are “{most[0].name}”. A model that always says so is right that often. Watch the table of mix-ups in step 4, not only the share of right answers.</p>}
    </div>
  );
}

function Test({ m, d, sheet, rows, busy }: { m: Model; d: Ready; sheet: Sheet; rows: number[]; busy: boolean }) {
  const X = rows.map((i) => d.X[i]);
  const Y = rows.map((i) => d.Y[i]);
  const P = predictAll(m, X);
  const r = report(P, Y, d.task);
  const cls = d.task.kind === "class";
  const source = [...d.rows.train, ...d.rows.check, ...d.rows.test];
  const cost = P.map((q, i) => (cls ? -Math.log(Math.max(q[Y[i]], 1e-9)) : Math.abs(q[0] - Y[i])));
  const worst = range(P.length).filter((i) => !cls || argmax(P[i]) !== Y[i]).sort((a, b) => cost[b] - cost[a]).slice(0, 5);
  const relies = busy ? [] : reliance(m, d, rows);
  const [mine, setMine] = useState<Record<string, string>>(() => Object.fromEntries(sheet.columns.map((c, i) => [c, sheet.rows[source[rows[0]]][i]])));
  const answer = predictAll(m, [encodeRow(d.recipe, (c) => mine[c] ?? "")])[0];
  const real = Y.map((y) => inUnits(d, y));
  const [lo, hi] = [Math.min(...real), Math.max(...real)];
  return (
    <div className="space-y-4">
      <p className="text-lg"><b className="text-2xl text-goal tabular-nums">{pct(r.score)}</b> {cls ? `of ${rows.length} test rows are right` : `of the variation in ${rows.length} test rows is explained. The typical error is ${fmt(r.typical, r.typical < 10 ? 2 : 0)}.`}</p>
      <div className="grid gap-4 lg:grid-cols-2">
        {cls ? <Box title="Rows: what it really was. Columns: what the model said."><Cells label="Mix-ups" m={r.table} rows={d.task.classes} cols={d.task.classes} digits={0} size={56} /><div className="mt-4"><Table head={["class", "test rows", "found (recall)", "right when it says so (precision)"]} rows={r.each.map((e) => [e.name, e.n, pct(e.recall), pct(e.precision)])} /></div></Box>
          : <Plot x={[lo, hi]} y={[lo, hi]} w={460} h={400} xLabel="really" yLabel="predicted" label="Predicted against real values"><Seg a={[lo, lo]} b={[hi, hi]} color={C.goal} dash="5 5" />{P.map((q, i) => <Dot key={i} x={real[i]} y={Math.min(hi, Math.max(lo, inUnits(d, q[0])))} r={4} color={C.neg} opacity={0.7} />)}</Plot>}
        <Box title="What it relies on: how much the score drops when a column is shuffled">{busy ? <p>Measured when training stops.</p> : <Odds max={Math.max(0.01, ...relies.map((q) => q.cost))} items={relies.slice(0, 8).map((q) => ({ name: q.name, p: Math.max(0, q.cost), color: C.pos, note: fmt(q.cost * 100, 0) }))} />}</Box>
      </div>
      <Box title="Try a row of your own">
        <div className="grid gap-3 sm:grid-cols-3">{d.recipe.map((q) => <label key={q.from}><span className="mb-1 block truncate text-bench-soft">{q.from}</span>{q.kind === "number" ? <input inputMode="decimal" value={mine[q.from]} onChange={(e) => setMine({ ...mine, [q.from]: e.target.value })} className="h-10 w-full rounded-md border border-bench-line bg-bench px-2 text-base" /> : <select value={mine[q.from]} onChange={(e) => setMine({ ...mine, [q.from]: e.target.value })} className="h-10 w-full rounded-md bg-bench-raise px-2 text-base">{q.values.map((v) => <option key={v}>{v}</option>)}</select>}</label>)}</div>
        <div className="mt-4">{cls ? <Odds items={d.task.classes.map((name, i) => ({ name, p: answer[i], color: i === argmax(answer) ? C.goal : C.soft }))} /> : <p>{d.task.target}: <b className="text-xl text-goal">{saysWhat(d, answer)}</b></p>}</div>
      </Box>
      {worst.length > 0 && <Box title={cls ? "Its most confident mistakes" : "Its largest errors"}><Table head={["really", "it said", ...d.recipe.map((q) => q.from)]} rows={worst.map((i) => [saysWhat(d, cls ? d.task.classes.map((_, c) => +(c === Y[i])) : [Y[i]]), <b key="p" className="text-pos">{saysWhat(d, P[i])}{cls && ` (${pct(Math.max(...P[i]))} sure)`}</b>, ...d.recipe.map((q) => sheet.rows[source[rows[i]]][sheet.columns.indexOf(q.from)] || "missing")])} /></Box>}
    </div>
  );
}

function Adapt({ mlp, d, setup, table, columns, test }: { mlp: Mlp; d: Ready; setup: Setup; table: string; columns: string[]; test: number[] }) {
  const [few, setFew] = useState(40);
  const [frozen, setFrozen] = useState(0);
  const [file, setFile] = useState<Sheet | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ rows: [string, number, number][]; few: number; frozen: number } | null>(null);
  const later = useMemo(() => (table === "own" ? file : TABLES[table].make(500, 7, true)), [table, file]);
  const fresh = useMemo(() => {
    if (!later) return null;
    const at = new Map(later.columns.map((c, i) => [c, i]));
    const t = at.get(d.task.target);
    if (t === undefined || d.recipe.some((q) => !at.has(q.from))) return null;
    const good = later.rows.filter((r) => (d.task.kind === "class" ? d.task.classes.includes(r[t]) : r[t] !== "" && !Number.isNaN(Number(r[t]))));
    return { X: good.map((r) => encodeRow(d.recipe, (c) => r[at.get(c)!])), Y: good.map((r) => (d.task.kind === "class" ? d.task.classes.indexOf(r[t]) : (Number(r[t]) - d.task.mid) / d.task.spread)) };
  }, [later, d]);
  const mostFew = fresh ? Math.floor(fresh.X.length / 2) : 0;
  const n = Math.min(few, mostFew);
  const score = (m: Mlp, X: Mat, Y: Vec) => report(finish(X.map((x) => apply(m, x)), d.task), Y, d.task).score;
  const run = () => {
    if (!fresh) return;
    const [nx, ny] = [fresh.X.slice(mostFew), fresh.Y.slice(mostFew)];
    const [ox, oy] = [test.map((i) => d.X[i]), test.map((i) => d.Y[i])];
    const small = { X: fresh.X, Y: fresh.Y, task: d.task };
    const learn = (m: Mlp, rate: number, keep: number) => { const s = mlpAdam(m); const r = rng(3); for (let i = 0; i < 80; i++) mlpEpoch(m, s, small, range(n), { ...setup, rate, batch: 16 }, r, keep); return m; };
    const blank = makeModel({ ...d, X: fresh.X, Y: fresh.Y }, setup, range(n)).mlp!;
    const line = (name: string, m: Mlp): [string, number, number] => [name, score(m, nx, ny), score(m, ox, oy)];
    setDone({ few: n, frozen, rows: [line("The model as it is", mlp), line("Fine-tuned on the new rows", learn(copyMlp(mlp), setup.rate / 3, frozen)), line("A new model from the new rows alone", learn(blank, setup.rate, 0))] });
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-bench-soft">{table === "own" ? "Give it a second file with the same columns, for example from a later year or another city." : "The same table some years later: other prices, other habits. The old model meets it unprepared, and only a few new rows are available."}</p>
      {table === "own" && <FileButton onSheet={(s) => { setError(""); setFile(s); setDone(null); }} onError={setError}>{file ? file.name : "A second CSV file"}</FileButton>}
      {error && <p role="alert" className="text-sm text-pos">{error}</p>}
      {later && !fresh && <p role="alert" className="text-sm text-pos">The second file needs the same columns: {columns.join(", ")}.</p>}
      {fresh && <>
        <div className="grid gap-4 sm:grid-cols-2"><Slider label="New rows to learn from" min={10} max={Math.max(11, mostFew)} step={5} value={n} onChange={setFew} /><Slider label="First layers kept frozen" min={0} max={mlp.W.length - 1} step={1} value={Math.min(frozen, mlp.W.length - 1)} onChange={setFrozen} /></div>
        <LabButton primary onClick={run}>Fine-tune and compare</LabButton>
        {done && <Box title={`After 80 passes over ${done.few} new rows${done.frozen ? `, with ${done.frozen} layer${done.frozen > 1 ? "s" : ""} frozen` : ""}`}><Table wrap head={["", `new world, ${scoreName(d)}`, `old world, ${scoreName(d)}`]} rows={done.rows.map(([name, a, b]) => [name, <b key="a" className="text-goal">{pct(a)}</b>, pct(b)])} /><p className="mt-3 text-bench-soft">Measured on {fresh.X.length - mostFew} new rows and {test.length} old ones that none of the three has learned from. If the old world got worse, that is forgetting. A score below 0% means: worse than always guessing the average.</p></Box>}
      </>}
    </div>
  );
}

/** Microseconds for one prediction, measured for a fifth of a second. */
function timeOne(mlp: Mlp, X: Mat): number {
  const start = performance.now();
  let n = 0;
  while (performance.now() - start < 200) { for (const x of X) apply(mlp, x); n += X.length; }
  return (1000 * (performance.now() - start)) / n;
}
function Shrink({ mlp, d, rows }: { mlp: Mlp; d: Ready; rows: number[] }) {
  const [clock, setClock] = useState<number | null>(null);
  const X = rows.map((i) => d.X[i]);
  const Y = rows.map((i) => d.Y[i]);
  const lines = [32, 8, 6, 4, 3, 2].map((bits) => { const m = shrink(mlp, bits); return { bits, size: bytes(m, bits), score: report(finish(X.map((x) => apply(m, x)), d.task), Y, d.task).score }; });
  return (
    <div className="space-y-4">
      <Box title="Every weight rounded to fewer levels"><Table wrap head={["bits per weight", "levels", "size", `test rows, ${scoreName(d)}`, ""]} rows={lines.map((l) => [l.bits === 32 ? "32 (as trained)" : l.bits, l.bits === 32 ? "about 4 billion" : 2 ** l.bits - 1, size(l.size), <b key="s" className={l.score < lines[0].score - 0.03 ? "text-pos" : "text-goal"}>{pct(l.score)}</b>, <span key="b" className="hidden h-2.5 w-28 rounded-sm sm:block bg-bench-raise"><span className="block h-full rounded-sm bg-goal" style={{ width: pct(Math.max(0, l.score)) }} /></span>])} /></Box>
      <div className="flex flex-wrap items-center gap-3 text-sm"><LabButton onClick={() => setClock(timeOne(mlp, X))}><Timer /> Time a prediction on this device</LabButton>{clock !== null && <span><b className="text-goal">{fmt(clock, clock < 10 ? 2 : 0)} microseconds</b> per row, {Math.round(1e6 / clock).toLocaleString("en")} rows per second</span>}</div>
      <p className="text-sm text-bench-soft">The rounding and the scores are real. The size is what the rounded weights would take when packed. The time is for the full-precision model, one row after another. Phones and chips made for small numbers are where rounding also saves time.</p>
    </div>
  );
}
