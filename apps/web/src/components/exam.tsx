"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  buildExam, retakeAt, scoreExam, MINUTES_PER_ITEM, PASS_MARK,
  type Answer, type ExamAttempt, type ExamItem, type ExamLesson, type ExamResult,
} from "@/lib/exam";
import { recordAttempt } from "@/lib/marks";
import { stored } from "@/lib/store";
import { Rich } from "./text";

const attemptsStore = stored<ExamAttempt[]>("nudge:exam-attempts", []);
interface Sitting { key: string; seed: string; recorded: boolean; answers: Answer[]; at: number; startedAt: string; sittingId?: string }
const sittingStore = stored<Sitting | null>("nudge:exam-sitting", null);

const pct = (n: number) => `${Math.round(n * 100)}%`;

/**
 * A mastery exam sitting. No hints, no tutor, no feedback until submit —
 * that separation from practice is the point. Signed-out learners take
 * the same form as practice; a recorded attempt (the credential track)
 * needs an account, so the result belongs to somebody. An interrupted
 * sitting resumes from this browser; the form is seeded, so it is the
 * same form, and the attempt is still unaided or it is not worth much.
 */
export function Exam({ domain, course, title, lessons }: { domain: string; course: string; title: string; lessons: ExamLesson[] }) {
  const key = `${domain}:${course}`;
  const attempts = attemptsStore.use();
  const storedSitting = sittingStore.use();
  const [paused, setPaused] = useState(false);
  const sitting = !paused && storedSitting?.key === key ? storedSitting : null;
  const setSitting = (s: Sitting | null) => { setPaused(false); sittingStore.set(s); };
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [serverAttempts, setServerAttempts] = useState<ExamAttempt[]>([]);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [result, setResult] = useState<{ items: ExamItem[]; answers: Answer[]; r: ExamResult; recorded: boolean } | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    fetch("/api/account").then((r) => r.json()).then((d) => setSignedIn(!!d.learner)).catch(() => setSignedIn(false));
    fetch(`/api/exam?domain=${domain}&course=${course}`).then((r) => r.json())
      .then((d) => setServerAttempts((d.records ?? []).map((r: { id: string; at: string; score: number; passed: boolean; detail?: { chapters?: ExamAttempt["chapters"] } }) => ({
        id: r.id, domain, course, at: r.at, score: r.score, passed: r.passed, recorded: true, chapters: r.detail?.chapters ?? [],
      })))).catch(() => {});
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, [key, domain, course]);

  const items = useMemo(() => (sitting ? buildExam(lessons, sitting.seed) : []), [lessons, sitting]);
  // Recorded attempts are the server's; this browser only keeps practice forms.
  const mine = [...attempts.filter((a) => a.domain === domain && a.course === course && !a.recorded), ...serverAttempts]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const blockedUntil = retakeAt(serverAttempts, domain, course, now);
  const length = buildExam(lessons, "blueprint").length;

  async function start(recorded: boolean) {
    setSaid(null);
    if (!recorded) {
      const s: Sitting = {
        key, seed: `${key}:${Date.now()}:${Math.random().toString(36).slice(2)}`,
        recorded, answers: [], at: 0, startedAt: new Date().toISOString(),
      };
      sittingStore.set(s);
      setSitting(s);
      setResult(null);
      return;
    }
    // Recorded sittings are issued by the server: its seed, its cooldown.
    setBusy(true);
    try {
      const r = await fetch("/api/exam", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "start", domain, course }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.sittingId) throw new Error(data.error ?? "Recorded exams are unavailable just now.");
      const s: Sitting = {
        key, seed: data.seed, sittingId: data.sittingId,
        recorded, answers: [], at: 0, startedAt: data.startedAt,
      };
      sittingStore.set(s);
      setSitting(s);
      setResult(null);
    } catch (e) {
      setSaid(e instanceof Error ? e.message : "Recorded exams are unavailable just now.");
    } finally { setBusy(false); }
  }

  function answer(i: number, value: Answer) {
    if (!sitting) return;
    const answers = [...sitting.answers];
    answers[i] = value;
    const s = { ...sitting, answers };
    sittingStore.set(s);
    setSitting(s);
  }

  async function submit() {
    if (!sitting || busy) return;
    let r = scoreExam(items, sitting.answers);
    let attempt: ExamAttempt = {
      id: sitting.seed, domain, course, at: new Date().toISOString(),
      score: r.score, passed: r.passed, recorded: sitting.recorded,
      chapters: r.chapters.map(({ chapter, score, of }) => ({ chapter, score, of })),
    };
    if (sitting.recorded) {
      // The server marks recorded sittings; this browser sends answers only.
      setBusy(true); setSaid(null);
      try {
        const res = await fetch("/api/exam", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "submit", domain, course, sittingId: sitting.sittingId, answers: sitting.answers }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.record) throw new Error(data.error ?? "That sitting could not be recorded.");
        attempt = {
          id: data.record.id, domain, course, at: data.record.at,
          score: data.record.score, passed: data.record.passed, recorded: true,
          chapters: data.record.detail?.chapters ?? attempt.chapters,
        };
        r = { ...r, score: data.record.score, passed: data.record.passed, scores: data.scores ?? r.scores };
        setServerAttempts((prev) => [...prev.filter((a) => a.id !== attempt.id), attempt]);
      } catch (e) {
        setSaid(`${e instanceof Error ? e.message : "That sitting could not be recorded."} Your answers stay in this browser — submit again when it works.`);
        setBusy(false);
        return;
      }
      setBusy(false);
    } else {
      attemptsStore.set([...attempts, attempt].slice(-100));
    }
    // Strong evidence: unaided, unseen, double-weighted in the learner model.
    items.forEach((item, i) => {
      recordAttempt(item.slug, item.kind === "calculation" ? "calculation" : "questions", {
        outcome: r.scores[i], misses: r.scores[i] >= 1 ? 0 : 1, firstTry: r.scores[i] >= 1,
        item: item.kind === "mcq" ? item.item : 0, exam: attempt.id.slice(0, 80),
      });
    });
    sittingStore.set(null);
    setResult({ items, answers: sitting.answers, r, recorded: sitting.recorded });
    setSitting(null);
  }

  if (result) {
    const { r } = result;
    return (
      <div>
        <h2 className="text-3xl font-bold">{r.passed ? "Passed" : "Not yet"} · {pct(r.score)}</h2>
        <p className="mt-2 text-soft">
          {result.recorded ? "Recorded attempt." : "Practice form — not recorded."} Pass is {pct(PASS_MARK)} with every chapter at half or better.
        </p>
        <h3 className="mt-8 text-xl font-semibold">By chapter</h3>
        <ul className="mt-3 space-y-3">
          {r.chapters.map((c) => (
            <li key={c.chapter} className="border-t pt-3">
              <span className="font-medium">{c.chapter}</span> · {pct(c.score)} of {c.of}
              {c.repair.length > 0 && (
                <span className="block text-soft">Repair: {c.repair.map((x, i) => (
                  <span key={x.slug}>{i > 0 && ", "}<Link className="underline underline-offset-4" href={x.href}>{x.title}</Link></span>
                ))}</span>
              )}
            </li>
          ))}
        </ul>
        <h3 className="mt-8 text-xl font-semibold">Review</h3>
        <ol className="mt-3 space-y-6">
          {result.items.map((item, i) => (
            <li key={item.id} className="border-t pt-4">
              <p className="font-medium"><Rich>{item.ask}</Rich></p>
              <p className="mt-1 text-soft">{r.scores[i] >= 1 ? "Right." : r.scores[i] > 0 ? `Partly (${pct(r.scores[i])}).` : "Not right."}
                {item.kind === "mcq" && item.options && <> Answer: <Rich>{item.options[item.answer!]}</Rich></>}
                {item.kind === "calculation" && <> Answer: {item.answer}.</>}
              </p>
              {item.why && <p className="mt-1"><Rich>{item.why}</Rich></p>}
              {item.points && <p className="mt-1 text-soft">Points: {item.points.map((p) => p.label).join("; ")}.</p>}
            </li>
          ))}
        </ol>
        <p className="mt-8"><Link className="underline underline-offset-4" href={`/${domain}/courses/${course}`}>Back to {title}</Link></p>
      </div>
    );
  }

  if (sitting) {
    const i = Math.min(sitting.at, items.length - 1);
    const item = items[i];
    const answered = items.filter((_, j) => sitting.answers[j] !== undefined && sitting.answers[j] !== "").length;
    const move = (at: number) => { const s = { ...sitting, at }; sittingStore.set(s); setSitting(s); };
    return (
      <div>
        <p className="text-soft" aria-live="polite">
          {sitting.recorded ? "Recorded attempt" : "Practice form"} · Question {i + 1} of {items.length} · {answered} answered · about {items.length * MINUTES_PER_ITEM} minutes, no cutoff
        </p>
        <div className="mt-3 h-1.5 rounded bg-sheet" role="progressbar" aria-valuenow={answered} aria-valuemin={0} aria-valuemax={items.length} aria-label="Answered">
          <div className="h-full rounded bg-brand" style={{ width: `${items.length ? (answered / items.length) * 100 : 0}%` }} />
        </div>
        {item && (
          <fieldset className="mt-8">
            <legend className="text-lg font-semibold"><Rich>{item.ask}</Rich></legend>
            {item.kind === "mcq" && item.options && (
              <div className="mt-4 grid gap-2">
                {item.options.map((option, k) => (
                  <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border bg-sheet px-4 py-2.5">
                    <input type="radio" name={item.id} checked={sitting.answers[i] === k} onChange={() => answer(i, k)} />
                    <span><Rich>{option}</Rich></span>
                  </label>
                ))}
              </div>
            )}
            {item.kind === "calculation" && (
              <label className="mt-4 block">Your answer
                <input inputMode="decimal" className="mt-2 block min-h-11 w-56 rounded-lg border bg-sheet px-3"
                  value={typeof sitting.answers[i] === "string" ? sitting.answers[i] : ""}
                  onChange={(e) => answer(i, e.target.value)} />
              </label>
            )}
            {item.kind === "explain" && (
              <label className="mt-4 block">In your own words
                <textarea rows={5} className="mt-2 block w-full rounded-lg border bg-sheet px-3 py-2"
                  value={typeof sitting.answers[i] === "string" ? sitting.answers[i] : ""}
                  onChange={(e) => answer(i, e.target.value)} />
              </label>
            )}
          </fieldset>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" className="btn-quiet min-h-11" disabled={i === 0} onClick={() => move(i - 1)}>Previous</button>
          {i < items.length - 1
            ? <button type="button" className="btn-quiet min-h-11" onClick={() => move(i + 1)}>Next</button>
            : <button type="button" className="btn-primary min-h-11" onClick={() => {
                if (answered < items.length && !window.confirm(`${items.length - answered} unanswered. Submit anyway?`)) return;
                void submit();
              }}>{busy ? "Submitting…" : "Submit"}</button>}
          <button type="button" className="min-h-11 px-3 text-soft underline underline-offset-4"
            onClick={() => { if (window.confirm("Leave this sitting? Answers so far stay in this browser.")) setPaused(true); }}>
            Pause
          </button>
        </div>
        {said && <p className="mt-4" aria-live="polite">{said}</p>}
        <nav aria-label="Questions" className="mt-6 flex flex-wrap gap-1.5">
          {items.map((x, j) => (
            <button key={x.id} type="button" aria-label={`Question ${j + 1}${sitting.answers[j] !== undefined && sitting.answers[j] !== "" ? ", answered" : ""}`}
              aria-current={j === i || undefined} onClick={() => move(j)}
              className={`min-h-11 min-w-11 rounded-lg border px-2 ${j === i ? "border-brand font-bold" : ""} ${sitting.answers[j] !== undefined && sitting.answers[j] !== "" ? "bg-sheet" : ""}`}>
              {j + 1}
            </button>
          ))}
        </nav>
      </div>
    );
  }

  const hasPaused = paused && storedSitting?.key === key;
  return (
    <div>
      <p className="text-lg text-soft">
        {length} questions across every chapter, mixed kinds, no hints or tutor. About {length * MINUTES_PER_ITEM} minutes; take longer if you need.
        Pass is {pct(PASS_MARK)} with every chapter at half or better. It shows unaided understanding of this course — it is not proctored and does not prove identity.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {hasPaused
          ? <button type="button" className="btn-primary min-h-11" onClick={() => setPaused(false)}>Resume</button>
          : <>
              <button type="button" className="btn-primary min-h-11" disabled={!signedIn || !!blockedUntil || busy} onClick={() => void start(true)}>
                Start recorded attempt
              </button>
              <button type="button" className="btn-quiet min-h-11" onClick={() => void start(false)}>Practice form</button>
            </>}
      </div>
      {said && <p className="mt-3" aria-live="polite">{said}</p>}
      {signedIn === false && <p className="mt-3 text-soft">Recorded attempts need an account, so the result is yours to keep. <Link className="underline underline-offset-4" href="/account">Sign in</Link> — learning and practice never need one.</p>}
      {blockedUntil && <p className="mt-3 text-soft">Next recorded attempt from {new Date(blockedUntil).toLocaleString()}. Practice forms stay open; the retake is a fresh form.</p>}
      {mine.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-semibold">Attempts</h2>
          <ul className="mt-3 space-y-2">
            {[...mine].reverse().map((a) => (
              <li key={a.id} className="border-t pt-2">
                {new Date(a.at).toLocaleDateString()} · {pct(a.score)} · {a.passed ? "Passed" : "Not yet"} · {a.recorded ? "Recorded" : "Practice"}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
