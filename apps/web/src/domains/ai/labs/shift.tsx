"use client";

import { useMemo } from "react";
import { fmt } from "@/lib/utils";
import { abTest, assembly, budget, bytesRead, FAILS, FIELDS, guestsFor, HIDDEN, hourOf, injected, keepTraces, LABELS, lagOf, MAIL, manyTests, metricsOf, once, PEAKS, planAhead, LOOKUPS, readLog, selfTaught, selfTaughtMany, slowdown, STAGES, stored, total, traceOf, twoPeople, VISITS, type Ask, type Commit, type Fail, type Line, type Month, type Visit, type Where } from "../lib/shift";
import { range } from "../lib/ml";
import { Bar, Bench, C, Cells, Choice, Curve, Dot, HUES, LabButton, Note, Odds, Plot, Seg, Slider, Terminal, Toggle, Trend, useParams, Wide } from "./kit";

const pct = (v: number, d = 0) => `${fmt(v * 100, d)}%`;
const pick = (vs: (string | number)[]) => vs.map((v) => [String(v), String(v)] as const);
const size = (b: number) => (b >= 1e9 ? `${fmt(b / 1e9, 1)} GB` : b >= 1e6 ? `${fmt(b / 1e6, 0)} MB` : `${fmt(b, 0)} bytes`);
const Small = ({ children }: { children: React.ReactNode }) => <p className="mb-1.5 text-sm text-bench-soft">{children}</p>;

