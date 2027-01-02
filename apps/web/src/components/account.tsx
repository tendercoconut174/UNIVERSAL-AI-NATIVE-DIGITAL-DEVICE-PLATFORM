"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { applySync, collectSync, snapshot } from "@/lib/progress";
import { stored } from "@/lib/store";
import { cn } from "@/lib/utils";

/**
 * Optional accounts, offered as a benefit and never a wall. When accounts
 * are not switched on this renders nothing and the site is exactly the
 * local-only site it was. Signed out, learning is complete; signed in,
 * progress syncs across devices. The prompt on the progress page can be
 * dismissed for good, and nothing nags.
 */
interface LearnerInfo { email: string; ageBand: string; analyticsConsent: boolean }
interface Status { enabled: boolean; emailReset?: boolean; learner?: LearnerInfo | null }

const dismissed = stored<boolean>("nudge:account-prompt-dismissed", false);
const pending = stored<boolean>("nudge:sync-pending", false);
const analyticsSent = stored<{ day: string; done: string[] }>("nudge:analytics-sent", { day: "", done: [] });

async function call(body: Record<string, unknown>): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  try {
    const r = await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return { ok: r.ok, data: (await r.json().catch(() => ({}))) as Record<string, unknown> };
  } catch { return { ok: false, data: {} }; }
}

let probing: Promise<Status> | null = null;
const probe = (): Promise<Status> =>
  (probing ??= fetch("/api/account").then((r) => r.json()).catch(() => ({ enabled: false })) as Promise<Status>);
const reprobe = () => { probing = null; return probe(); };

export function useAccountStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => { let live = true; probe().then((s) => { if (live) setStatus(s); }); return () => { live = false; }; }, []);
  const refresh = useCallback(async () => { const s = await reprobe(); setStatus(s); return s; }, []);
  return { status, refresh };
}

