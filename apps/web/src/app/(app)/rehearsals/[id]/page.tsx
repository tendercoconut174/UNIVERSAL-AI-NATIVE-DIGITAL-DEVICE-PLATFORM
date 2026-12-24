"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { ErrorNote, PageHeader } from "@/components/app-shell";
import { CopyCommand } from "@/components/copy-command";
import { ReportDetails, Verdict } from "@/components/rehearsal-report";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { codeStore, deviceLine, runCommand } from "@/lib/rehearsals";
import type { Rehearsal, RehearsalWithCode } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

export default function RehearsalPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [done, setDone] = useState(false);
  const { data: r, setData, error, reload } = useApi<Rehearsal>(`/rehearsals/${id}`, done ? undefined : 3000);
  const [newCode, setNewCode] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  if (r?.report && !done) setDone(true);
  if (!r) return error ? <ErrorNote message={error} /> : <p className="text-sm text-muted-foreground">Loading…</p>;

  const code = newCode ?? codeStore.get(id);
  const attempt = (work: () => Promise<void>) => () => {
    setProblem(null);
    work().catch((e: Error) => setProblem(e.message));
  };
  const freshCode = attempt(async () => {
    const next = await api<RehearsalWithCode>(`/rehearsals/${id}/code`, { method: "POST" });
    codeStore.set(id, next.code);
    setNewCode(next.code);
    await reload();
  });
  const again = attempt(async () => {
    const next = await api<RehearsalWithCode>("/rehearsals", { method: "POST", json: { title: r.title, change: r.change, checks: r.checks } });
    codeStore.set(next.id, next.code);
    router.push(`/rehearsals/${next.id}`);
  });
  const remove = attempt(async () => {
    await api(`/rehearsals/${id}`, { method: "DELETE" });
    setData(null);
    router.push("/rehearsals");
  });

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={<span className="[overflow-wrap:anywhere]">{r.title}</span>}
        description={[deviceLine(r.device), r.finished_at && timeAgo(r.finished_at)].filter(Boolean).join(" · ") || undefined}
        actions={
          <>
            {r.report && <Button variant="outline" onClick={again}><RotateCcw /> Run again</Button>}
            <Button variant="ghost" size="icon" aria-label="Delete rehearsal" onClick={() => setConfirming(true)}><Trash2 /></Button>
          </>
        }
      />
      <ErrorNote message={problem ?? error} />

      {r.report ? (
        <div className="space-y-8">
          <Verdict report={r.report} />
          <Recipe r={r} />
          <ReportDetails report={r.report} />
          {r.report.result !== "failed" && (
            <section>
              <h3 className="mb-1 font-semibold">Do it for real</h3>
              <p className="mb-3 text-sm text-muted-foreground">
                Run the same change on the device in a root shell (type sudo -i first). Do it soon: the report describes the system and the package versions as they were {timeAgo(r.finished_at!)}.
              </p>
              <CopyCommand text={r.change} label="Copy the change" />
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {r.status === "running" && (
            <div className="flex items-start gap-3 rounded-xl border bg-card p-5" role="status">
              <Loader2 className="mt-0.5 size-5 shrink-0 animate-spin text-primary" />
              <div>
                <h2 className="font-semibold">Running on {r.device.name || "the device"}</h2>
                <p className="mt-1 text-sm text-muted-foreground">Started {timeAgo(r.started_at!)}. The report appears here when it is done. A full upgrade can take a while.</p>
              </div>
            </div>
          )}
          {r.status === "stopped" && (
            <div className="rounded-xl border border-warning/50 bg-warning/10 p-5">
              <h2 className="font-semibold">The rehearsal could not finish</h2>
              <p className="mt-1 text-sm [overflow-wrap:anywhere]">{r.message}</p>
              <p className="mt-2 text-sm text-muted-foreground">This says nothing about the change, and the device was not changed. You can run the command again.</p>
            </div>
          )}
          {r.status !== "running" && (
            <section>
              <h2 className="mb-1 font-semibold">Run this on the device</h2>
              <p className="mb-3 text-sm text-muted-foreground">
                Open a terminal there, or connect with SSH, and paste it. It shows you the change and asks before it starts.
              </p>
              {code ? (
                <CopyCommand text={runCommand(code)} label="Copy command" />
              ) : (
                <p className="mb-3 text-sm">The command was only shown in the tab where you made this rehearsal.</p>
              )}
              <Button variant="link" className="mt-2 px-0" onClick={freshCode}>Get a new command</Button>
              <p className="text-sm text-muted-foreground">Each command works for one rehearsal and stops working after a day.</p>
            </section>
          )}
          {r.status === "running" && <Button variant="link" className="px-0" onClick={freshCode}>It is stuck. Get a new command</Button>}
          <Recipe r={r} />
        </div>
      )}

      <Dialog
        open={confirming} onClose={() => setConfirming(false)} title="Delete this rehearsal?"
        footer={<><Button variant="outline" onClick={() => setConfirming(false)}>Keep it</Button><Button variant="destructive" onClick={remove}>Delete</Button></>}
      >
        The report is deleted too. Nothing changes on the device.
      </Dialog>
    </div>
  );
}

function Recipe({ r }: { r: Rehearsal }) {
  return (
    <section>
      <h3 className="mb-3 font-semibold">The change</h3>
      <pre className="overflow-auto rounded-lg border bg-muted/60 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{r.change}</pre>
      {!r.report && r.checks.length > 0 && (
        <p className="mt-2 text-sm text-muted-foreground">Then checks: {r.checks.map((c, i) => <code key={i} className="mr-2 font-mono text-xs">{c}</code>)}</p>
      )}
    </section>
  );
}