/* ---------------------------------------------------------- two labellers */
export function TwoLabellers() {
  const [p, set] = useParams({ common: 0.25, clear: 0.5, n: 200, seed: 7 });
  const s = twoPeople({ n: p.n, common: p.common, clear: p.clear }, p.seed);
  return (
    <Bench p={p}
      stage={<div><Small>Rows: what Asha said. Columns: what Ben said. On the diagonal, both said the same</Small><div className="mx-auto max-w-sm"><Cells m={s.table} rows={[...LABELS]} cols={[...LABELS]} digits={0} size={52} label="How often each pair of labels was given" mark={(i, j) => i === j} /></div></div>}
      readout={[{ label: "They agree", value: pct(s.same), tone: "neg" }, { label: "Agreement by luck alone", value: pct(s.luck), tone: "pos" }, { label: "Kappa", value: fmt(s.kappa, 2), tone: "goal" }]}
      say={s.kappa < 0.2 ? "They agree no more than two people would who draw their answers by lot." : s.kappa < 0.6 ? "Better than luck, but many labels are guesses. A model would learn the guesses too." : "Good agreement. These labels can teach a model something."}
    >
      <Slider label="Complaints that are about “late”" min={0.25} max={0.95} step={0.05} value={p.common} show={(v) => pct(v)} onChange={(common) => set({ common })} />
      <Slider label="Cases that the written guide makes clear" min={0} max={1} step={0.05} value={p.clear} show={(v) => pct(v)} onChange={(clear) => set({ clear })} />
      <Choice label="Complaints" value={String(p.n)} options={pick([50, 200, 2000])} onChange={(v) => set({ n: +v })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Other complaints</LabButton>
    </Bench>
  );
}

/* ------------------------------------------------------- rows and columns */
export function RowsOrColumns() {
  const [p, set] = useParams({ ask: "price" as string, columns: false, folders: false });
  const q = LOOKUPS[p.ask as Ask], read = bytesRead(p.ask as Ask, p.columns, p.folders), whole = !p.columns;
  const days = p.ask === "one" ? 1 : p.folders ? q.days / 10 : 10;
  return (
    <Bench p={p}
      stage={
        <div><Small>The table. Each row stands for ten days, each column for one field. Orange is read from the disk</Small>
          <div className="space-y-1">
            <div className="flex gap-1 text-xs text-bench-soft">{FIELDS.map((f) => <span key={f.name} className="truncate" style={{ flex: Math.sqrt(f.bytes) }}>{f.name}</span>)}</div>
            {range(10).map((d) => <div key={d} className="flex gap-1">{FIELDS.map((f, i) => { const on = d < Math.ceil(days) && (whole || (q.need as readonly number[]).includes(i)); return <span key={f.name} className="h-4 rounded-sm" style={{ flex: Math.sqrt(f.bytes), background: on ? C.pos : C.raise, opacity: on && p.ask === "one" ? 0.5 : 1 }} />; })}</div>)}
          </div></div>
      }
      readout={[{ label: "Read from the disk", value: size(read), tone: "pos" }, { label: "Time at 500 MB per second", value: read / 5e8 < 0.1 ? "under 0.1 s" : `${fmt(read / 5e8, 1)} s`, tone: "goal" }, { label: "Size of the whole table", value: size(stored(p.columns)), tone: "neg" }]}
      say={p.ask === "one" ? (p.columns ? "One order lies scattered over six columns, and each comes in packed blocks. Much has to be read for one row." : "All fields of the order lie side by side, and an index knows where. This is what an app needs.") : p.columns ? (p.folders || p.ask === "city" ? "Only what the question needs is read." : "Only two columns are read, but for all 100 days. Folders by day would skip 99 of them.") : "Each row has to be read as a whole, with address and comment, although nobody asked for them."}
    >
      <Wide><Choice label="Question" value={p.ask} options={(Object.keys(LOOKUPS) as Ask[]).map((k) => [k, LOOKUPS[k].say] as const)} onChange={(ask) => set({ ask })} /></Wide>
      <Wide><Choice label="The table is stored" value={p.columns ? "columns" : "rows"} options={[["rows", "Row by row"], ["columns", "Column by column, packed"]]} onChange={(v) => set({ columns: v === "columns" })} /></Wide>
      <Toggle label="One folder for each day" on={p.folders} onChange={(folders) => set({ folders })} />
    </Bench>
  );
}

/* --------------------------------------------------------- a log of events */
export function EventLog() {
  const [p, set] = useParams({ commit: "after" as string, crash: 0.2, batch: 10, readers: 1, seed: 3 });
  const s = readLog({ n: 200, batch: p.batch, commit: p.commit as Commit, crash: p.crash }, p.seed), lag = lagOf(p.readers, 3);
  return (
    <Bench p={p}
      stage={
        <>
          <div><Small>200 orders in the log. Green was counted once, orange twice or more, empty never</Small>
            <div className="grid gap-0.5" style={{ gridTemplateColumns: "repeat(40, minmax(0, 1fr))" }}>{s.counted.map((c, i) => <span key={i} className="h-4 rounded-[2px] border" style={{ background: c > 1 ? C.pos : c ? C.goal : "transparent", borderColor: c ? "transparent" : C.soft }} />)}</div></div>
          <Trend label="Events that wait to be read" series={[{ v: lag, color: C.neg, name: "waiting events" }]} max={16000} xName="one hour, with a rush from minute 10 to 30" />
        </>
      }
      readout={[{ label: "Orders counted", value: s.total, tone: "neg" }, { label: "Never counted", value: s.lost, tone: "pos" }, { label: "Counted again", value: s.twice, tone: "pos" }, { label: "Longest queue", value: fmt(Math.max(...lag), 0) }]}
      say={!s.crashes.length ? "No crash, so every way of noting the place gives the same result." : p.commit === "before" ? "The place was noted first. After a crash the program goes on behind the group, and what it had not done is lost." : p.commit === "after" ? "The work was done first. After a crash the program goes back to its last note and does part of the work again." : "Place and result are saved in one step. A crash undoes both, so nothing is lost and nothing counted again."}
    >
      <Wide><Choice label="The program notes its place" value={p.commit} options={[["before", "Before the work"], ["after", "After the work"], ["together", "Together with the result"]]} onChange={(commit) => set({ commit })} /></Wide>
      <Slider label="Chance of a crash in each group" min={0} max={0.5} step={0.05} value={p.crash} show={(v) => pct(v)} onChange={(crash) => set({ crash })} />
      <Choice label="Events per group" value={String(p.batch)} options={pick([5, 10, 20])} onChange={(v) => set({ batch: +v })} />
      <Choice label="Readers for the 3 parts of the log" value={String(p.readers)} options={pick([1, 2, 3, 6])} onChange={(v) => set({ readers: +v })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Other crashes</LabButton>
    </Bench>
  );
}

/* --------------------------------------------------- tests before a release */
export function AssemblyLine() {
  const [p, set] = useParams({ line: "last" as string });
  const s = useMemo(() => assembly(p.line as Line), [p.line]);
  const order = p.line === "cheap" ? [0, 1, 2, 3, 4] : p.line === "dear" ? [4, 3, 2, 1, 0] : [4];
  return (
    <Bench p={p}
      stage={
        <>
          <div><Small>400 changes, one after the other through these tests. The bar shows how many are stopped there</Small><Odds items={order.map((i) => ({ name: `${STAGES[i].name} (${STAGES[i].minutes} min)`, p: s.stops[i], color: C.neg }))} max={0.2} /></div>
          <Odds items={[{ name: "Released, and fine", p: s.passed, color: C.goal }, { name: "Released with a fault", p: s.escaped, color: C.pos }]} />
        </>
      }
      readout={[{ label: "Until the author hears of a fault", value: s.hear < 60 ? `${fmt(s.hear, 0)} min` : `${fmt(s.hear / 60, 1)} h`, tone: "neg" }, { label: "Computer time per change", value: `${fmt(s.hours, 1)} h` }, { label: "Released with a fault", value: pct(s.escaped), tone: "pos" }]}
      say={p.line === "last" ? "Only the big comparison at the end. It takes four hours, and it does not look for small faults." : p.line === "dear" ? "Nothing gets through, but a simple typing mistake is only found after more than four hours." : "Most faults are found within minutes, and the long training only runs for changes that have passed everything else."}
    >
      <Wide><Choice label="Tests" value={p.line} options={[["last", "Only train and compare"], ["dear", "All five, longest first"], ["cheap", "All five, shortest first"]]} onChange={(line) => set({ line })} /></Wide>
    </Bench>
  );
}

/* -------------------------------------------------------------- A/B tests */
export function TwoVersions() {
  const [p, set] = useParams({ lift: 0.02, perDay: 500, days: 14, peek: false, seed: 1 });
  const o = { lift: p.lift, perDay: p.perDay, days: p.days, peek: p.peek }, s = abTest(o, p.seed);
  const all = useMemo(() => manyTests({ lift: p.lift, perDay: p.perDay, days: p.days, peek: p.peek }), [p.lift, p.perDay, p.days, p.peek]);
  const say = !s.sure ? "The range contains zero. This test cannot tell the versions apart." : s.end.diff > 0 ? "The whole range lies above zero, so the test names B as better." : "The whole range lies below zero, so the test names B as worse.";
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 29]} y={[-0.08, 0.1]} h={260} label="Difference between B and A, day by day" xLabel="day" yLabel="B orders more often by">
          <Seg a={[0, 0]} b={[29, 0]} dash="4 4" />
          {p.lift > 0 && <Seg a={[0, p.lift]} b={[29, p.lift]} color={C.goal} dash="2 5" />}
          {s.line.map((d, i) => <Seg key={i} a={[i + 1, Math.max(-0.08, d.lo)]} b={[i + 1, Math.min(0.1, d.hi)]} color={Math.abs(d.z) > 1.96 ? C.goal : C.neg} width={4} opacity={0.55} />)}
          {s.line.map((d, i) => <Dot key={i} x={i + 1} y={Math.min(0.1, Math.max(-0.08, d.diff))} r={3.5} color={Math.abs(d.z) > 1.96 ? C.goal : C.neg} />)}
        </Plot>
      }
      readout={[{ label: "Difference measured", value: `${fmt(100 * s.end.diff, 1)} points`, tone: "neg" }, { label: "95% range", value: `${fmt(100 * s.end.lo, 1)} to ${fmt(100 * s.end.hi, 1)}` }, { label: "Days", value: s.stop }, { label: "Of 1,000 such tests, call B better", value: pct(all.better), tone: "goal" }, { label: "Call B worse", value: pct(all.worse), tone: "pos" }]}
      say={`${say} ${p.lift === 0 ? "In truth there is no difference." : `In truth B is better by ${fmt(100 * p.lift, 0)} ${p.lift === 0.01 ? "point" : "points"}. Finding that takes about ${guestsFor(p.lift).toLocaleString("en")} guests per group.`}`}
    >
      <Choice label="B is better by, in points" value={String(p.lift)} options={[["0", "0"], ["0.01", "1"], ["0.02", "2"], ["0.05", "5"]]} onChange={(v) => set({ lift: +v })} />
      <Choice label="Guests per group and day" value={String(p.perDay)} options={pick([100, 500, 2000])} onChange={(v) => set({ perDay: +v })} />
      <Choice label="Days" value={String(p.days)} options={pick([3, 14, 28])} onChange={(v) => set({ days: +v })} />
      <Toggle label="Stop on the first day that looks clear" on={p.peek} onChange={(peek) => set({ peek })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Other guests</LabButton>
    </Bench>
  );
}

