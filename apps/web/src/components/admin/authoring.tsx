"use client";

import { useMemo, useState } from "react";
import { Diagram } from "@/components/diagram";
import { Rich } from "@/components/text";
import type { LessonDraft } from "@/lib/authoring";
import { stored } from "@/lib/store";
import { cn } from "@/lib/utils";

export interface Catalogue {
  domain: string; title: string;
  courses: { id: string; title: string; chapters: string[]; lessons: { slug: string; title: string }[] }[];
}

interface Answer { draft: LessonDraft; problems: string[]; exportText: string }
interface Saved { at: string; topic: string; answer: Answer }

const savedDrafts = stored<Saved[]>("nudge:authoring-drafts", []);
const field = "mt-1 w-full rounded-md border bg-transparent px-3 py-2";
const button = "inline-flex min-h-11 items-center gap-2 rounded-md px-4 font-semibold";
const side = cn(button, "border hover:bg-wash disabled:opacity-50");

/**
 * The authoring copilot's desk. It drafts, validates and exports; it
 * cannot publish. Drafts live only in this browser (localStorage) until
 * the author downloads the export and puts it on a branch — the human
 * gate is review, integrity tests, pull request, merge.
 */
export function Authoring({ catalogue, enabled }: { catalogue: Catalogue[]; enabled: boolean }) {
  const [domain, setDomain] = useState(catalogue[0]?.domain ?? "");
  const courses = useMemo(() => catalogue.find((c) => c.domain === domain)?.courses ?? [], [catalogue, domain]);
  const [course, setCourse] = useState("");
  const chosen = courses.find((c) => c.id === course) ?? courses[0];
  const [chapter, setChapter] = useState("");
  const [topic, setTopic] = useState("");
  const [prerequisites, setPrerequisites] = useState("");
  const [benchIdea, setBenchIdea] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [json, setJson] = useState("");
  const saved = savedDrafts.use();
  const keep = (next: Saved[]) => savedDrafts.set(next);

  async function call(body: unknown) {
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/authoring", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
      });
      const data = await r.json() as Answer & { error?: string };
      if (!r.ok) throw new Error(data.error ?? "Drafting failed.");
      setAnswer(data);
      setJson(JSON.stringify(data.draft, null, 2));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Drafting failed.");
    } finally { setBusy(false); }
  }

  const generate = () => call({
    action: "generate",
    request: {
      topic, domain, course: chosen?.id ?? "", chapter: chapter || chosen?.chapters[0] || "",
      prerequisites: prerequisites.split(/[,\s]+/).filter(Boolean), benchIdea, notes,
    },
  });
  const revalidate = () => {
    try { void call({ action: "validate", draft: JSON.parse(json) }); }
    catch { setError("The edited draft is not valid JSON."); }
  };
  const download = () => {
    if (!answer) return;
    const url = URL.createObjectURL(new Blob([answer.exportText], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url; a.download = `draft-${answer.draft.lesson?.slug ?? "lesson"}.md`; a.click();
    URL.revokeObjectURL(url);
  };

  const draft = answer?.draft;
  const lesson = draft?.lesson;
  return (
    <div className="space-y-6">
      <section aria-label="The brief" className="rounded-lg border p-4">
        <h2 className="text-xl font-bold">Brief a new lesson</h2>
        <p className="mt-1 text-soft">
          The copilot drafts in house format, grounded in the neighbouring lessons. Nothing publishes:
          you review, export, put it on a branch, run the integrity suite, and merge by pull request.
          {!enabled && " Drafting is not switched on (TUTOR_API_KEY/TUTOR_MODEL); validation of a saved draft still works."}
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label>Topic<input className={field} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Learning-rate warmup" /></label>
          <label>Subject
            <select className={field} value={domain} onChange={(e) => { setDomain(e.target.value); setCourse(""); setChapter(""); }}>
              {catalogue.map((c) => <option key={c.domain} value={c.domain}>{c.title}</option>)}
            </select>
          </label>
          <label>Course
            <select className={field} value={chosen?.id ?? ""} onChange={(e) => { setCourse(e.target.value); setChapter(""); }}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </label>
          <label>Chapter (existing or new)
            <input className={field} value={chapter} onChange={(e) => setChapter(e.target.value)}
              placeholder={chosen?.chapters[0] ?? "Chapter name"} list="authoring-chapters" />
            <datalist id="authoring-chapters">{chosen?.chapters.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <label className="sm:col-span-2">Prerequisite slugs (comma separated, must exist)
            <input className={field} value={prerequisites} onChange={(e) => setPrerequisites(e.target.value)}
              placeholder={chosen?.lessons.slice(0, 2).map((l) => l.slug).join(", ")} />
          </label>
          <label className="sm:col-span-2">Bench idea — what the learner moves, and what it shows
            <textarea className={field} rows={3} value={benchIdea} onChange={(e) => setBenchIdea(e.target.value)} />
          </label>
          <label className="sm:col-span-2">Notes for the drafter (optional)
            <textarea className={field} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
        </div>
        <button className={cn(button, "mt-4 bg-ink text-page disabled:opacity-50")} disabled={busy || !enabled} onClick={generate}>
          {busy ? "Drafting…" : "Draft the lesson"}
        </button>
        {error && <p role="alert" className="mt-3 font-semibold">{error}</p>}
      </section>

      {saved.length > 0 && (
        <section aria-label="Saved drafts" className="rounded-lg border p-4">
          <h2 className="text-xl font-bold">Saved drafts (this browser only)</h2>
          <ul className="mt-2 space-y-2">
            {saved.map((s, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2">
                <span className="mr-auto">{s.topic} · {new Date(s.at).toLocaleString()} · {s.answer.problems.length} problem(s)</span>
                <button className={side} onClick={() => { setAnswer(s.answer); setJson(JSON.stringify(s.answer.draft, null, 2)); }}>Open</button>
                <button className={side} onClick={() => keep(saved.filter((_, k) => k !== i))}>Delete</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {answer && lesson && (
        <section aria-label="The draft" className="space-y-4">
          <div className="rounded-lg border p-4" aria-live="polite">
            <h2 className="text-xl font-bold">Validation</h2>
            {answer.problems.length === 0
              ? <p className="mt-1">No machine-checkable problems. That means ready for your review — not correct. Facts, bench maths and quiz answers are yours to check, and the integrity suite still runs on the branch.</p>
              : <ul className="mt-2 list-disc space-y-1 pl-5">{answer.problems.map((p, i) => <li key={i}>{p}</li>)}</ul>}
            {!!draft?.checkFirst?.length && (
              <>
                <h3 className="mt-4 font-bold">Check first (the drafter&apos;s own list)</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5">{draft.checkFirst.map((c, i) => <li key={i}>{c}</li>)}</ul>
              </>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button className={side} onClick={download} disabled={!answer.exportText}>Download export (.md)</button>
              <button className={side} onClick={() => keep([{ at: new Date().toISOString(), topic: topic || lesson.title, answer }, ...saved].slice(0, 20))}>
                Save draft in this browser
              </button>
            </div>
          </div>

          <article className="rounded-lg border p-4">
            <p className="text-soft">{draft?.placement.domain} · {draft?.placement.course} · {draft?.placement.chapter} · {lesson.minutes} min</p>
            <h2 className="text-2xl font-bold">{lesson.title}</h2>
            <p className="mt-1 text-soft">{lesson.summary}</p>
            {lesson.idea && <div className="mt-4 space-y-2"><Rich>{lesson.idea.what}</Rich><Rich>{lesson.idea.problem}</Rich></div>}
            {lesson.picture?.map((p, i) => (
              <figure key={i} className="mt-4">
                {p.d.kind !== "curve" && <Diagram d={p.d} />}
                <figcaption className="mt-1 text-soft"><Rich>{p.say}</Rich></figcaption>
              </figure>
            ))}
            <h3 className="mt-5 font-bold">Bench</h3>
            <p><Rich>{lesson.bench}</Rich></p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {lesson.experiments?.map((e, i) => <li key={i}><Rich>{e.try}</Rich> — <Rich>{e.see}</Rich></li>)}
            </ol>
            <h3 className="mt-5 font-bold">Quiz (answers marked for review)</h3>
            <ol className="mt-2 list-decimal space-y-3 pl-5">
              {lesson.quiz?.map((q, i) => (
                <li key={i}><Rich>{q.q}</Rich>
                  <ul className="mt-1 space-y-1">
                    {q.options.map((o, k) => <li key={k}>{k === q.answer ? "✓ " : "· "}<Rich>{o}</Rich></li>)}
                  </ul>
                  <p className="text-soft"><Rich>{q.why}</Rich></p>
                </li>
              ))}
            </ol>
            <h3 className="mt-5 font-bold">Bench code ({draft?.bench.component}, {draft?.bench.file})</h3>
            <pre className="mt-2 max-h-96 overflow-auto rounded-md border p-3 text-xs">{draft?.bench.code}</pre>
          </article>

          <div className="rounded-lg border p-4">
            <h2 className="text-xl font-bold">Edit the draft</h2>
            <p className="mt-1 text-soft">Edit any field as JSON, then re-validate. The export is regenerated from the edited draft.</p>
            <label className="mt-3 block">Draft JSON
              <textarea className={cn(field, "font-mono text-xs")} rows={18} value={json} onChange={(e) => setJson(e.target.value)} />
            </label>
            <button className={cn(side, "mt-3")} disabled={busy} onClick={revalidate}>Re-validate</button>
          </div>
        </section>
      )}
    </div>
  );
}
