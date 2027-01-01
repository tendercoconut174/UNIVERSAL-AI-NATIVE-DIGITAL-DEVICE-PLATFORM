"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, Lightbulb, MessageCircleQuestion, Play, X } from "lucide-react";
import { useLab, useReducedMotion } from "@/labs/kit/params";
import { manifestsOf } from "@/labs/kit/manifests-client";
import { misconceptionSummary } from "@/lib/misconceptions";
import { useEvents } from "@/lib/progress";
import { stored } from "@/lib/store";
import {
  guidedMove, guidedStart, parseGuided, tutorBenchAction,
  type Beat, type GuidedMove, type GuidedState, type HintLadder,
} from "@/lib/tutor";
import { cn } from "@/lib/utils";
import { useGuide } from "./guide";
import { Rich } from "./text";

/** Guided standing per lesson. Kept in this browser, like everything else. */
const guided = stored<Record<string, GuidedState>>("nudge:guided", {});

const button = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold";
const side = cn(button, "border hover:bg-wash");

/**
 * The guided walk through one lesson: explain, predict, manipulate, check,
 * reflect. Opt-in and dismissible; the lesson underneath is untouched and
 * nothing is gated. The tutor speaks only from authored material — see
 * lib/tutor.ts — and moves the bench only through its manifest.
 */
export function Tutor({ slug, beats, domain, lesson }: { slug: string; beats: Beat[]; domain?: string; lesson?: string }) {
  const { spot, setUp } = useLab();
  const g = useGuide();
  const events = useEvents();
  const reduced = useReducedMotion();
  const all = guided.use();
  const state = parseGuided(all[slug], beats);
  const [note, setNote] = useState("");
  const [showDetail, setShowDetail] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const beat = beats.find((b) => b.id === state?.at) ?? beats[0];
  const at = beats.indexOf(beat);
  const slips = useMemo(
    () => misconceptionSummary(events, g.places).filter((m) => m.slug === slug && m.count >= 2),
    [events, g.places, slug],
  );

  const move = (m: GuidedMove, focus = true) => {
    const next = guidedMove(state ?? guidedStart(beats), beats, m);
    guided.set({ ...guided.get(), [slug]: next });
    setShowDetail(false);
    if (next.on) {
      const target = beats.find((b) => b.id === next.at)!;
      if (window.location.hash !== `#${target.step}`) window.location.hash = target.step;
    }
    if (focus) requestAnimationFrame(() => heading.current?.focus());
  };

  const preset = async () => {
    if (!beat.action) return;
    const manifest = await manifestsOf(spot.domain).then((all) => all[spot.name], () => undefined);
    const { params, problems } = tutorBenchAction(manifest, beat.action);
    if (Object.keys(params).length) {
      setUp(params);
      window.location.hash = "try";
      document.getElementById("bench")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      setNote(problems.length ? `Set up what the bench allows. Left out: ${problems.join("; ")}` : "The bench is set up. Watch what it does before you change anything.");
    } else {
      setNote(problems[0] ?? "The tutor could not set this bench up.");
    }
  };

  if (!state?.on) {
    const begun = !!state && (state.done.length > 0 || state.at !== beats[0].id);
    return (<>
      <section aria-label="Guided walk" className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-sheet px-4 py-3 sm:px-5">
        <p className="flex items-center gap-2 font-semibold"><Compass className="size-5 text-brand" /> Walk through it with a tutor</p>
        <p className="text-soft">Explain, predict, move the parts, check, reflect. Optional — the lesson works without it.</p>
        <button type="button" onClick={() => move(state ? { type: "resume" } : { type: "restart" })} className={cn(button, "ml-auto bg-ink text-page hover:bg-ink/85")}>
          {begun ? `Resume at ${beat.title.toLowerCase()}` : "Start guided"} <ArrowRight className="size-4" />
        </button>
      </section>
      {domain && lesson && <AskTutor domain={domain} lesson={lesson} misconception={slips[0]?.tag} />}
    </>);
  }

  return (<>
    <section aria-label="Guided walk" className="mt-5 rounded-2xl border border-brand/40 bg-sheet p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Compass className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-brand">Guided · step {at + 1} of {beats.length}</p>
          <h2 ref={heading} tabIndex={-1} className="text-xl font-bold tracking-tight outline-none">{beat.title}</h2>
        </div>
        <button type="button" onClick={() => move({ type: "dismiss" }, false)} aria-label="Leave guided mode" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border hover:bg-wash"><X className="size-4" /></button>
      </div>

      <ol aria-label="Guided steps" className="mt-3 flex flex-wrap gap-1.5">
        {beats.map((b, i) => (
          <li key={b.id}>
            <button
              type="button" onClick={() => move({ type: "goto", beat: b.id })}
              aria-current={b.id === beat.id ? "step" : undefined}
              className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold hover:bg-wash",
                b.id === beat.id && "border-brand bg-brand/10",
                state.done.includes(b.id) && b.id !== beat.id && "text-good")}
            >
              {state.done.includes(b.id) && <Check className="size-3.5" aria-label="Done" />}{i + 1}. {b.title}
            </button>
          </li>
        ))}
      </ol>

      <div aria-live="polite">
        <p className="mt-4 font-serif text-[1.12rem] leading-relaxed"><Rich>{beat.prompt}</Rich></p>
        {showDetail && beat.detail && <p className="mt-3 border-l-2 border-brand pl-4 font-serif text-[1.05rem] leading-relaxed text-soft"><Rich>{beat.detail}</Rich></p>}
        {showDetail && beat.scene && <p className="mt-3 text-[0.98rem] leading-relaxed text-soft">The picture, in words: {beat.scene.description}</p>}
        {slips.length > 0 && beat.kind === "check" && (
          <p className="mt-3 text-soft">
            You have hit the same slip {slips[0].count} times here recently.
            {slips[0].repair !== slug && g.places.some((p) => p.slug === slips[0].repair)
              ? <> The repair is in <a className="font-semibold underline underline-offset-4" href={g.at(slips[0].repair).href}>{g.at(slips[0].repair).title}</a>, which this builds on.</>
              : " Slow down on that one and say why before you pick."}
          </p>
        )}
        {note && <p className="mt-3 text-soft">{note}</p>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {at > 0 && <button type="button" onClick={() => move({ type: "back" })} className={side}><ArrowLeft className="size-4" /> Back</button>}
        {beat.action && <button type="button" onClick={preset} className={side}><Play className="size-4" /> {beat.action.label}</button>}
        {beat.detail && !showDetail && <button type="button" onClick={() => setShowDetail(true)} className={side}><Lightbulb className="size-4" /> Show me the idea</button>}
        {at < beats.length - 1
          ? <button type="button" onClick={() => move({ type: "complete" })} className={cn(button, "bg-ink text-page hover:bg-ink/85")}><Check className="size-4" /> Done — next</button>
          : <button type="button" onClick={() => { move({ type: "complete" }, false); move({ type: "dismiss" }, false); }} className={cn(button, "bg-ink text-page hover:bg-ink/85")}><Check className="size-4" /> Finish guided walk</button>}
      </div>
    </section>
    {domain && lesson && <AskTutor domain={domain} lesson={lesson} misconception={slips[0]?.tag} />}
  </>);
}