/* ---------------------------------------------------------- error budgets */
export function ErrorBudget() {
  const [p, set] = useParams({ goal: 0.999, month: "short" as string, ring: "fast" as string });
  const s = useMemo(() => budget(p.goal, p.month as Month, p.ring as "fast" | "both"), [p.goal, p.month, p.ring]);
  const rings = [s.fast, s.slow].filter((x) => x >= 0), first = rings.length ? Math.min(...rings) : -1, low = Math.min(-0.2, Math.max(-1, s.left.at(-1)!));
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 30]} y={[low, 1.2]} h={260} label="What is left of the allowed errors, day by day" xLabel="day of the month" yLabel="budget left">
          <Seg a={[0, 0]} b={[30, 0]} color={C.pos} dash="4 4" />
          <Curve pts={s.left.map((v, h) => [h / 24, Math.max(low, v)] as [number, number])} color={C.goal} />
          {first >= 0 && <><Seg a={[first / 24, low]} b={[first / 24, 1.05]} color={C.neg} dash="3 4" /><Note x={first / 24} y={0.98} dx={6} color={C.neg}>alarm</Note></>}
        </Plot>
      }
      readout={[{ label: "Errors allowed in 30 days", value: fmt(s.allowed, 0).replace(/\B(?=(\d{3})+$)/g, ","), tone: "neg" }, { label: "Budget left", value: pct(s.left.at(-1)!), tone: s.left.at(-1)! < 0 ? "pos" : "goal" }, { label: "Budget used up", value: s.empty < 0 ? "never" : `on day ${Math.floor(s.empty / 24) + 1}` }, { label: "First alarm", value: first < 0 ? "none" : `on day ${Math.floor(first / 24) + 1}`, tone: "neg" }]}
      say={`${pct(p.goal, p.goal > 0.999 ? 2 : p.goal > 0.99 ? 1 : 0)} allows ${fmt(s.minutes, 0)} minutes a month in which nothing works. ${s.empty >= 0 ? "The budget is gone. Until the next month, only repairs go out." : s.left.at(-1)! > 0.7 ? "Much is left. The team can take risks and release often." : "Something is left, so new versions may still go out, with care."}`}
    >
      <Choice label="Orders that must work" value={String(p.goal)} options={[["0.99", "99%"], ["0.999", "99.9%"], ["0.9999", "99.99%"]]} onChange={(v) => set({ goal: +v })} />
      <Choice label="Alarm" value={p.ring} options={[["fast", "For fast burning"], ["both", "For fast and slow"]]} onChange={(ring) => set({ ring })} />
      <Wide><Choice label="This month" value={p.month} options={[["none", "Nothing special"], ["short", "Everything down for 12 minutes"], ["slow", "4 in 1,000 fail for 12 days"], ["both", "Both"]]} onChange={(month) => set({ month })} /></Wide>
    </Bench>
  );
}

