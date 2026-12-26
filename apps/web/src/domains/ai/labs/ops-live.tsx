"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { askBoth, bill, CALLS, CAUSES, causesLeft, CURES, guard, HOURS, INCIDENTS, look, PLACE, PROMPTS, SCREENS, shiftOf, storm, TOPICS, TRAFFIC, triage, watch, type Cause, type Method, type Prompt, type Rights, type Screen } from "../lib/ops";
import { range } from "../lib/ml";
import { Bench, C, Choice, Curve, LabButton, Note, Odds, Plot, Seg, Slider, Terminal, Toggle, useFrame, useParams, Wide } from "./kit";

const BAD = "#ff6b6b";
const pct = (v: number, d = 0) => `${(100 * v).toFixed(d)}%`;
const cents = (v: number) => `${(100 * v).toFixed(1)} ct`;

/** The same questions to two versions of a prompt. */
export function PromptTests() {
  const [p, set] = useParams({ prompt: "brief" as string, n: 200, judge: 0, topics: false });
  const r = useMemo(() => askBoth({ prompt: p.prompt as Prompt, n: p.n, judge: p.judge }), [p.prompt, p.n, p.judge]);
  const worst = r.by.reduce((a, b, i) => (b.after - b.before < r.by[a].after - r.by[a].before ? i : a), 0);
  const size = p.n > 250 ? "size-2" : "size-3";
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3 rounded-lg bg-bench-deep p-3">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">{([["bg-goal", "fixed"], ["bg-[#ff6b6b]", "broken"], ["bg-bench-line", "right in both"], ["bg-bench-soft", "wrong in both"]] as const).map(([c, t]) => <li key={t} className="flex items-center gap-2"><span className={cn("size-3 rounded-sm", c)} />{t}</li>)}</ul>
          {(p.topics ? range(TOPICS.length) : [-1]).map((t) => (
            <div key={t}>
              {t >= 0 && <p className="mb-1 flex justify-between text-sm"><b>{TOPICS[t]}</b><span className="text-bench-soft tabular-nums">{pct(r.by[t].before)} → {pct(r.by[t].after)}</span></p>}
              <div className="flex flex-wrap gap-1" role="img" aria-label={t < 0 ? `${r.won} fixed, ${r.lost} broken` : `${TOPICS[t]}: ${pct(r.by[t].before)} before, ${pct(r.by[t].after)} after`}>{r.items.filter((x) => t < 0 || x.topic === t).map((x, i) => <span key={i} className={cn("rounded-[2px]", size, x.before ? (x.after ? "bg-bench-line" : "bg-[#ff6b6b]") : x.after ? "bg-goal" : "bg-bench-soft")} />)}</div>
            </div>
          ))}
        </div>
      }
      readout={[{ label: "Old prompt passes", value: pct(r.before, 1) }, { label: "New prompt passes", value: pct(r.after, 1), tone: "pos" }, { label: "Fixed", value: r.won, tone: "goal" }, { label: "Broken", value: r.lost, tone: "neg" }, { label: "Could be luck", value: r.luck < 0.01 ? "under 1%" : pct(r.luck) }]}
      say={p.prompt === "old" ? (p.judge ? "Both prompts are the same. Every difference you see comes from the judge." : "The same prompt twice, and no difference. Good: the test itself is quiet.") : !p.topics ? "Overall numbers only. Before you decide, look at the topics one by one." : r.by[worst].after - r.by[worst].before < -0.15 ? `“${TOPICS[worst]}” fell from ${pct(r.by[worst].before)} to ${pct(r.by[worst].after)}. The other topics hide it in the total.` : "No topic has lost much. This change can go on to a small share of real guests."}
    >
      <Wide><Choice label="New prompt" value={p.prompt as Prompt} options={(Object.keys(PROMPTS) as Prompt[]).map((k) => [k, PROMPTS[k]] as const)} onChange={(prompt) => set({ prompt })} /></Wide>
      <Slider label="Questions in the test set" min={50} max={500} step={50} value={p.n} onChange={(n) => set({ n })} />
      <Slider label="The judge is wrong in" min={0} max={0.3} step={0.05} value={p.judge} show={(v) => pct(v)} onChange={(judge) => set({ judge })} />
      <Wide><Toggle label="Show each topic" on={p.topics} onChange={(topics) => set({ topics })} /></Wide>
    </Bench>
  );
}

