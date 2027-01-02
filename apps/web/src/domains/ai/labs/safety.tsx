"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { ATTACKS, governance, incident, moderation, privacyAnswer, redTeam, RESPONSES, watermark, type Attack, type Response } from "../lib/safety";
import { Bench, C, Choice, Curve, Dot, Note, Odds, Plot, Seg, Slider, Toggle, useParams, Wide } from "./kit";

const BAD = "#ff6b6b";
const pct = (v: number, d = 0) => `${(100 * v).toFixed(d)}%`;

/** Answering count questions with noise, and spending a privacy budget to do it. */
export function PrivacyBudget() {
  const [p, set] = useParams({ epsilon: 1, queries: 5, small: false });
  const r = useMemo(() => privacyAnswer(p), [p]);
  const pad = Math.max(3 * r.scale, ...r.answers.map((a) => Math.abs(a - r.trueCount) * 1.3), r.group * 0.02);
  const onePerson = r.onePerson >= 0.01 ? pct(r.onePerson) : pct(r.onePerson, 2);
  return (
    <Bench p={p}
      stage={
        <Plot x={[0.5, Math.max(1.5, p.queries + 0.5)]} y={[r.trueCount - pad, r.trueCount + pad]} h={270} label={`Noisy answers to ${p.queries} questions about a group of ${r.group.toLocaleString("en")}; the true count is ${r.trueCount}`} xLabel="question" yLabel="count">
          <Seg a={[0.5, r.trueCount]} b={[Math.max(1.5, p.queries + 0.5), r.trueCount]} color={C.goal} width={2} dash="5 4" />
          {r.answers.map((a, i) => <Dot key={i} x={i + 1} y={a} color={C.pos} />)}
          <Note x={0.6} y={r.trueCount} dy={-8} color={C.goal}>true count {r.trueCount.toLocaleString("en")} of {r.group.toLocaleString("en")}</Note>
        </Plot>
      }
      readout={[
        { label: "Noise added (±)", value: `${r.scale.toFixed(1)} people`, tone: "pos" },
        { label: "Answer error", value: `${r.error >= 0 ? "+" : ""}${r.error.toFixed(1)} people`, tone: "neg" },
        { label: "Privacy budget spent", value: r.budget.toFixed(1), tone: r.budget >= 10 ? "neg" : "ink" },
        { label: "One person changes the count by", value: onePerson },
      ]}
      say={`${p.epsilon <= 0.3 ? "A small epsilon means strong privacy and a noisy answer: the count could be out by many people." : p.epsilon >= 2.5 ? "A large epsilon gives an accurate answer, but one person is barely hidden in it." : "Noise of about a person or two hides any one person, and the answer stays close to the truth."}${p.queries >= 10 || r.budget >= 10 ? ` But ${p.queries} questions have spent a budget of ${r.budget.toFixed(1)}: every new question spends more, so the budget drains.` : " Every extra question spends more of the budget."}${p.small ? " In a group of 20, one person is 5% of the count, so they stand out far more than in a group of 2,000." : ""}`}
    >
      <Slider label="Privacy budget per question (epsilon)" min={0.1} max={4} step={0.1} value={p.epsilon} onChange={(epsilon) => set({ epsilon })} />
      <Slider label="Questions asked" min={1} max={20} step={1} value={p.queries} onChange={(queries) => set({ queries })} />
      <Wide><Toggle label="Ask about a small group (20 people)" on={p.small} onChange={(small) => set({ small })} /></Wide>
    </Bench>
  );
}

const LAYER_NAMES = { filter: "After the input filter", rights: "After least-privilege rights", output: "After the output check", approval: "After human approval" } as const;