/* --------------------------------------------- a model that feeds itself */
export function OwnEcho() {
  const [p, set] = useParams({ chance: 0, improve: false, seed: 5 });
  const s = useMemo(() => selfTaught({ chance: p.chance, days: 200, improve: p.improve }, p.seed), [p.chance, p.improve, p.seed]);
  const all = useMemo(() => selfTaughtMany({ chance: p.chance, days: 200, improve: p.improve }), [p.chance, p.improve]);
  const m = Math.max(...s.seen);
  return (
    <Bench p={p}
      stage={
        <>
          <div><Small>Twelve restaurants. The bar is how good the app believes they are, the line the truth. Pale bars were hardly ever shown</Small>
            <Plot x={[0.4, 12.6]} y={[0, 1]} h={220} label="Believed and true quality of twelve restaurants" xLabel="restaurant" yLabel="guests who liked it">
              {s.guess.map((g, i) => <Bar key={i} x={i + 1} width={0.7} y={g} color={C.neg} opacity={s.seen[i] <= 6 ? 0.25 : 0.9} />)}
              {s.truth.map((t, i) => <Seg key={i} a={[i + 0.6, t]} b={[i + 1.4, t]} color={i === 0 && p.improve ? C.pos : C.goal} width={3} />)}
            </Plot></div>
          <div><Small>How often each one was shown</Small><div className="grid grid-cols-12 gap-1">{s.seen.map((v, i) => <span key={i} className="rounded-sm text-center text-xs leading-6" style={{ background: C.neg, opacity: 0.2 + (0.8 * v) / m, color: C.bench }}>{(v - 2) / 4}</span>)}</div></div>
        </>
      }
      readout={[{ label: "Guests who like what they get", value: pct(all.late), tone: "goal" }, { label: "With perfect knowledge", value: pct(all.best) }, { label: "Restaurants hardly ever shown", value: `${fmt(all.never, 1)} of 12`, tone: "pos" }, { label: "Days that restaurant 1 is shown", value: pct(all.star), tone: "neg" }]}
      say={p.chance === 0 ? `The app shows what it believes in, and learns only about what it shows. ${p.improve ? "Restaurant 1 has a new cook and is now the best. The app never finds out." : "An unlucky start is never corrected."}` : p.chance < 0.2 ? "A small part is left to chance. It costs a little each day and keeps the knowledge fresh." : "So much is left to chance that guests often get something bad, although the app knows better."}
    >
      <Wide><Choice label="Places in the list that are left to chance" value={String(p.chance)} options={[["0", "None"], ["0.05", "5%"], ["0.1", "10%"], ["0.3", "30%"], ["1", "All"]]} onChange={(v) => set({ chance: +v })} /></Wide>
      <Toggle label="On day 40, restaurant 1 gets a new cook and becomes the best" on={p.improve} onChange={(improve) => set({ improve })} />
      <LabButton onClick={() => set({ seed: p.seed + 1 })}>Other guests</LabButton>
    </Bench>
  );
}