/** What one question to the assistant costs, and what for. */
export function LlmBill() {
  const [p, set] = useParams({ steps: 4, docs: 8, answer: 300, cache: false, small: 0 });
  const b = useMemo(() => bill(p), [p]);
  const parts = [["Instructions", b.parts.fixed, C.neg], ["Documents", b.parts.docs, C.pos], ["Earlier steps", b.parts.history, "#e79bff"], ["Written text", b.parts.out, C.goal]] as const;
  const top = Math.max(0.04, ...parts.map((x) => x[1]));
  return (
    <Bench p={p}
      stage={<div className="rounded-lg bg-bench-deep p-4"><p className="mb-3 text-sm text-bench-soft">Cost of one question, in cents</p><Odds max={top} items={parts.map(([name, v, color]) => ({ name, p: v, color, note: cents(v) }))} /></div>}
      readout={[{ label: "One question", value: cents(b.each), tone: "pos" }, { label: "A month, 10,000 a day", value: `${Math.round(b.each * 300).toLocaleString("en")} thousand dollars` }, { label: "Good answers", value: pct(b.good, 1), tone: "goal" }, { label: "Whole answer after", value: `${b.wait.toFixed(0)} s`, tone: "neg" }]}
      say={p.small > 0.65 ? "The small model now gets questions it cannot answer. The bill falls, and so does the quality." : p.small > 0 ? `${pct(b.toSmall)} of the questions go to the small model, at a tenth of the price. Easy ones do not suffer.` : p.cache ? "The part that stays the same is stored and costs a tenth when it is read again. Only new text costs the full price." : p.steps > 6 ? "Every step sends all earlier ones again. That is why the bill grows faster than the number of steps." : "Most of the money goes into what the model reads, not into what it writes."}
    >
      <Slider label="Steps per question" min={1} max={15} step={1} value={p.steps} onChange={(steps) => set({ steps })} />
      <Slider label="Documents attached" min={0} max={20} step={1} value={p.docs} onChange={(docs) => set({ docs })} />
      <Slider label="Tokens written per step" min={50} max={800} step={50} value={p.answer} onChange={(answer) => set({ answer })} />
      <Slider label="Easy questions go to a small model" min={0} max={1} step={0.05} value={p.small} show={(v) => (v ? `easiest ${pct(v)}` : "never")} onChange={(small) => set({ small })} />
      <Wide><Toggle label="Reuse what stays the same (prompt caching)" on={p.cache} onChange={(cache) => set({ cache })} /></Wide>
    </Bench>
  );
}

function Columns({ v, color, down }: { v: number[]; color: string; down?: boolean }) {
  const { sx, sy } = useFrame();
  return <g>{v.map((n, i) => { const [a, b] = [sy(0), sy(down ? -n : n)]; return <rect key={i} x={sx(i / v.length) + 1} width={sx(1 / v.length) - sx(0) - 2} y={Math.min(a, b)} height={Math.abs(a - b)} fill={color} />; })}</g>;
}
/** Two nets and a locked door against messages that want to misuse the assistant. */
export function Guardrails() {
  const [p, set] = useParams({ strict: 0.4, second: false, rights: "all" as string });
  const g = useMemo(() => guard({ ...p, rights: p.rights as Rights }), [p]);
  const bins = (attack: boolean) => { const n = new Array(25).fill(0); const all = g.mail.filter((m) => m.attack === attack); for (const m of all) n[Math.min(24, Math.floor(m.first * 25))]++; return n.map((x) => x / all.length); };
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 1]} y={[-0.16, 0.16]} h={270} label="How suspicious messages look to the first net" xLabel="how suspicious the first net finds it">
          <Columns v={bins(false)} color={C.neg} /><Columns v={bins(true)} color={BAD} down />
          <Seg a={[1 - p.strict, -0.16]} b={[1 - p.strict, 0.16]} color={C.goal} width={3} />
          <Note x={0.02} y={0.14} color={C.neg}>honest guests</Note><Note x={0.02} y={-0.14} color={BAD}>attacks</Note><Note x={1 - p.strict} y={0.14} dx={7} color={C.goal}>stopped</Note>
        </Plot>
      }
      readout={[{ label: "Attacks that get through", value: `${g.through} of 100`, tone: "neg" }, { label: "Honest guests stopped", value: pct(g.blocked, 1), tone: "pos" }, { label: "Addresses leaked", value: g.leaked.toLocaleString("en") }]}
      say={p.rights === "none" ? "Attacks still get through, but there is nothing to steal. The locked door works even when every net fails." : p.rights === "own" ? "Whoever tricks the assistant now sees one address: their own." : g.through === 0 ? "Nothing gets through in this sample, and many honest guests pay for it." : "Each attack that gets through can read all 5,000 addresses. One is enough."}
    >
      <Slider label="Strictness of the first net" min={0.1} max={0.8} step={0.05} value={p.strict} onChange={(strict) => set({ strict })} />
      <Toggle label="A second net reads the answer" on={p.second} onChange={(second) => set({ second })} />
      <Wide><Choice label="The assistant may look up" value={p.rights as Rights} options={[["all", "All guests"], ["own", "Only the guest who asks"], ["none", "No addresses"]]} onChange={(rights) => set({ rights })} /></Wide>
    </Bench>
  );
}