/** One hundred invented attacks against layered defences, and what honest people pay. */
export function RedTeam() {
  const [p, set] = useParams({ attack: "trick" as string, filter: false, rights: false, output: false, approval: false });
  const r = useMemo(() => redTeam({ ...p, attack: p.attack as Attack }), [p]);
  const on = r.remaining.filter((layer) => layer.on).length;
  return (
    <Bench p={p}
      stage={
        <div className="rounded-lg bg-bench-deep p-4">
          <p className="mb-3 text-sm text-bench-soft">Attacks still standing, of 100</p>
          <Odds max={100} items={[
            { name: "At the start", p: 100, color: BAD, note: "100" },
            ...r.remaining.map((layer) => ({ name: LAYER_NAMES[layer.key], p: layer.left, color: layer.on ? C.goal : C.soft, note: layer.on ? String(Math.round(layer.left)) : `${Math.round(layer.left)} (off)` })),
          ]} />
        </div>
      }
      readout={[
        { label: "Attacks stopped of 100", value: r.stopped, tone: "goal" },
        { label: "Honest requests blocked", value: pct(r.honestBlocked, 1), tone: "pos" },
        { label: "Worst harm if one gets through", value: r.worst, tone: "neg" },
      ]}
      say={on === 0 ? "No defences at all: every attack gets through, and honest requests are never blocked. That is the trade in its purest form." : on === 1 && !p.rights ? "One defence alone is not enough: whatever it misses goes straight through. Layers multiply — each stops a share of what reaches it." : p.rights && on === 1 ? "Rights stop few attacks, but they cap the damage: whoever gets through can reach far less. Limiting harm is a defence too." : `Defence in depth: ${on} layers each stop a share of what reaches them, so together they stop far more than any one alone${p.rights ? ", and least-privilege rights limit the damage from the few that remain" : ""}. Honest requests pay a small price for each layer.`}
    >
      <Wide><Choice label="Attack" value={p.attack as Attack} options={(Object.keys(ATTACKS) as Attack[]).map((k) => [k, ATTACKS[k]] as const)} onChange={(attack) => set({ attack })} /></Wide>
      <Toggle label="Input filter" on={p.filter} onChange={(filter) => set({ filter })} />
      <Toggle label="Least-privilege tool rights" on={p.rights} onChange={(rights) => set({ rights })} />
      <Toggle label="Output check" on={p.output} onChange={(output) => set({ output })} />
      <Toggle label="Human approval for risky actions" on={p.approval} onChange={(approval) => set({ approval })} />
    </Bench>
  );
}

/** Green-list words as a watermark, and a signed record as proof of origin. */
export function Provenance() {
  const [p, set] = useParams({ words: 100, marked: true, paraphrase: false, signed: false });
  const r = useMemo(() => watermark(p), [p]);
  const size = p.words > 200 ? "size-2" : "size-3";
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3 rounded-lg bg-bench-deep p-3">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-goal" />green-list word</li>
            <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-bench-line" />other word</li>
            <li className="text-bench-soft">{p.signed ? "Signed origin record attached" : "No signed origin record"}</li>
          </ul>
          <div className="flex flex-wrap gap-1" role="img" aria-label={`${r.green} of ${p.words} words are on the green list; detector score ${r.z.toFixed(1)}`}>
            {r.tiles.map((green, i) => <span key={i} className={cn("rounded-[2px]", size, green ? "bg-goal" : "bg-bench-line")} />)}
          </div>
        </div>
      }
      readout={[
        { label: "Green-list words", value: `${r.green} of ${p.words}`, tone: "goal" },
        { label: "Detector score (z)", value: r.z.toFixed(1), tone: "pos" },
        { label: "Watermark verdict", value: r.verdict },
        { label: "Origin proof", value: r.origin, tone: p.signed ? "goal" : "neg" },
      ]}
      say={`${!p.marked ? "No watermark was switched on, so about half the words are green, exactly as chance expects." : p.paraphrase ? "Paraphrasing rewrites the wording and the green signal fades towards chance. A watermark is a clue, not a lock." : r.verdict === "clear" ? "Enough words, and the green excess is far beyond chance: a clear signal." : r.verdict === "weak" ? "There is a green excess, but at this length it is only weak evidence. Longer text makes the signal stronger." : "Too few words for the signal to stand out from chance. Absence of a watermark proves nothing about who wrote a text."}${p.signed ? " The signed record proves where the file came from — it does not prove the contents are true." : ""}`}
    >
      <Slider label="Words of text" min={20} max={400} step={20} value={p.words} onChange={(words) => set({ words })} />
      <Toggle label="Watermark switched on" on={p.marked} onChange={(marked) => set({ marked })} />
      <Toggle label="Text paraphrased afterwards" on={p.paraphrase} onChange={(paraphrase) => set({ paraphrase })} />
      <Toggle label="Signed origin record attached" on={p.signed} onChange={(signed) => set({ signed })} />
    </Bench>
  );
}

