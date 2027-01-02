"use client";

import { noteAiUse } from "@/lib/analytics-client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { retrievalSession, type RetrievalItem } from "@/lib/retrieval";
import { recordAttempt } from "@/lib/marks";
import { tutorConsent, useEvents } from "@/lib/progress";
import { tutorEnabled } from "@/lib/tutor-enabled";
import type { FreeFeedback } from "@/lib/practice";
import { useGuide } from "./guide";

const button = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold";
const MODE = { questions: "Questions", calculation: "Calculation", "teach-back": "Teach it back" } as const;

/** Teach-back: explain it, then compare — AI rubric feedback if consented, self-check otherwise. */
function TeachBack({ item }: { item: RetrievalItem }) {
  const g = useGuide();
  const consent = tutorConsent.use();
  const [enabled, setEnabled] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<FreeFeedback | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [rated, setRated] = useState(false);
  const place = g.at(item.slug);
  const rubric = [place.why, place.needs.length
    ? `Says what it builds on: ${place.needs.map((n) => g.at(n).title).join(", ")}`
    : "Gives a concrete example"].filter((r) => r.length >= 8);
  useEffect(() => { let live = true; tutorEnabled("/api/practice").then((on) => { if (live) setEnabled(on); }); return () => { live = false; }; }, []);
  const record = (outcome: number, assisted: boolean) => recordAttempt(item.slug, "questions", {
    outcome, misses: outcome >= 1 ? 0 : 1, firstTry: true, item: 0,
    generated: true, genItem: `gen:teach:${item.slug}`, ...(assisted ? { assisted: true, hint: 1 } : {}),
  });
  const ask = async () => {
    if (!text.trim() || feedback) return;
    setBusy(true);
    try {
      const r = await fetch("/api/practice", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "feedback", domain: g.domain.id, slug: place.name, consent: true,
          stem: `Explain ${item.title} in your own words.`, rubric, answer: text.trim() }),
      });
      noteAiUse("teach-back", r);
      const data = (await r.json().catch(() => null)) as (FreeFeedback & { error?: string }) | null;
      if (data && typeof data.score === "number") { setFeedback(data); record(data.score, data.missed.length > 0); }
      else setRevealed(true);
    } catch { setRevealed(true); } finally { setBusy(false); }
  };
  return (
    <div className="mt-3">
      <label htmlFor={`teach-${item.slug}`} className="font-semibold">Explain {item.title} in your own words.</label>
      <textarea id={`teach-${item.slug}`} value={text} maxLength={2000} rows={3} readOnly={Boolean(feedback) || rated}
        onChange={(e) => setText(e.target.value)} className="mt-2 w-full rounded-md border bg-page px-3 py-2" placeholder="In your own words…" />
      {!feedback && !rated && (
        <div className="mt-2 flex flex-wrap gap-2">
          {consent && enabled
            ? <button type="button" onClick={ask} disabled={busy || !text.trim()} className={`${button} bg-ink text-page hover:bg-ink/85 disabled:opacity-50`}>{busy ? "Marking…" : "Get feedback"}</button>
            : <button type="button" onClick={() => setRevealed(true)} disabled={!text.trim()} className={`${button} bg-ink text-page hover:bg-ink/85 disabled:opacity-50`}>Compare</button>}
        </div>
      )}
      <div aria-live="polite">
        {feedback && <p className="mt-3">{feedback.met.length} of {rubric.length} points covered. <span className="text-soft">Next: {feedback.next}</span></p>}
        {revealed && !feedback && (
          <div className="mt-3">
            <p className="border-l-2 border-brand pl-4 text-soft">{place.why}</p>
            {!rated && <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => { record(1, false); setRated(true); }} className={`${button} border hover:bg-wash`}>I had it</button>
              <button type="button" onClick={() => { record(0.4, true); setRated(true); }} className={`${button} border hover:bg-wash`}>Shaky</button>
            </div>}
          </div>
        )}
      </div>
    </div>
  );
}

/** A short mixed review: faded, shaky and unverified, interleaved. */
export function Retrieval() {
  const g = useGuide();
  const log = useEvents();
  const [open, setOpen] = useState<string | null>(null);
  const items = useMemo(() => retrievalSession(g.places, g.evidence, log, new Date(), 8, g.st), [g.places, g.evidence, log, g.st]);
  if (!items.length) return null;
  return (
    <section aria-labelledby="retrieval-heading">
      <h2 id="retrieval-heading" className="mb-3 text-2xl font-bold tracking-tight">Review, mixed</h2>
      <ul>
        {items.map((item) => (
          <li key={item.slug} className="border-t py-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="font-semibold">{item.title} <span className="text-sm font-normal text-soft">· {MODE[item.mode]} · {item.why}</span></span>
              {item.mode === "teach-back"
                ? <button type="button" aria-expanded={open === item.slug} onClick={() => setOpen(open === item.slug ? null : item.slug)} className="inline-flex min-h-11 items-center gap-1 font-semibold hover:text-brand">Teach it back <ArrowRight className="size-4" /></button>
                : <Link href={item.href} className="inline-flex min-h-11 items-center gap-1 font-semibold hover:text-brand">Open <ArrowRight className="size-4" /></Link>}
            </div>
            {item.mode === "teach-back" && open === item.slug && <TeachBack item={item} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