/** Whether the learner said yes to asking. Kept in this browser; withdrawing is one tap. */
const consent = stored<boolean>("nudge:tutor-consent", false);

interface AskReply {
  answer?: string;
  error?: string;
  proposal?: { params: Record<string, string | number | boolean>; highlight?: string; problems: string[] };
}

/**
 * Ask the tutor a question about this lesson. Present only when the
 * server is configured for it (GET /api/tutor), and silent until the
 * learner opts in: before consent, nothing leaves the browser. What is
 * sent is the question and which lesson it is about — the grounding is
 * built on the server from authored material. Any failure falls back to
 * the scripted tutor above, which never went away.
 */
function AskTutor({ domain, lesson, misconception }: { domain: string; lesson: string; misconception?: string }) {
  const { setUp } = useLab();
  const reduced = useReducedMotion();
  const agreed = consent.use();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<AskReply | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/tutor").then((r) => r.json()).then((d) => { if (live) setEnabled(d?.enabled === true); }, () => { if (live) setEnabled(false); });
    return () => { live = false; };
  }, []);

  if (!enabled) return null;

  const ask = async () => {
    setBusy(true); setReply(null);
    try {
      const r = await fetch("/api/tutor", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain, slug: lesson, question, consent: true, ...(misconception ? { misconception } : {}) }),
      });
      const data = (await r.json().catch(() => null)) as AskReply | null;
      setReply(data?.answer || data?.error ? data : { error: "The asking tutor could not answer just now. The guided tutor above still works." });
    } catch {
      setReply({ error: "The asking tutor could not answer just now. The guided tutor above still works." });
    } finally { setBusy(false); }
  };

  const apply = () => {
    if (!reply?.proposal || !Object.keys(reply.proposal.params).length) return;
    setUp(reply.proposal.params);
    window.location.hash = "try";
    document.getElementById("bench")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <section aria-label="Ask the tutor" className="mt-3 rounded-2xl border bg-sheet px-4 py-3 sm:px-5">
      <p className="flex items-center gap-2 font-semibold"><MessageCircleQuestion className="size-5 text-brand" aria-hidden /> Ask about this lesson</p>
      {!agreed ? (
        <>
          <p className="mt-2 text-soft">
            An AI tutor can answer questions about this lesson. If you switch it on, your question and a
            summary of this lesson are sent to an AI provider to write the answer. Your progress, your
            answers and anything that names you are not sent, and questions are not stored here. You can
            switch it off again at any time; the guided tutor above works either way.
          </p>
          <button type="button" onClick={() => consent.set(true)} className={cn(button, "mt-3 bg-ink text-page hover:bg-ink/85")}>
            Switch on asking
          </button>
        </>
      ) : (
        <>
          <label htmlFor="tutor-question" className="mt-2 block text-soft">Your question — a hint is more likely than a straight answer, on purpose.</label>
          <textarea
            id="tutor-question" value={question} maxLength={1000} rows={3}
            onChange={(e) => setQuestion(e.target.value)}
            className="mt-2 w-full rounded-md border bg-page px-3 py-2"
            placeholder="Why does it do that when I move this control?"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={ask} disabled={busy || !question.trim()} className={cn(button, "bg-ink text-page hover:bg-ink/85 disabled:opacity-50")}>
              {busy ? "Thinking…" : "Ask"}
            </button>
            <button type="button" onClick={() => { consent.set(false); setReply(null); }} className={side}>
              Switch asking off
            </button>
          </div>
          <div aria-live="polite">
            {reply?.error && <p className="mt-3 text-soft">{reply.error}</p>}
            {reply?.answer && (
              <div className="mt-3 border-l-2 border-brand pl-4">
                {reply.answer.split(/\n{2,}/).map((para, i) => (
                  <p key={i} className="mt-2 font-serif text-[1.05rem] leading-relaxed first:mt-0"><Rich>{para}</Rich></p>
                ))}
                {reply.proposal && Object.keys(reply.proposal.params).length > 0 && (
                  <button type="button" onClick={apply} className={cn(side, "mt-3")}>
                    <Play className="size-4" /> Try the suggested bench setting
                  </button>
                )}
                {reply.proposal?.highlight && <p className="mt-2 text-sm text-soft">Look at the highlighted part of the picture: {reply.proposal.highlight}.</p>}
                {reply.proposal?.problems.map((p) => <p key={p} className="mt-2 text-sm text-soft">Left out: {p}</p>)}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/**
 * One hint ladder, climbed one rung at a time: nudge, stronger hint, worked
 * step. `onHint` hears the rung reached, so the evidence can say it was
 * assisted. The worked step is never the first thing shown.
 */
export function Hints({ ladder, level, onHint, label = "Hint" }: {
  ladder: HintLadder; level: number; onHint: (level: number) => void; label?: string;
}) {
  if (level >= ladder.length) return null;
  return (
    <div className="mt-3">
      {level > 0 && (
        <div aria-live="polite" className="mb-3 border-l-2 border-brand pl-4">
          {ladder.slice(0, level).map((hint, i) => (
            <p key={i} className="mt-1 font-serif text-[1.02rem] leading-relaxed text-soft">
              <span className="font-sans text-sm font-semibold text-brand">{["Nudge", "Stronger hint", "Worked step"][i]}: </span>
              <Rich>{hint}</Rich>
            </p>
          ))}
        </div>
      )}
      <button type="button" onClick={() => onHint(level + 1)} className="inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold hover:bg-wash">
        <Lightbulb className="size-4" /> {level === 0 ? label : level === 1 ? "Stronger hint" : "Show the worked step"}
      </button>
      {level === 0 && <span className="ml-2 text-sm text-soft">Using a hint is recorded, so the mark stays honest.</span>}
    </div>
  );
}