/** Two weeks of traffic with four incidents, and three ideas of what is normal. */
export function Anomalies() {
  const [p, set] = useParams({ method: "fixed" as string, k: 3, row: 1 });
  const w = useMemo(() => watch({ method: p.method as Method, k: p.k, row: p.row }), [p.method, p.k, p.row]);
  const from = 24 * 7;
  const hours = range(HOURS - from).map((i) => from + i);
  return (
    <Bench p={p}
      stage={
        <Plot x={[7, 14]} y={[-10, 160]} h={300} label="Orders per minute in the second week" xLabel="day" yLabel="orders per minute">
          {INCIDENTS.map((q) => <Seg key={q.at} a={[q.at / 24, -4]} b={[(q.at + q.long) / 24, -4]} color={BAD} width={7} />)}
          <Curve pts={hours.map((h) => [h / 24, w.band[h][0]])} color={C.neg} width={1.2} /><Curve pts={hours.map((h) => [h / 24, w.band[h][1]])} color={C.neg} width={1.2} />
          <Curve pts={hours.map((h) => [h / 24, TRAFFIC[h]])} color={C.ink} width={1.8} />
          <Alarms at={w.alarms} />
        </Plot>
      }
      readout={[{ label: "Incidents found", value: `${w.found} of ${INCIDENTS.length}`, tone: "goal" }, { label: "False alarms in the week", value: w.false, tone: "neg" }, { label: "Noticed after", value: w.found ? `${w.after.toFixed(1)} h` : "–" }]}
      say={p.method === "fixed" ? "One band for the whole day has to be wide enough for lunch, so at night anything passes." : p.method === "recent" ? "The band follows the last twelve hours. Each morning looks like an incident, and a real one soon counts as normal." : "Each hour is compared with the same hour on the days before. The rhythm of the day is no longer a surprise."}
    >
      <Wide><Choice label="Normal is" value={p.method as Method} options={[["fixed", "One band for all hours"], ["recent", "Like the last 12 hours"], ["same-hour", "Like this hour on other days"]]} onChange={(method) => set({ method })} /></Wide>
      <Slider label="Width of the band, in standard deviations" min={1} max={5} step={0.5} value={p.k} onChange={(k) => set({ k })} />
      <Slider label="Alarm after hours in a row" min={1} max={4} step={1} value={p.row} onChange={(row) => set({ row })} />
    </Bench>
  );
}
function Alarms({ at }: { at: number[] }) {
  const { sx, sy } = useFrame();
  return <g>{at.map((h) => <circle key={h} cx={sx(h / 24)} cy={sy(TRAFFIC[h])} r={4.5} fill={C.pos} stroke={C.bench} />)}</g>;
}