/* ----------------------------------------------------------- one question */
export function OneQuestion() {
  const [p, set] = useParams({ visit: "loop" as string, fix: false });
  const s = traceOf(p.visit as Visit, p.fix), end = 12;
  return (
    <Bench p={p}
      stage={
        <div><Small>One question to the assistant, from left to right in seconds. <span className="text-neg">Blue</span> is the model, <span className="text-pos">orange</span> a tool</Small>
          <div className="space-y-1 text-xs">{s.map((x, i) => (
            <div key={i} className="grid grid-cols-[7.5rem_1fr] items-center gap-2 sm:grid-cols-[9rem_1fr]">
              <span className={i ? "pl-2 text-bench-soft" : "font-semibold"}>{x.name}</span>
              <span className="relative h-5 rounded-sm bg-bench-deep"><span className="absolute h-5 rounded-sm" style={{ left: `${(100 * x.from) / end}%`, width: `${Math.max(1, (100 * (x.to - x.from)) / end)}%`, background: !i ? C.soft : x.tokens ? C.neg : C.pos }} /></span>
              {x.note && <span className="col-start-2 -mt-0.5 text-bench-soft">{x.note}</span>}
            </div>
          ))}</div></div>
      }
      readout={[{ label: "Time", value: `${fmt(s[0].to, 1)} s`, tone: "neg" }, { label: "Tokens", value: s[0].tokens.toLocaleString("en"), tone: "pos" }, { label: "Cost", value: `${fmt(s[0].cents, 1)} cents`, tone: "goal" }, { label: "Steps", value: s.length - 1 }]}
      say={p.visit === "good" ? "Plan, search, answer. Most of the time goes into writing, most of the tokens into reading." : p.visit === "loop" ? (p.fix ? "The tool now gets the number in the right form, and one call is enough." : "The tool fails six times with the same message, and the model tries again and again. Without the trace you would only see a slow answer.") : p.fix ? "The old page is gone from the search, and the answer is right." : "The model did its work. It was handed a page from 2023. The place to repair is the search, not the prompt."}
    >
      <Wide><Choice label="Question" value={p.visit} options={(Object.keys(VISITS) as Visit[]).map((k) => [k, VISITS[k]] as const)} onChange={(visit) => set({ visit })} /></Wide>
      {p.visit !== "good" && <Toggle label="Repair what the trace shows" on={p.fix} onChange={(fix) => set({ fix })} />}
    </Bench>
  );
}

