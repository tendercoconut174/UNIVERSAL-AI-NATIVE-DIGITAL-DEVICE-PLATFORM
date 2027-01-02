"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CAPSTONE_BRIEFS } from "@/lib/capstone";

const pct = (n: number) => `${Math.round(n * 100)}%`;

interface RecordView {
  id: string; kind: "exam" | "capstone"; domain: string; course: string;
  briefId: string | null; score: number; passed: boolean; at: string;
  detail?: {
    chapters?: { chapter: string; score: number; of: number }[];
    criteria?: { criterionId: string; level: string; feedback: string }[];
    summary?: string;
  };
}
interface CredentialView {
  id: string; domain: string; course: string; issuedAt: string;
  revokedAt: string | null; credential: Record<string, unknown>;
}
interface PortfolioData {
  profile: { slug: string; displayName: string; isPublic: boolean; guardianPublicConsent: boolean };
  records: RecordView[];
  credentials: CredentialView[];
  mastery: { lessonsDone: number; lessonsMastered: number; projects: { slug: string; stepsDone: number }[] };
  credentialEnabled: boolean;
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

/**
 * Your portfolio: server-recorded exams and capstones, credentials,
 * mastery. Private by default — publishing is explicit and revocable,
 * and the public page shows passed results and counts only.
 */
export function Portfolio() {
  const [data, setData] = useState<PortfolioData | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [ageBand, setAgeBand] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [guardian, setGuardian] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function fetchPortfolio() {
    const [account, portfolio] = await Promise.all([
      fetch("/api/account").then((r) => r.json()).catch(() => ({})),
      fetch("/api/portfolio").then((r) => r.json()).catch(() => ({})),
    ]);
    return { account, portfolio };
  }
  function apply({ account, portfolio }: Awaited<ReturnType<typeof fetchPortfolio>>) {
    setSignedIn(!!account.learner);
    setAgeBand(account.learner?.ageBand ?? null);
    if (portfolio.portfolio) {
      setData(portfolio.portfolio);
      setName(portfolio.portfolio.profile.displayName);
      setGuardian(portfolio.portfolio.profile.guardianPublicConsent);
    }
  }
  const load = async () => apply(await fetchPortfolio());
  useEffect(() => {
    let live = true;
    fetchPortfolio().then((out) => { if (live) apply(out); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(isPublic: boolean) {
    setBusy(true); setSaid(null);
    try {
      const r = await fetch("/api/portfolio", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ displayName: name, isPublic, guardianPublicConsent: guardian }),
      });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error ?? "That could not be saved.");
      setSaid(isPublic ? "Portfolio is public. You can make it private again any time." : "Portfolio is private.");
      await load();
    } catch (e) {
      setSaid(e instanceof Error ? e.message : "That could not be saved.");
    } finally { setBusy(false); }
  }

  async function issue(domain: string, course: string) {
    setBusy(true); setSaid(null);
    try {
      const r = await fetch("/api/credential", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain, course }),
      });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error ?? "Credential could not be issued.");
      setSaid(out.alreadyIssued ? "Credential already issued — it is below." : "Credential issued — it is below.");
      await load();
    } catch (e) {
      setSaid(e instanceof Error ? e.message : "Credential could not be issued.");
    } finally { setBusy(false); }
  }

  if (signedIn === false)
    return (
      <p className="text-lg text-soft">
        A portfolio of recorded results needs an account, so it belongs to somebody.{" "}
        <Link className="underline underline-offset-4" href="/account">Sign in</Link> — learning never needs one.
      </p>
    );
  if (!data) return <p className="text-soft" aria-live="polite">Loading…</p>;

  const passed = (kind: string, domain: string, course: string) =>
    data.records.some((r) => r.kind === kind && r.domain === domain && r.course === course && r.passed);

  return (
    <div>
      <p className="text-lg text-soft">
        {data.mastery.lessonsDone} lessons done · {data.mastery.lessonsMastered} mastered
        {data.mastery.projects.length > 0 && <> · {data.mastery.projects.length} project{data.mastery.projects.length === 1 ? "" : "s"} under way</>}
      </p>

      <h2 className="mt-10 text-2xl font-bold">Credentials</h2>
      <p className="mt-1 text-soft">
        One per course: recorded exam pass + recorded capstone pass. Automated assessment, not proctored.
        {!data.credentialEnabled && " Signing is not switched on here yet — recorded results are safe meanwhile."}
      </p>
      <ul className="mt-4 space-y-3">
        {CAPSTONE_BRIEFS.map((brief) => {
          const credential = data.credentials.find(
            (c) => c.domain === brief.domain && c.course === brief.course && !c.revokedAt);
          const exam = passed("exam", brief.domain, brief.course);
          const capstone = passed("capstone", brief.domain, brief.course);
          return (
            <li key={brief.id} className="border-t pt-3">
              <span className="font-semibold">{brief.title}</span>
              <span className="block text-soft">
                Exam {exam ? "passed" : "not yet"} · Capstone {capstone ? "passed" : "not yet"}
                {credential && <> · Issued {new Date(credential.issuedAt).toLocaleDateString()}</>}
              </span>
              <span className="mt-2 flex flex-wrap gap-3">
                {!credential && (
                  <button type="button" className="btn-primary min-h-11" disabled={busy || !exam || !capstone || !data.credentialEnabled}
                    onClick={() => void issue(brief.domain, brief.course)}>
                    Issue credential
                  </button>
                )}
                {credential && (
                  <>
                    <Link className="btn-quiet inline-flex min-h-11 items-center" href={`/verify/${encodeURIComponent(credential.id)}`}>
                      Verify
                    </Link>
                    <button type="button" className="btn-quiet min-h-11"
                      onClick={() => download(`nudge-credential-${brief.course}.json`, JSON.stringify(credential.credential, null, 1))}>
                      Download JSON
                    </button>
                  </>
                )}
                <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/${brief.domain}/courses/${brief.course}/exam`}>Exam</Link>
                <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={`/${brief.domain}/courses/${brief.course}/capstone`}>Capstone</Link>
              </span>
            </li>
          );
        })}
      </ul>
      {data.credentials.some((c) => c.revokedAt) && (
        <p className="mt-3 text-soft">
          Revoked: {data.credentials.filter((c) => c.revokedAt).map((c) => c.course).join(", ")}.
        </p>
      )}

      <h2 className="mt-10 text-2xl font-bold">Recorded results</h2>
      {data.records.length === 0
        ? <p className="mt-2 text-soft">None yet. Recorded exams and capstones appear here, stored on the server.</p>
        : (
          <ul className="mt-3 space-y-3">
            {[...data.records].reverse().map((r) => (
              <li key={r.id} className="border-t pt-3">
                <span className="font-semibold">{r.kind === "exam" ? "Exam" : "Capstone"} · {r.course}</span>
                {" "}· {pct(r.score)} · {r.passed ? "Passed" : "Not yet"} · {new Date(r.at).toLocaleDateString()}
                {r.detail?.chapters && (
                  <span className="block text-soft">
                    {r.detail.chapters.map((c) => `${c.chapter} ${pct(c.score)}`).join(" · ")}
                  </span>
                )}
                {r.detail?.criteria && (
                  <span className="block text-soft">
                    {r.detail.criteria.map((c) => `${c.criterionId}: ${c.level}`).join(" · ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

      {data.mastery.projects.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-bold">Projects</h2>
          <ul className="mt-3 space-y-2">
            {data.mastery.projects.map((p) => (
              <li key={p.slug} className="border-t pt-2">{p.slug} · {p.stepsDone} step{p.stepsDone === 1 ? "" : "s"} done</li>
            ))}
          </ul>
        </>
      )}

      <h2 className="mt-10 text-2xl font-bold">Sharing</h2>
      <p className="mt-1 text-soft">
        Private by default. A public portfolio shows your display name, passed results,
        credentials and counts — never your email or age.
      </p>
      <label className="mt-4 block">Display name
        <input className="mt-2 block min-h-11 w-72 rounded-lg border bg-sheet px-3" value={name}
          onChange={(e) => setName(e.target.value)} placeholder="Nudge learner" />
      </label>
      {ageBand && ageBand !== "18-plus" && (
        <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-1" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} />
          <span>A parent or guardian agrees to this portfolio being public.</span>
        </label>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {data.profile.isPublic
          ? <button type="button" className="btn-quiet min-h-11" disabled={busy} onClick={() => void save(false)}>Make private</button>
          : <button type="button" className="btn-primary min-h-11" disabled={busy} onClick={() => void save(true)}>Make public</button>}
        <button type="button" className="btn-quiet min-h-11" disabled={busy} onClick={() => void save(data.profile.isPublic)}>Save name</button>
      </div>
      {data.profile.isPublic && (
        <p className="mt-3">
          Public link: <Link className="underline underline-offset-4" href={`/portfolio/${data.profile.slug}`}>/portfolio/{data.profile.slug}</Link>
        </p>
      )}
      {said && <p className="mt-4" aria-live="polite">{said}</p>}
    </div>
  );
}
