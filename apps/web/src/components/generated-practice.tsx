"use client";

import { tutorEnabled } from "@/lib/tutor-enabled";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Lightbulb, RotateCcw, Sparkles, X } from "lucide-react";
import { estimateKind } from "@/lib/learner";
import { recordAttempt } from "@/lib/marks";
import { misconceptionSummary } from "@/lib/misconceptions";
import {
  difficultyFor, type FreeFeedback, type GeneratedItem, type PracticeSet,
} from "@/lib/practice";
import { tutorConsent, useEvents } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { typed } from "./exercises";
import { useGuide } from "./guide";
import { Rich } from "./text";

const button = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold";
const side = cn(button, "border hover:bg-wash");

/**
 * Fresh practice, generated against this lesson and machine-checked
 * before it is shown. Present only when the server is configured for the
 * tutor, silent until the same opt-in as talking/planning. What is sent
 * to make a set is a difficulty bucket and a repeated-slip tag, never
 * progress; a free-text answer is sent only when the learner asks for
 * feedback on it. Answers here are recorded as generated evidence —
 * they weigh less than the authored questions above and never set a
 * mark — and the copy says so. Any failure leaves authored practice
 * standing, which is the fallback and the point.
 */
export function GeneratedPractice({ domain, slug, lesson }: {
  domain: string;
  /** Evidence key for this lesson (may carry a domain prefix). */
  slug: string;
  /** The lesson's own slug, for the server. */
  lesson: string;
}) {
  const g = useGuide();
  const events = useEvents();
  const agreed = tutorConsent.use();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [set, setSet] = useState<PracticeSet | null>(null);
  const [variant, setVariant] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let live = true;
    tutorEnabled("/api/practice").then((on) => { if (live) setEnabled(on); });
    return () => { live = false; };
  }, []);

  const difficulty = useMemo(() => {
    const kinds = ["questions", "calculation"] as const;
    const estimates = kinds.map((k) => estimateKind(events, slug, k)).filter((e) => e.lastShown);
    if (!estimates.length) return difficultyFor(0, 1, 0);
    const strength = estimates.reduce((n, e) => n + e.strength, 0) / estimates.length;
    const uncertainty = estimates.reduce((n, e) => n + e.uncertainty, 0) / estimates.length;
    const effective = estimates.reduce((n, e) => n + e.effective, 0);
    return difficultyFor(strength, uncertainty, effective);
  }, [events, slug]);
  const slip = useMemo(
    () => misconceptionSummary(events, g.places).find((m) => m.slug === slug && m.count >= 2)?.tag,
    [events, g.places, slug],
  );

  if (!enabled) return null;

  const generate = async (nextVariant: number) => {
    setBusy(true); setNote("");
    try {
      const r = await fetch("/api/practice", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain, slug: lesson, consent: true, difficulty, variant: nextVariant,
          ...(slip ? { misconception: slip } : {}),
        }),
      });
      const data = (await r.json().catch(() => null)) as (PracticeSet & { error?: string }) | null;
      if (data?.items?.length) {
        setSet(data);
        setVariant(nextVariant);
        setNote(data.dropped?.length
          ? `Checked before showing: ${data.dropped.length} generated ${data.dropped.length === 1 ? "item was" : "items were"} dropped (${data.dropped[0]}).`
          : "Every item was checked for form and clarity before showing; the AI tutor wrote it, so treat its key as fallible.");
        requestAnimationFrame(() => heading.current?.focus());
      } else {
        setNote(data?.error ?? "Fresh practice could not be made just now. The questions above still stand.");
      }
    } catch {
      setNote("Fresh practice could not be made just now. The questions above still stand.");
    } finally { setBusy(false); }
  };

  return (
    <section aria-label="Fresh practice" className="mt-10 rounded-2xl border bg-sheet p-4 sm:p-5">
      <h3 ref={heading} tabIndex={-1} className="flex items-center gap-2 text-xl font-bold tracking-tight outline-none">
        <Sparkles className="size-5 text-brand" aria-hidden /> Fresh practice
      </h3>
      {!agreed ? (
        <>
          <p className="mt-2 max-w-2xl text-soft">
            The AI tutor can write fresh practice for this lesson at your level — questions, a
            calculation, and one explain-in-your-own-words — checked by machine before you see
            them. If you switch it on, a difficulty level and any repeated-slip tag are sent to
            make a set, never your progress history; an answer you write is sent only if you ask
            for feedback on it, and is not stored. Answers here count for less than the authored
            questions above and never change your marks. The same switch covers talking, session planning and goal routing, and you can
            switch it off again at any time.
          </p>
          <button type="button" onClick={() => tutorConsent.set(true)} className={cn(button, "mt-3 bg-ink text-page hover:bg-ink/85")}>
            Switch on the tutor
          </button>
        </>
      ) : (
        <>
          <p className="mt-2 max-w-2xl text-soft">
            New items for this lesson, at a {difficulty} level, written by the AI tutor and checked for form before showing. They count for less than the authored questions and never change your marks.
            They count for less than the authored questions and never change your marks.
          </p>
          {!set && (
            <button type="button" onClick={() => generate(0)} disabled={busy} className={cn(button, "mt-3 bg-ink text-page hover:bg-ink/85 disabled:opacity-50")}>
              {busy ? "Writing and checking…" : "Make me a practice set"}
            </button>
          )}
          <div aria-live="polite">{note && <p className="mt-3 text-soft">{note}</p>}</div>
          {set && (
            <div className="mt-6 space-y-10">
              {set.items.map((item, i) => (
                <PracticeItem key={`${variant}:${item.id}`} item={item} index={i} slug={slug} domain={domain} lesson={lesson} />
              ))}
              <div className="flex flex-wrap gap-2 border-t pt-4">
                <button type="button" onClick={() => generate((variant + 1) % 10)} disabled={busy} className={side}>
                  <RotateCcw className="size-4" /> {busy ? "Writing and checking…" : "Another set"}
                </button>
                <button type="button" onClick={() => { tutorConsent.set(false); setSet(null); }} className={side}>
                  Switch the tutor off
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function PracticeItem({ item, index, slug, domain, lesson }: {
  item: GeneratedItem; index: number; slug: string; domain: string; lesson: string;
}) {
  const [hinted, setHinted] = useState(false);
  const hint = !hinted && (
    <button type="button" onClick={() => setHinted(true)} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold hover:bg-wash">
      <Lightbulb className="size-4" /> Hint
    </button>
  );
  const shownHint = hinted && (
    <p aria-live="polite" className="mt-3 border-l-2 border-brand pl-4 font-serif text-[1.02rem] leading-relaxed text-soft">
      <span className="font-sans text-sm font-semibold text-brand">Nudge: </span><Rich>{item.hint}</Rich>
    </p>
  );
  if (item.kind === "mcq") return <Mcq item={item} index={index} slug={slug} hinted={hinted} hint={hint} shownHint={shownHint} />;
  if (item.kind === "calculation") return <Calc item={item} index={index} slug={slug} hinted={hinted} hint={hint} shownHint={shownHint} />;
  return <Free item={item} index={index} slug={slug} domain={domain} lesson={lesson} hinted={hinted} hint={hint} shownHint={shownHint} />;
}

type ItemProps<T extends GeneratedItem> = {
  item: T; index: number; slug: string; hinted: boolean;
  hint: React.ReactNode; shownHint: React.ReactNode;
};

function Mcq({ item, index, slug, hinted, hint, shownHint }: ItemProps<Extract<GeneratedItem, { kind: "mcq" }>>) {
  const [picked, setPicked] = useState<number[]>([]);
  const solved = picked.includes(item.correct);
  const choose = (k: number) => {
    if (solved || picked.includes(k)) return;
    setPicked([...picked, k]);
    const right = k === item.correct;
    recordAttempt(slug, "questions", {
      outcome: right ? 1 : 0, misses: right ? 0 : 1, firstTry: !picked.length,
      item: index, choice: k, generated: true, genItem: item.id,
      ...(right ? {} : { tag: item.tags[k] ?? `item:${slug}:gen${index}:c${k}` }),
      ...(hinted ? { assisted: true, hint: 1 } : {}),
    });
  };
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-semibold"><Rich>{item.stem}</Rich></legend>
      <div className="grid gap-2">
        {item.options.map((option, k) => {
          const right = solved && k === item.correct;
          const wrong = picked.includes(k) && k !== item.correct;
          return (
            <button
              key={k} type="button" aria-disabled={solved || wrong || undefined} onClick={() => choose(k)}
              className={cn("flex min-h-11 items-center gap-3 rounded-lg border bg-page px-4 py-2.5 text-left transition-colors",
                !solved && !wrong && "hover:border-ink", (solved || wrong) && "cursor-default",
                right && "border-good bg-good/10", wrong && "text-soft line-through decoration-bad")}
            >
              <span className="flex-1"><Rich>{option}</Rich></span>
              {right && <Check className="size-5 text-good" aria-label="Right" />}
              {wrong && <X className="size-5 text-bad" aria-label="Not this one" />}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className={cn("mt-3 text-[1.02rem]", !picked.length && "sr-only")}>
        {picked.length ? <Rich>{item.why[picked.at(-1)!]}</Rich> : ""}
      </p>
      {!solved && <>{shownHint}{hint}</>}
    </fieldset>
  );
}

function Calc({ item, index, slug, hinted, hint, shownHint }: ItemProps<Extract<GeneratedItem, { kind: "calculation" }>>) {
  const [text, setText] = useState("");
  const [misses, setMisses] = useState(0);
  const [state, setState] = useState<"open" | "wrong" | "odd" | "right" | "shown">("open");
  const over = state === "right" || state === "shown";
  const answer = () => {
    const value = typed(text);
    if (!Number.isFinite(value)) return setState("odd");
    const right = Math.abs(value - item.answer) <= item.tolerance;
    recordAttempt(slug, "calculation", {
      outcome: right ? 1 : 0, misses: right ? 0 : 1, firstTry: misses === 0,
      item: index, generated: true, genItem: item.id,
      ...(hinted ? { assisted: true, hint: 1 } : {}),
    });
    if (right) return setState("right");
    const next = misses + 1;
    setMisses(next);
    setState(next >= 3 ? "shown" : "wrong");
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!over) answer(); }}>
      <p className="text-lg font-semibold"><Rich>{item.stem}</Rich></p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input aria-label="Your answer" type="text" inputMode="decimal" autoComplete="off" value={text} readOnly={over}
          onChange={(e) => { setText(e.target.value); if (state !== "open") setState("open"); }}
          className="min-h-11 w-36 rounded-md border bg-page px-3 text-lg tabular-nums" />
        {!over && <button type="submit" className={cn(button, "bg-ink text-page hover:bg-ink/85")}>Check</button>}
      </div>
      <p aria-live="polite" className={cn("mt-3 min-h-6", state === "right" && "text-good")}>
        {state === "odd" && "Please type a number."}
        {state === "wrong" && "Not yet. Check the working, then have another go."}
        {(state === "right" || state === "shown") && <Rich>{`${state === "right" ? "Right. " : "This is how it goes: "}${item.worked}`}</Rich>}
      </p>
      {!over && <>{shownHint}{hint}</>}
    </form>
  );
}

function Free({ item, index, slug, domain, lesson, hinted, hint, shownHint }:
  ItemProps<Extract<GeneratedItem, { kind: "free" }>> & { domain: string; lesson: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<FreeFeedback | null>(null);
  const [note, setNote] = useState("");
  const ask = async () => {
    if (!text.trim() || feedback) return;
    setBusy(true); setNote("");
    try {
      const r = await fetch("/api/practice", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "feedback", domain, slug: lesson, consent: true,
          stem: item.stem, rubric: item.rubric, answer: text.trim(),
        }),
      });
      const data = (await r.json().catch(() => null)) as (FreeFeedback & { error?: string }) | null;
      if (data && typeof data.score === "number") {
        setFeedback(data);
        // Model-judged evidence is the weakest kind: generated and
        // free-text weighted, assisted unless every rubric point was met.
        recordAttempt(slug, "questions", {
          outcome: data.score, misses: data.missed.length, firstTry: true,
          item: index, generated: true, genItem: item.id,
          ...(data.missed.length || hinted ? { assisted: true, hint: 1 } : {}),
        });
      } else {
        setNote(data?.error ?? "Feedback could not be made just now. Your answer is still yours to judge against the lesson.");
      }
    } catch {
      setNote("Feedback could not be made just now. Your answer is still yours to judge against the lesson.");
    } finally { setBusy(false); }
  };
  return (
    <div>
      <label htmlFor={`gen-free-${index}`} className="text-lg font-semibold"><Rich>{item.stem}</Rich></label>
      <textarea
        id={`gen-free-${index}`} value={text} maxLength={2000} rows={4} readOnly={Boolean(feedback)}
        onChange={(e) => setText(e.target.value)}
        className="mt-3 w-full rounded-md border bg-page px-3 py-2"
        placeholder="In your own words…"
      />
      {!feedback && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={ask} disabled={busy || !text.trim()} className={cn(button, "bg-ink text-page hover:bg-ink/85 disabled:opacity-50")}>
            {busy ? "Marking against the rubric…" : "Get feedback"}
          </button>
          <span className="text-sm text-soft">Sent only for this marking, and not stored.</span>
        </div>
      )}
      <div aria-live="polite">
        {note && <p className="mt-3 text-soft">{note}</p>}
        {feedback && (
          <div className="mt-3">
            <p className="font-semibold">
              {feedback.missed.length === 0
                ? "Every point covered."
                : `${feedback.met.length} of ${item.rubric.length} points covered.`}
            </p>
            <ul className="mt-2 space-y-1.5">
              {item.rubric.map((point, i) => (
                <li key={i} className="flex items-start gap-2">
                  {feedback.met.includes(i)
                    ? <Check className="mt-0.5 size-5 shrink-0 text-good" aria-label="Covered" />
                    : <X className="mt-0.5 size-5 shrink-0 text-bad" aria-label="Missed" />}
                  <span className={feedback.met.includes(i) ? "" : "text-soft"}><Rich>{point}</Rich></span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-soft">Next step: <Rich>{feedback.next}</Rich></p>
          </div>
        )}
      </div>
      {!feedback && <>{shownHint}{hint}</>}
    </div>
  );
}