const NAMES = Object.keys(CALLS);
/** Many services raise the alarm, and one of them is the reason. */
export function RootCause() {
  const [p, set] = useParams({ cause: "database" as string, second: "none" as string, how: "each" as string });
  const alerts = storm(p.cause, p.second === p.cause ? "none" : p.second);
  const t = triage(alerts, p.how as "each");
  const roots = [p.cause, p.second].filter((x) => x !== "none");
  const hit = roots.filter((r) => t.suspects.includes(r)).length;
  const real = new Set(roots).size;
  return (
    <Bench p={p}
      stage={
        <svg viewBox="0 0 560 330" role="img" aria-label={`Services with alarms: ${[...t.count].map(([s, n]) => `${s} ${n}`).join(", ")}`} className="block h-auto w-full rounded-lg bg-bench-deep">
          {NAMES.flatMap((a) => CALLS[a].map((b) => <line key={a + b} x1={PLACE[a][0] * 5.6} y1={PLACE[a][1] * 3.2 + 12} x2={PLACE[b][0] * 5.6} y2={PLACE[b][1] * 3.2 + 12} stroke={t.count.has(a) && t.count.has(b) ? BAD : C.line} strokeWidth={2} />))}
          {NAMES.map((s) => { const [x, y] = [PLACE[s][0] * 5.6, PLACE[s][1] * 3.2 + 12]; const n = t.count.get(s); return <g key={s}><rect x={x - 46} y={y - 17} width={92} height={34} rx={6} fill={n ? "#5a2a2a" : C.raise} stroke={t.suspects.includes(s) ? C.goal : "none"} strokeWidth={3} /><text x={x} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={600} fill={C.ink}>{s}{n ? ` ${n}` : ""}</text></g>; })}
        </svg>
      }
      readout={[{ label: "Alarms in ten minutes", value: alerts.length }, { label: "Messages to the engineer", value: t.messages, tone: "neg" }, { label: "First suspect", value: t.suspects.join(", ") || "none", tone: "goal" }, { label: "Causes named", value: `${hit} of ${real}` }]}
      say={p.how === "map" ? "A service is suspected if it is ill and nothing that it calls is ill. Everything above it only passes the trouble on." : p.how === "time" ? "All alarms close together become one message. It is quiet now, but the message still names the loudest service, not the guilty one." : "Each alarm is a message of its own. The loudest service is the one close to the guests, and it is innocent."}
    >
      <Wide><Choice label="What breaks" value={p.cause} options={NAMES.filter((s) => s !== "app").map((s) => [s, s] as const)} onChange={(cause) => set({ cause })} /></Wide>
      <Choice label="And at the same time" value={p.second} options={[["none", "nothing else"], ["bank", "bank"], ["model", "model"]]} onChange={(second) => set({ second })} />
      <Choice label="Alarms are" value={p.how as "each"} options={[["each", "sent one by one"], ["time", "grouped by time"], ["map", "traced along the map"]]} onChange={(how) => set({ how })} />
    </Bench>
  );
}

const ALL = Object.keys(CAUSES) as Cause[];
const VIEWS = Object.keys(SCREENS) as Screen[];
/** Everything from the course in one night shift. */
export function OpsRoom() {
  const [p, set] = useParams({ night: 1, used: "", say: "" as string });
  const cause = shiftOf(p.night);
  const used = p.used.split(",").filter((s): s is Screen => s in SCREENS);
  const left = causesLeft(cause, used);
  const right = p.say === cause;
  return (
    <Bench p={p}
      stage={<Terminal tall label="Screens you opened">{used.length ? used.map((s) => `${SCREENS[s].toUpperCase()}\n${look(cause, s)}`).join("\n\n") : "02:40  “Complaints have doubled since yesterday.”\n\nThat is all the message says. Open a screen."}</Terminal>}
      readout={[{ label: "Screens opened", value: used.length }, { label: "Causes that still fit", value: left.length, tone: "pos" }, { label: "Diagnosis", value: !p.say ? "open" : right ? "right" : "wrong", tone: right ? "goal" : "neg" }]}
      say={!p.say ? "Every screen takes a few minutes while guests wait. Open the one that rules out the most." : right ? `Right. ${CURES[cause]}${left.length > 1 ? " But what you saw would also fit another cause, so part of it was luck." : ""}` : left.includes(p.say as Cause) ? "It would fit what you have seen, but it is not that. Something else fits too." : "This does not fit the screens you have open."}
    >
      <Wide><div className="flex flex-wrap gap-2">{VIEWS.map((s) => <LabButton key={s} disabled={used.includes(s)} onClick={() => set({ used: [...used, s].join(",") })}>{SCREENS[s]}</LabButton>)}</div></Wide>
      <Wide><Choice label="Your diagnosis" value={p.say as Cause} options={ALL.map((c) => [c, CAUSES[c]] as const)} onChange={(say) => set({ say })} /></Wide>
      <Slider label="Night" min={1} max={30} step={1} value={p.night} onChange={(n) => set({ night: n, used: "", say: "" })} />
      <div className="flex items-end"><LabButton onClick={() => set({ night: (p.night % 30) + 1, used: "", say: "" })}>Next night</LabButton></div>
    </Bench>
  );
}