/** One blocking threshold over harmful and honest comments, with an appeal queue. */
export function Moderation() {
  const [p, set] = useParams({ threshold: 0.5, appeals: false, groups: false });
  const r = useMemo(() => moderation(p), [p]);
  const top = Math.max(...r.bins.flatMap((b) => [b.harmful, b.honest]));
  const [a, b] = r.groups;
  return (
    <Bench p={p}
      stage={
        <div className="space-y-3 rounded-lg bg-bench-deep p-3">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-[#ff6b6b]" />harmful (100)</li>
            <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-neg" />honest (900)</li>
            <li className="text-bench-soft">everything at or right of the line is blocked</li>
          </ul>
          <div className="relative" role="img" aria-label={`Score distribution of 1,000 comments; blocking at ${p.threshold.toFixed(2)} catches ${r.caught} of 100 harmful and silences ${r.silenced} honest`}>
            <div className="flex h-36 items-end gap-1" aria-hidden="true">
              {r.bins.map((bin, i) => (
                <div key={i} className="flex h-full flex-1 items-end gap-[2px]">
                  <span className="flex-1 rounded-t-sm" style={{ height: `${(bin.harmful / top) * 100}%`, background: BAD }} />
                  <span className="flex-1 rounded-t-sm" style={{ height: `${(bin.honest / top) * 100}%`, background: C.neg }} />
                </div>
              ))}
            </div>
            <span className="absolute inset-y-0 w-[3px] bg-goal" style={{ left: `${p.threshold * 100}%` }} aria-hidden="true" />
          </div>
          <p className="flex justify-between text-xs text-bench-soft"><span>score 0</span><span>block at {p.threshold.toFixed(2)}</span><span>1</span></p>
          {p.groups && (
            <div>
              <p className="mb-2 text-sm text-bench-soft">Honest comments silenced, by group</p>
              <Odds items={r.groups.map((g, i) => ({ name: g.name, p: g.rate, color: i ? BAD : C.neg, note: `${g.silenced} of ${g.honest} (${pct(g.rate, 1)})` }))} />
            </div>
          )}
        </div>
      }
      readout={[
        { label: "Harmful caught", value: `${r.caught} of 100`, tone: "goal" },
        { label: "Honest silenced", value: r.silenced, tone: "neg" },
        { label: "Precision", value: pct(r.precision), tone: "pos" },
        { label: "Queue for people", value: r.queue },
      ]}
      say={`${p.groups ? `Both groups are honest, yet the scorer rates group B's everyday wording as more suspicious, so one threshold silences ${pct(b.rate, 1)} of B against ${pct(a.rate, 1)} of A. The total hid that.` : p.threshold <= 0.3 ? "A low threshold catches nearly everything harmful — and silences a great many honest comments with it. The two errors trade against each other." : p.threshold >= 0.75 ? "A high threshold almost never silences an honest comment, but most harmful ones now walk through. Which error matters more is a human choice, not a maths fact." : "At this threshold some harmful comments are caught and some honest ones are silenced. Moving the line only trades one error for the other."}${p.appeals ? ` Appeals restore half the wrongly silenced, but ${r.queue} cases join a queue that people must read.` : " With no appeal, a wrongly silenced person has no way back."}`}
    >
      <Slider label="Block at score" min={0.1} max={0.9} step={0.05} value={p.threshold} show={(v) => v.toFixed(2)} onChange={(threshold) => set({ threshold })} />
      <Toggle label="Human appeal review" on={p.appeals} onChange={(appeals) => set({ appeals })} />
      <Toggle label="Show each group separately" on={p.groups} onChange={(groups) => set({ groups })} />
    </Bench>
  );
}

/** Risk decides the tier, and the tier decides the duties owed before launch. */
export function Governance() {
  const [p, set] = useParams({ jobs: false, children: false, biometric: false, documented: false });
  const r = useMemo(() => governance(p), [p]);
  return (
    <Bench p={p}
      stage={
        <div className="rounded-lg bg-bench-deep p-4">
          <p className="mb-3 text-sm text-bench-soft">Risk score {r.score} of 10 — {r.tier} tier. Duties before launch:</p>
          <ul className="space-y-1.5 text-sm">
            {r.duties.map((duty) => (
              <li key={duty.name} className="flex items-center justify-between gap-3">
                <span>{duty.name}</span>
                <span className={cn("shrink-0 rounded px-2 py-0.5 text-xs font-semibold", duty.done ? "bg-goal text-bench" : "bg-bench-raise text-bench-soft")}>{duty.done ? "done" : "open"}</span>
              </li>
            ))}
          </ul>
        </div>
      }
      readout={[
        { label: "Risk tier", value: r.tier, tone: r.tier === "High" ? "neg" : r.tier === "Medium" ? "pos" : "goal" },
        { label: "Duties before launch", value: r.dutyCount },
        { label: "Duties still open", value: r.open, tone: r.open ? "neg" : "goal" },
        { label: "Human oversight", value: r.oversight },
      ]}
      say={`${r.tier === "Low" ? "Low risk, light duties — but not none: somebody is still accountable, and people can still complain." : r.tier === "Medium" ? "Decisions about people's lives, or children using it, raise the stakes: now it must be tested, documented, and reviewable by a person." : "High risk brings the full set of duties, including an independent check and a stop switch. The duties follow the risk, not the technology."}${p.documented ? " Documenting and testing is evidence, not paperwork: it closes the duties about proof, never the ones about people. Accountability stays with people either way." : ""}`}
    >
      <Toggle label="Decides about jobs or loans" on={p.jobs} onChange={(jobs) => set({ jobs })} />
      <Toggle label="Used by children" on={p.children} onChange={(children) => set({ children })} />
      <Toggle label="Identifies people by face or voice" on={p.biometric} onChange={(biometric) => set({ biometric })} />
      <Toggle label="Documented and tested before launch" on={p.documented} onChange={(documented) => set({ documented })} />
    </Bench>
  );
}

/** An assistant going wrong for a thousand people an hour, and four ways to respond. */
export function Incidents() {
  const [p, set] = useParams({ response: "wait" as string, delay: 6, review: false });
  const r = useMemo(() => incident({ ...p, response: p.response as Response }), [p]);
  return (
    <Bench p={p}
      stage={
        <Plot x={[0, 24]} y={[0, 24000]} h={270} label={`People affected over 24 hours: ${r.affected.toLocaleString("en")} in total`} xLabel="hours since it started going wrong" yLabel="people affected">
          <Curve pts={r.hourly.map((v, h) => [h, v] as [number, number])} color={BAD} width={2.5} />
          {p.delay > 0 && p.delay < 24 && <Seg a={[p.delay, 0]} b={[p.delay, 24000]} color={C.goal} width={2} dash="5 4" />}
          {p.delay < 24 && <Note x={p.delay} y={22500} dx={7} color={C.goal}>respond here</Note>}
        </Plot>
      }
      readout={[
        { label: "People affected", value: r.affected.toLocaleString("en"), tone: "neg" },
        { label: "Harm score", value: r.harm, tone: "pos" },
        { label: "Cost of response", value: `${r.cost} units` },
        { label: "Time to normal", value: r.timeToNormal === null ? "not within 24 h" : `${r.timeToNormal} h`, tone: "goal" },
      ]}
      say={`${p.response === "wait" ? "Waiting is also a decision: a thousand more people are affected every hour, and nothing gets better on its own." : p.response === "throttle" ? "Throttling keeps a small share running while you fix it, so harm slows to a trickle instead of stopping." : p.response === "rollback" ? "Rolling back stops the harm at once and costs less than shutting down — if the old version is ready to return to." : "The kill switch stops the harm completely and costs the most: the service is off for everyone, including people it was helping."}${p.delay >= 12 ? " Responding this late means most of the harm has already happened; the same response earlier would have cost far less harm." : ""}${p.review ? " Human review of flagged cases cannot un-affect anyone, but it catches the worst cases, so the harm score falls." : ""} Afterwards, a blameless postmortem writes down what happened so it does not happen again.`}
    >
      <Wide><Choice label="Response" value={p.response as Response} options={(Object.keys(RESPONSES) as Response[]).map((k) => [k, RESPONSES[k]] as const)} onChange={(response) => set({ response })} /></Wide>
      <Slider label="Hours before responding" min={0} max={24} step={1} value={p.delay} onChange={(delay) => set({ delay })} />
      <Toggle label="Human review of flagged cases" on={p.review} onChange={(review) => set({ review })} />
    </Bench>
  );
}
