"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LEVELS, makeResult, parseCapstoneState, portfolioMarkdown, submissionProblems,
  type AiAssistance, type CapstoneBrief, type CapstoneDeclaration, type CapstoneRecord, type CapstoneSubmission,
  type CriterionResult, type PerformanceLevel,
} from "@/lib/capstone";
import { capstoneStore, touchChanged } from "@/lib/progress";

const pct = (n: number) => `${Math.round(n * 100)}%`;
const LEVEL_LABEL: Record<PerformanceLevel, string> = {
  "not-yet": "Not yet", developing: "Developing", proficient: "Proficient", exemplary: "Exemplary",
};
const AI_LABEL: Record<AiAssistance, string> = {
  none: "No AI help", ideas: "AI for ideas or explanations",
  "code-or-text": "AI helped write some code or text", extensive: "AI did a large share — I directed and checked it",
};

type Declaration = Omit<CapstoneDeclaration, "declaredAt">;
const EMPTY_DECLARATION: Declaration = { ownWork: false, aiAssistance: "none", aiDetail: "", providerConsent: false };

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

/**
 * One capstone: brief, rubric, draft, declaration, assessment, record.
 * Drafting and self-assessment need no account and stay in this
 * browser; a recorded assessment needs an account and explicit
 * consent to send the submission to the assessment provider, and its
 * result joins the synced portfolio. If the assessment endpoint
 * cannot assess, nothing is recorded and self-assessment is offered
 * under its own name — never dressed up as a recorded result.
 */