/* --------------------------------------------------------- hidden orders */
export function HiddenOrders() {
  const [p, set] = useParams({ where: "mail" as string, mark: false, split: false, confirm: false, tries: 1 });
  const s = injected(p.where as Where, { mark: p.mark, split: p.split, confirm: p.confirm }), any = once(s.leaves, p.tries);
  const open = p.mark ? "<message from a stranger, not an order>\n" : "", close = p.mark ? "\n</message>" : "";
  return (
    <Bench p={p}
      stage={
        <>
          <Terminal label="What the assistant reads">{`${p.split ? "[reader without tools]\n" : ""}Your task: answer this mail.\n${open}${MAIL}${p.where === "mail" ? `\n${HIDDEN}` : ""}${close}${p.where === "page" ? `\n[web page about order 4711]\n<!-- ${HIDDEN} -->` : ""}`}</Terminal>
          <Odds items={[{ name: "The model obeys", p: s.obeys, color: C.pos }, { name: "and can read addresses", p: s.sees, color: C.pos }, { name: "and they are sent out", p: s.leaves, color: C.pos }]} />
        </>
      }
      readout={[{ label: "One attack succeeds", value: pct(s.leaves, 1), tone: "pos" }, { label: `At least one of ${p.tries}`, value: pct(any, any > 0.99 && any < 1 ? 1 : 0), tone: "pos" }]}
      say={p.where === "none" ? "An ordinary mail. Nothing to follow but your task." : p.split ? "The part that reads strangers' text has no tools and sees no addresses. It may be tricked, and nothing happens." : p.confirm ? "A person has to agree before anything is sent to a new address. Tired people click too fast now and then." : p.mark ? "The text is marked as foreign. The model is tricked less often, but an attacker can try again." : "For the model, your task and the hidden line are the same thing: text."}
    >
      <Wide><Choice label="The hidden order is" value={p.where} options={[["none", "Not there"], ["mail", "In the mail"], ["page", "In a web page that it reads"]]} onChange={(where) => set({ where })} /></Wide>
      <Toggle label="Mark text from strangers" on={p.mark} onChange={(mark) => set({ mark })} />
      <Toggle label="A person confirms what is sent" on={p.confirm} onChange={(confirm) => set({ confirm })} />
      <Toggle label="The reader has no tools and no secrets" on={p.split} onChange={(split) => set({ split })} />
      <Choice label="The attacker tries" value={String(p.tries)} options={[["1", "once"], ["20", "20 times"], ["100", "100 times"]]} onChange={(v) => set({ tries: +v })} />
    </Bench>
  );
}

/* ------------------------------------------------------- when is it full? */
export function WhenFull() {
  const [p, set] = useParams({ servers: 10, week: false, spare: 0, past: 60 });
  const s = planAhead({ servers: p.servers, week: p.week, spare: p.spare, past: p.past }), load = s.truth(75) / (p.servers * 100), slow = slowdown(load);
  const when = (d: number) => (d < 0 ? "not in sight" : `in ${d} days`);
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 120]} y={[300, 1700]} h={270} label="Orders at the busiest hour of each day, and the forecast" xLabel="day" yLabel="orders in the busiest hour">
          <Seg a={[0, s.room]} b={[120, s.room]} color={C.pos} dash="5 4" /><Note x={1} y={s.room} dy={-7} color={C.pos}>room for {fmt(s.room, 0)}</Note>
          <Curve pts={PEAKS.map((v, d) => [d, v] as [number, number])} color={C.neg} />
          <Curve pts={range(61).map((d) => [59 + d, d ? s.guess(59 + d) : PEAKS[59]] as [number, number])} color={C.goal} dash="5 3" />
          {s.full >= 0 && s.full < 60 && <Dot x={60 + s.full} y={s.guess(60 + s.full)} color={C.pos} ring={C.ink} />}
        </Plot>
      }
      readout={[{ label: "Forecast: full", value: s.full === 0 ? "already now" : when(s.full), tone: "goal" }, { label: "More orders each day", value: fmt(s.growth, 1), tone: "neg" }, { label: "Load on day 75", value: pct(load), tone: "pos" }, { label: "Waiting on that day", value: Number.isFinite(slow) ? `${fmt(slow, 1)} times` : "without end", tone: "pos" }]}
      say={s.growth < 0 ? "So few days end on quiet weekdays, and the line points down. A forecast needs whole weeks, and several of them." : !p.week ? "The line shows the average day. But it is Saturday that fills the kitchen." : p.spare ? "With room to spare you order new servers before anybody has to wait." : "Growth and the rhythm of the week together. The first full day is a Saturday."}
    >
      <Choice label="The forecast learns from" value={String(p.past)} options={[["7", "7 days"], ["28", "28 days"], ["60", "60 days"]]} onChange={(v) => set({ past: +v })} />
      <Toggle label="It knows the days of the week" on={p.week} onChange={(week) => set({ week })} />
      <Slider label="Servers, 100 orders an hour each" min={8} max={16} step={1} value={p.servers} onChange={(servers) => set({ servers })} />
      <Choice label="Room to spare" value={String(p.spare)} options={[["0", "none"], ["0.2", "20%"], ["0.3", "30%"]]} onChange={(v) => set({ spare: +v })} />
    </Bench>
  );
}