/** Sync engine: on sign-in, on change (debounced), on tab-hide, back online. Offline work queues. */
export function useSync(learner: LearnerInfo | null | undefined) {
  const [state, setState] = useState<"idle" | "syncing" | "synced" | "offline">("idle");
  const busy = useRef(false);
  const sync = useCallback(async () => {
    if (!learner || busy.current) return;
    busy.current = true; setState("syncing");
    const mine = collectSync();
    const { ok, data } = await call({ action: "sync", state: mine });
    if (ok && data.state) {
      applySync(data.state as Parameters<typeof applySync>[0]);
      pending.set(false); setState("synced");
      // Consented, aggregated analytics: one session marker a day, and
      // lessons completed since last time. Nothing else, no free text.
      if (learner.analyticsConsent) {
        const day = new Date().toISOString().slice(0, 10);
        const sent = analyticsSent.get();
        const done = snapshot().done;
        const fresh = done.filter((s) => !sent.done.includes(s));
        const events = [
          ...(sent.day !== day ? [{ kind: "session_started", domain: "ai" }] : []),
          ...fresh.slice(0, 90).map((slug) => ({ kind: "lesson_completed", domain: slug.includes(":") ? slug.split(":")[0] : "ai", slug })),
        ];
        if (events.length) {
          const counted = await call({ action: "analytics", consent: true, events });
          if (counted.ok) analyticsSent.set({ day, done });
        }
      }
    } else { pending.set(true); setState("offline"); }
    busy.current = false;
  }, [learner]);

  useEffect(() => {
    if (!learner) return;
    const kick = setTimeout(() => void sync(), 0);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => { clearTimeout(timer); timer = setTimeout(() => void sync(), 4000); };
    const visible = () => { if (document.visibilityState === "hidden") void sync(); };
    window.addEventListener("storage", soon);
    window.addEventListener("online", soon);
    document.addEventListener("visibilitychange", visible);
    const every = setInterval(() => void sync(), 60_000);
    return () => {
      clearTimeout(kick); clearTimeout(timer); clearInterval(every);
      window.removeEventListener("storage", soon);
      window.removeEventListener("online", soon);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [learner, sync]);
  return { state, sync, queued: pending.use() };
}

/** Header affordance: nothing at all when accounts are off. */
export function AccountLink() {
  const { status } = useAccountStatus();
  useSync(status?.learner);
  if (!status?.enabled) return null;
  return (
    <Link href="/account" className="hidden min-h-10 items-center rounded-md px-2.5 text-sm font-semibold whitespace-nowrap hover:bg-wash min-[560px]:flex">
      {status.learner ? "My account" : "Sign in"}
    </Link>
  );
}

const input = "min-h-11 w-full rounded-md border bg-sheet px-3 py-2";
const button = "inline-flex min-h-11 items-center justify-center rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85 disabled:opacity-50";
const quiet = "inline-flex min-h-11 items-center justify-center rounded-md border px-4 font-semibold hover:bg-wash disabled:opacity-50";

/** The account surface: benefit copy first, forms second, exit always visible. */
export function AccountPanel({ full = false }: { full?: boolean }) {
  const { status, refresh } = useAccountStatus();
  const learner = status?.learner ?? null;
  const { state: syncState, sync, queued } = useSync(full ? learner : null);
  const [mode, setMode] = useState<"signup" | "login" | "reset">("signup");
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [ageBand, setAgeBand] = useState("18-plus");
  const hidePrompt = dismissed.use();
  const hasResetToken = useSyncExternalStore(() => () => {}, () => !!new URLSearchParams(window.location.search).get("reset"), () => false);

  const shownMode = hasResetToken && mode === "signup" ? "reset" : mode;
  if (!status?.enabled) return null;
  if (!full && !learner && hidePrompt) return null;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setSaid(null);
    const f = new FormData(e.currentTarget);
    const body: Record<string, unknown> = { action: shownMode === "reset" ? "reset-request" : shownMode };
    for (const [k, v] of f.entries()) body[k] = v;
    body.guardianConsent = f.get("guardianConsent") === "on";
    body.analyticsConsent = f.get("analyticsConsent") === "on";
    if (shownMode === "reset" && typeof window !== "undefined") {
      const token = new URLSearchParams(window.location.search).get("reset");
      if (token) { body.action = "reset"; body.token = token; }
    }
    const { ok, data } = await call(body);
    setBusy(false);
    if (!ok) { setSaid({ text: String(data.error ?? "That did not work. Try again."), bad: true }); return; }
    if (shownMode === "reset") { setSaid({ text: String(data.said ?? "Done. Sign in with your new password.") }); setMode("login"); return; }
    await refresh();
    setSaid({ text: "Signed in. Your progress from this browser is syncing to your account — nothing is lost, and learning here still works signed out." });
  };

  if (learner) {
    return (
      <section aria-label="Your account" className="rounded-lg border bg-sheet p-5">
        <h2 className="text-2xl font-bold tracking-tight">Your account</h2>
        <p className="mt-2 text-soft">Signed in as <strong className="text-ink">{learner.email}</strong>. Progress syncs across your devices; this browser keeps its own copy too, so learning works offline and signed out.</p>
        <p role="status" className="mt-2 text-sm text-soft">
          {syncState === "syncing" ? "Syncing…" : syncState === "synced" ? "Synced." : queued ? "Changes are queued and will sync when you are back online." : "Sync is on."}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className={quiet} onClick={() => void sync()}>Sync now</button>
          <button type="button" className={quiet} onClick={async () => { await call({ action: "logout" }); await refresh(); setSaid({ text: "Signed out. Everything you learned stays in this browser." }); }}>Sign out</button>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={learner.analyticsConsent} onChange={async (e) => { await call({ action: "analytics-consent", on: e.target.checked }); await refresh(); }} />
            Count my learning in aggregated analytics
          </label>
        </div>
        {full && <AccountDanger refresh={refresh} setSaid={setSaid} />}
        <p role="status" className={cn("mt-3 min-h-6", said?.bad && "text-bad")}>{said?.text}</p>
      </section>
    );
  }

  return (
    <section aria-label="Optional account" className="rounded-lg border bg-sheet p-5">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Keep your progress everywhere — optional</h2>
        {!full && <button type="button" className="shrink-0 text-soft underline underline-offset-4 hover:text-ink" onClick={() => dismissed.set(true)}>No thanks</button>}
      </div>
      <p className="mt-2 max-w-2xl text-soft">
        You do not need an account to learn here — every lesson, the tutor, planning and practice work without one, and progress kept only in this browser is a permanent, first-class option.
        An account simply syncs that progress across your devices, and will hold your credential when exams arrive.
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Account">
        {(["signup", "login", "reset"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={shownMode === m} onClick={() => setMode(m)}
            className={cn("min-h-11 rounded-md border px-4 font-semibold hover:bg-wash", shownMode === m && "bg-wash text-brand")}>
            {m === "signup" ? "Create account" : m === "login" ? "Sign in" : "Reset password"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-4 grid max-w-md gap-3">
        <label className="grid gap-1 font-semibold">Email
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
        {(shownMode !== "reset" || hasResetToken) && (
          <label className="grid gap-1 font-semibold">Password
            <input name="password" type="password" required minLength={shownMode === "signup" ? 10 : undefined}
              autoComplete={shownMode === "login" ? "current-password" : "new-password"} className={input} />
            {shownMode === "signup" && <span className="text-sm font-normal text-soft">At least 10 characters.</span>}
          </label>
        )}
        {shownMode === "signup" && (
          <>
            <label className="grid gap-1 font-semibold">Learner age
              <select name="ageBand" value={ageBand} onChange={(e) => setAgeBand(e.target.value)} className={input}>
                <option value="18-plus">18 or over</option>
                <option value="13-17">13 to 17</option>
                <option value="under-13">Under 13</option>
              </select>
            </label>
            {ageBand !== "18-plus" && (
              <>
                <label className="grid gap-1 font-semibold">Parent or guardian email
                  <input name="guardianEmail" type="email" required autoComplete="email" className={input} />
                </label>
                <label className="flex items-start gap-2">
                  <input name="guardianConsent" type="checkbox" required className="mt-1" />
                  <span>A parent or guardian agrees to this account and to progress being synced for the learner.</span>
                </label>
              </>
            )}
            <label className="flex items-start gap-2">
              <input name="analyticsConsent" type="checkbox" className="mt-1" />
              <span>Count my learning in aggregated analytics that improve the institute. No name or free text is counted, and this can be switched off any time.</span>
            </label>
          </>
        )}
        {shownMode === "reset" && !status.emailReset && !hasResetToken && (
          <p className="text-soft">Password reset by email is not switched on here yet. Your progress in this browser is unaffected, and learning needs no account.</p>
        )}
        <button type="submit" disabled={busy} className={button}>
          {busy ? "Working…" : shownMode === "signup" ? "Create optional account" : shownMode === "login" ? "Sign in" : hasResetToken ? "Set new password" : "Email me a reset link"}
        </button>
      </form>
      <p role="status" className={cn("mt-3 min-h-6", said?.bad && "text-bad")}>{said?.text}</p>
    </section>
  );
}

function AccountDanger({ refresh, setSaid }: { refresh: () => Promise<Status>; setSaid: (s: { text: string; bad?: boolean }) => void }) {
  const [password, setPassword] = useState("");
  const exportData = async () => {
    const { ok, data } = await call({ action: "export" });
    if (!ok) { setSaid({ text: "Export failed. Try again.", bad: true }); return; }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data.export, null, 1)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "nudge-account-export.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setSaid({ text: "Exported. It holds your account details and synced progress." });
  };
  return (
    <div className="mt-6 border-t pt-5">
      <h3 className="font-bold">Your data</h3>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <button type="button" className={quiet} onClick={() => void exportData()}>Export my account data</button>
        <label className="grid gap-1 font-semibold">Password to delete account
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={input} />
        </label>
        <button type="button" className="inline-flex min-h-11 items-center justify-center rounded-md border px-4 font-semibold text-bad hover:bg-wash"
          onClick={async () => {
            const { ok, data } = await call({ action: "delete", password });
            if (!ok) { setSaid({ text: String(data.error ?? "Deletion failed."), bad: true }); return; }
            await refresh();
            setSaid({ text: "Account deleted. Progress in this browser remains yours, and learning continues without an account." });
          }}>
          Delete account
        </button>
      </div>
      <p className="mt-2 text-sm text-soft">Deleting removes the account, its synced copy and its sessions. Aggregated analytics already counted hold nothing that names you.</p>
    </div>
  );
}