export function Capstone({ brief }: { brief: CapstoneBrief }) {
  const state = capstoneStore.use();
  // Until the learner edits, the saved draft is the truth; after that,
  // local edits are, and autosave writes them back to the draft.
  const [edited, setEdited] = useState<{ fields: Record<string, string>; declaration: Declaration } | null>(null);
  const draft = state.drafts[brief.id];
  const fields = edited?.fields ?? draft?.fields ?? {};
  const declaration = edited?.declaration ?? draft?.declaration ?? EMPTY_DECLARATION;
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [ageBand, setAgeBand] = useState<string | null>(null);
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [detail, setDetail] = useState<{ outcome?: string; reasons?: string[]; nextSteps?: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [selfLevels, setSelfLevels] = useState<Record<string, PerformanceLevel>>({});
  const [showSelf, setShowSelf] = useState(false);
  type ServerRecord = { id: string; at: string; score: number; passed: boolean; detail?: { criteria?: CriterionResult[]; summary?: string } };
  const [serverRecords, setServerRecords] = useState<ServerRecord[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    fetch("/api/account").then((r) => r.json())
      .then((d) => { setSignedIn(!!d.learner); setAgeBand(d.learner?.ageBand ?? null); })
      .catch(() => setSignedIn(false));
    // Recorded results are the server's; this browser only keeps drafts
    // and self-assessments, so a local copy can never pose as recorded.
    fetch("/api/portfolio").then((r) => r.json())
      .then((d) => setServerRecords((d.portfolio?.records ?? []).filter(
        (r: { kind: string; briefId: string }) => r.kind === "capstone" && r.briefId === brief.id)))
      .catch(() => {});
  }, [brief.id]);

  function save(nextFields: Record<string, string>, nextDeclaration: Declaration) {
    setEdited({ fields: nextFields, declaration: nextDeclaration });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const now = new Date().toISOString();
      const current = capstoneStore.get();
      capstoneStore.set({
        ...current,
        drafts: { ...current.drafts, [brief.id]: { briefId: brief.id, fields: nextFields, declaration: nextDeclaration, updatedAt: now } },
      });
      touchChanged();
      setSavedAt(now);
    }, 600);
  }

  const submission = (recorded: boolean): CapstoneSubmission => ({
    id: `${brief.id}:${Date.now()}:${Math.random().toString(36).slice(2)}`,
    briefId: brief.id, domain: brief.domain, course: brief.course,
    at: new Date().toISOString(), fields,
    declaration: { ...declaration, declaredAt: new Date().toISOString() },
    recorded,
  });

  function keep(record: CapstoneRecord) {
    const current = capstoneStore.get();
    capstoneStore.set({ ...current, records: [...current.records, record].slice(-100) });
    touchChanged();
  }

  const recordedProblems = submissionProblems(brief, fields, declaration, { recorded: true, signedIn: !!signedIn });
  const selfProblems = submissionProblems(brief, fields, declaration, { recorded: false, signedIn: !!signedIn });

  async function assess() {
    if (recordedProblems.length || busy) return;
    setBusy(true); setSaid(null);
    const sub = submission(true);
    try {
      const r = await fetch("/api/capstone/assess", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ submission: sub, ...(ageBand && ageBand !== "18-plus" ? { guardianProviderConsent: guardianConsent } : {}) }),
      });
      const data = (await r.json().catch(() => ({}))) as {
        result?: unknown; error?: string; problems?: string[];
        assessment?: { outcome?: string; reasons?: string[]; nextSteps?: string[] };
      };
      if (data.assessment) setDetail(data.assessment);
      const checked = r.ok && data.result
        ? parseCapstoneState({ drafts: {}, records: [{ submission: sub, result: data.result }] })
        : null;
      if (!checked?.records[0] || !(data as { record?: ServerRecord }).record)
        throw new Error([data.error ?? "Assessment is unavailable just now.", ...(data.problems ?? [])].join(" "));
      const record = (data as { record: ServerRecord }).record;
      setServerRecords((prev) => [...prev.filter((r) => r.id !== record.id), record]);
      setSaid(`Assessed and recorded on the server: ${pct(record.score)} — ${record.passed ? "passed" : "not yet"}. It is in your portfolio below.`);
    } catch (e) {
      setSaid(`${e instanceof Error ? e.message : "Assessment is unavailable just now."} Nothing was recorded. You can self-assess against the rubric instead — that is labelled self-assessed and does not count as a recorded result.`);
      setShowSelf(true);
    } finally { setBusy(false); }
  }

  function selfAssess() {
    if (selfProblems.length) return;
    const criteria: CriterionResult[] = brief.rubric.map((c) => ({
      criterionId: c.id, level: selfLevels[c.id] ?? "not-yet",
      feedback: "Self-assessed against the rubric descriptors.",
    }));
    const sub = submission(false);
    const result = makeResult(brief, sub, criteria,
      "Self-assessment: your own judgement against the rubric, not a recorded result.",
      "self", new Date().toISOString());
    keep({ submission: sub, result });
    setSaid(`Self-assessed: ${pct(result.score)} — ${result.passed ? "at the pass standard by your judgement" : "not yet at the pass standard"}. Not recorded.`);
  }

  const mine = state.records.filter((r) => r.submission.briefId === brief.id && !r.result.recorded);
  const field = "mt-2 block w-full rounded-lg border bg-sheet px-3 py-2";

  return (
    <div>
      <p className="text-lg text-soft">{brief.summary} About {brief.estimatedHours} hours; take longer if you need. Pass is {pct(brief.passMark)} of the rubric.</p>
      {brief.task.map((p) => <p key={p.slice(0, 40)} className="mt-4">{p}</p>)}
      <ul className="mt-4 list-disc space-y-1 pl-5 text-soft">
        {brief.constraints.map((c) => <li key={c.slice(0, 40)}>{c}</li>)}
      </ul>

      <h2 className="mt-10 text-2xl font-bold">How it is judged</h2>
      <div className="mt-3 space-y-3">
        {brief.rubric.map((c) => (
          <details key={c.id} className="border-t pt-3">
            <summary className="min-h-11 cursor-pointer font-medium">{c.title} · {c.weight}%</summary>
            <p className="mt-1 text-soft">{c.descriptor}</p>
            <ul className="mt-2 space-y-1">
              {LEVELS.map((level) => (
                <li key={level}><span className="font-medium">{LEVEL_LABEL[level]}:</span> {c.levels[level]}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <h3 className="mt-6 text-lg font-semibold">What strong work tends to do</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-soft">
        {brief.exemplar.map((e) => <li key={e.slice(0, 40)}>{e}</li>)}
      </ul>

      <h2 className="mt-10 text-2xl font-bold">Your work</h2>
      <p className="mt-1 text-soft" aria-live="polite">
        {(savedAt ?? draft?.updatedAt) ? `Draft saved ${new Date(savedAt ?? draft!.updatedAt).toLocaleString()}${signedIn ? " — syncs with your account" : " in this browser"}.` : "Drafts save automatically in this browser."}
        {signedIn === false && <> An account is only needed for a recorded result. <Link className="underline underline-offset-4" href="/account">Sign in</Link></>}
      </p>
      {brief.deliverables.map((d) => (
        <label key={d.id} className="mt-6 block">
          <span className="font-semibold">{d.title}</span>
          <span className="block text-soft">{d.prompt}</span>
          {d.kind === "link" ? (
            <input type="url" inputMode="url" placeholder="https://…" className={`${field} min-h-11`}
              value={fields[d.id] ?? ""} onChange={(e) => save({ ...fields, [d.id]: e.target.value }, declaration)} />
          ) : (
            <textarea rows={d.kind === "code" ? 14 : 10} spellCheck={d.kind !== "code"}
              className={`${field} ${d.kind === "code" ? "font-mono text-sm" : ""}`}
              value={fields[d.id] ?? ""} onChange={(e) => save({ ...fields, [d.id]: e.target.value }, declaration)} />
          )}
          {d.minChars && <span className="mt-1 block text-sm text-soft">{(fields[d.id] ?? "").trim().length} / at least {d.minChars} characters</span>}
        </label>
      ))}

      <h2 className="mt-10 text-2xl font-bold">Declaration</h2>
      <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-1" checked={declaration.ownWork}
          onChange={(e) => save(fields, { ...declaration, ownWork: e.target.checked })} />
        <span>This is my own work, and I can explain every part of it.</span>
      </label>
      <label className="mt-3 block">AI help
        <select className={`${field} min-h-11 w-auto`} value={declaration.aiAssistance}
          onChange={(e) => save(fields, { ...declaration, aiAssistance: e.target.value as AiAssistance })}>
          {(Object.keys(AI_LABEL) as AiAssistance[]).map((k) => <option key={k} value={k}>{AI_LABEL[k]}</option>)}
        </select>
      </label>
      {declaration.aiAssistance !== "none" && (
        <label className="mt-3 block">What did AI help with?
          <textarea rows={3} className={field} value={declaration.aiDetail}
            onChange={(e) => save(fields, { ...declaration, aiDetail: e.target.value })} />
        </label>
      )}
      <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-1" checked={declaration.providerConsent}
          onChange={(e) => save(fields, { ...declaration, providerConsent: e.target.checked })} />
        <span>Send this submission to the assessment provider for a recorded result. Without this, nothing leaves this browser.</span>
      </label>

      {ageBand && ageBand !== "18-plus" && (
        <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-1" checked={guardianConsent}
            onChange={(e) => setGuardianConsent(e.target.checked)} />
          <span>A parent or guardian agrees to this submission being sent for recorded assessment.</span>
        </label>
      )}
      {said && <p className="mt-6 border-t pt-4" aria-live="polite">{said}</p>}
      {detail && (detail.reasons?.length || detail.nextSteps?.length) ? (
        <div className="mt-3">
          {detail.outcome && <p className="font-medium">Outcome: {detail.outcome === "pass" ? "Pass" : detail.outcome === "revise" ? "Revise and resubmit" : "Not yet"}</p>}
          {detail.reasons?.map((r) => <p key={r.slice(0, 60)} className="mt-1 text-soft">{r}</p>)}
          {detail.nextSteps?.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {detail.nextSteps.map((n) => <li key={n.slice(0, 60)}>{n}</li>)}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="btn-primary min-h-11" disabled={busy || recordedProblems.length > 0} onClick={() => void assess()}>
          {busy ? "Assessing…" : "Submit for recorded assessment"}
        </button>
        <button type="button" className="btn-quiet min-h-11" onClick={() => setShowSelf(!showSelf)}>
          Self-assess instead
        </button>
      </div>
      {recordedProblems.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-soft" aria-label="Before recorded assessment">
          {recordedProblems.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}

      {showSelf && (
        <div className="mt-8 border-t pt-6">
          <h3 className="text-xl font-semibold">Self-assessment — not recorded</h3>
          <p className="mt-1 text-soft">Judge each criterion against its descriptors above. This stays in this browser{signedIn ? " and syncs with your account" : ""}, labelled self-assessed.</p>
          {brief.rubric.map((c) => (
            <label key={c.id} className="mt-4 block">{c.title} · {c.weight}%
              <select className={`${field} min-h-11 w-auto`} value={selfLevels[c.id] ?? "not-yet"}
                onChange={(e) => setSelfLevels({ ...selfLevels, [c.id]: e.target.value as PerformanceLevel })}>
                {LEVELS.map((level) => <option key={level} value={level}>{LEVEL_LABEL[level]} — {c.levels[level]}</option>)}
              </select>
            </label>
          ))}
          <button type="button" className="btn-quiet mt-6 min-h-11" disabled={selfProblems.length > 0} onClick={selfAssess}>
            Save self-assessment
          </button>
          {selfProblems.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-soft">
              {selfProblems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          )}
        </div>
      )}

      {serverRecords.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-bold">Recorded results</h2>
          <div className="mt-3 space-y-4">
            {[...serverRecords].reverse().map((record) => (
              <details key={record.id} className="border-t pt-3">
                <summary className="min-h-11 cursor-pointer font-medium">
                  {new Date(record.at).toLocaleDateString()} · {pct(record.score)} · {record.passed ? "Passed" : "Not yet"} · Recorded on the server
                </summary>
                {record.detail?.summary && <p className="mt-1">{record.detail.summary}</p>}
                <ul className="mt-2 space-y-2">
                  {(record.detail?.criteria ?? []).map((c) => {
                    const criterion = brief.rubric.find((r) => r.id === c.criterionId);
                    return (
                      <li key={c.criterionId}>
                        <span className="font-medium">{criterion?.title ?? c.criterionId}</span>
                        {criterion ? ` · ${criterion.weight}%` : ""} · {LEVEL_LABEL[c.level]}
                        <span className="block text-soft">{c.feedback}</span>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ))}
          </div>
          <p className="mt-4"><Link className="underline underline-offset-4" href="/portfolio">Your portfolio</Link></p>
        </>
      )}

      {mine.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-bold">Self-assessments</h2>
          <div className="mt-3 space-y-4">
            {[...mine].reverse().map(({ submission: sub, result }) => (
              <details key={sub.id} className="border-t pt-3">
                <summary className="min-h-11 cursor-pointer font-medium">
                  {new Date(result.at).toLocaleDateString()} · {pct(result.score)} · {result.passed ? "Passed" : "Not yet"} · {result.recorded ? "Recorded" : "Self-assessed, not recorded"}
                </summary>
                <p className="mt-1">{result.summary}</p>
                <ul className="mt-2 space-y-2">
                  {result.criteria.map((c) => {
                    const criterion = brief.rubric.find((r) => r.id === c.criterionId);
                    return (
                      <li key={c.criterionId}>
                        <span className="font-medium">{criterion?.title ?? c.criterionId}</span>
                        {criterion ? ` · ${criterion.weight}%` : ""} · {LEVEL_LABEL[c.level]}
                        <span className="block text-soft">{c.feedback}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 text-soft">AI help declared: {AI_LABEL[sub.declaration.aiAssistance]}{sub.declaration.aiDetail ? ` — ${sub.declaration.aiDetail}` : ""}</p>
              </details>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn-quiet min-h-11"
              onClick={() => download("nudge-capstone-portfolio.md", portfolioMarkdown(state.records), "text/markdown")}>
              Export self-assessments (Markdown)
            </button>
            <button type="button" className="btn-quiet min-h-11"
              onClick={() => download("nudge-capstone-portfolio.json", JSON.stringify(state.records, null, 1), "application/json")}>
              Export self-assessments (JSON)
            </button>
          </div>
        </>
      )}
    </div>
  );
}