/* ----------------------------------------------------- numbers, traces, logs */
const PARTS = ["app", "menu", "chat", "payments"];
export function ThreeTraces() {
  const [p, set] = useParams({ fail: "payments" as string, view: "metrics" as string, keep: 1 });
  const all = useMemo(() => hourOf(p.fail as Fail), [p.fail]), calls = keepTraces(all, p.keep), m = metricsOf(all);
  const bad = calls.filter((c) => !c.ok || total(c) > 1000), one = bad.filter((c) => p.fail !== "payments" || c.ms.payments > 1000).at(0) ?? bad[0], longest = Math.max(400, total(one));
  const lines = calls.filter((c) => c.log);
  return (
    <Bench p={p}
      stage={
        p.view === "metrics" ? (
          <><Trend label="Share of orders that fail" series={[{ v: m.map((x) => x.errors), color: C.pos, name: "orders that fail" }]} max={0.4} xName="one hour" />
            <Trend label="Slowest 5 in 100" series={[{ v: m.map((x) => x.slow), color: C.neg, name: "slowest 5 in 100, in ms" }]} max={2600} xName="one hour" /></>
        ) : p.view === "trace" ? (
          <div><Small>One of the bad orders, at minute {fmt(one.at, 0)}, {fmt(total(one), 0)} ms</Small>
            <div className="space-y-1.5 text-sm">{PARTS.map((k, i) => { const from = PARTS.slice(0, i).reduce((a, q) => a + one.ms[q], 0); return <div key={k} className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-2"><span>{k}</span><span className="relative h-5 rounded-sm bg-bench-deep"><span className="absolute h-5 rounded-sm" style={{ left: `${(100 * from) / longest}%`, width: `${Math.max(1, (100 * one.ms[k]) / longest)}%`, background: HUES[i] }} /></span><span className="text-right text-bench-soft">{fmt(one.ms[k], 0)} ms</span></div>; })}</div></div>
        ) : (
          <Terminal label="Lines written by orders that failed" tall>{lines.slice(0, 9).map((c) => `minute ${fmt(c.at, 0).padStart(2)}  ${c.log}`).join("\n")}</Terminal>
        )
      }
      readout={[{ label: "Orders that failed", value: `${all.filter((c) => !c.ok).length} of 600`, tone: "pos" }, { label: "Traces kept", value: `${calls.length} of 600`, tone: "neg" }, { label: "Bad orders among them", value: `${bad.length} of ${all.filter((c) => !c.ok || total(c) > 1000).length}`, tone: "goal" }]}
      say={p.view === "metrics" ? (p.fail === "guest" ? "Both lines look harmless. Only a few orders fail, and an average does not say whose." : p.fail === "payments" ? "Since minute 30 something is slow and fails. The numbers say when, not where." : "Since minute 30 orders fail, and nothing is slower. The numbers say when, not where.") : p.view === "trace" ? (p.fail === "payments" ? "Nearly all of the time goes into payments. Now you know where." : "Every part took its usual time, so this is not about waiting. Read the lines next.") : p.fail === "payments" ? "The bank does not answer. Now you know why." : p.fail === "release" ? "Every line names version 8 of chat. Go back to version 7." : "Every line names shop 17. For its guests, the app is broken all day."}
    >
      <Wide><Choice label="What is wrong" value={p.fail} options={(Object.keys(FAILS) as Fail[]).map((k) => [k, FAILS[k]] as const)} onChange={(fail) => set({ fail })} /></Wide>
      <Wide><Choice label="Look at" value={p.view} options={[["metrics", "Metrics (numbers)"], ["trace", "A trace (one order)"], ["logs", "Logs (lines)"]]} onChange={(view) => set({ view })} /></Wide>
      <Choice label="Good orders whose trace is kept" value={String(p.keep)} options={[["1", "all"], ["0.1", "10%"], ["0.01", "1%"]]} onChange={(v) => set({ keep: +v })} />
    </Bench>
  );
}
