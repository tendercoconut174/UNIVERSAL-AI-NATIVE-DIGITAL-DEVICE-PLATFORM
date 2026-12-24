"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { ErrorNote, PageHeader } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/hooks";
import { deviceLine, STATUS } from "@/lib/rehearsals";
import type { RehearsalSummary } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

export default function RehearsalsPage() {
  const { data, error } = useApi<RehearsalSummary[]>("/rehearsals", 5000);
  return (
    <>
      <PageHeader
        title="Rehearsals"
        actions={data && data.length > 0 && <Button asChild><Link href="/rehearsals/new"><Plus /> New rehearsal</Link></Button>}
      />
      <ErrorNote message={error} />
      {!data && !error && <p className="text-sm text-muted-foreground">Loading…</p>}
      {data?.length === 0 && (
        <div className="rounded-xl border bg-card p-6 sm:p-10">
          <h2 className="text-lg font-semibold">What are you about to change?</h2>
          <p className="mt-2 max-w-lg text-muted-foreground">
            Try it on a throwaway copy of your device first. You will need a terminal on a Raspberry Pi or another Debian or Ubuntu machine.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild><Link href="/rehearsals/new"><Plus /> New rehearsal</Link></Button>
            <Button asChild variant="outline"><Link href="/sample">See a real report</Link></Button>
          </div>
        </div>
      )}
      {data && data.length > 0 && (
        <ul className="divide-y rounded-xl border bg-card">
          {data.map((r) => (
            <li key={r.id}>
              <Link href={`/rehearsals/${r.id}`} className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-accent/50">
                <div className="min-w-0">
                  <div className="truncate font-medium">{r.title}</div>
                  <div className="truncate text-sm text-muted-foreground">
                    {[deviceLine(r.device), timeAgo(r.finished_at ?? r.created_at)].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <Badge variant={STATUS[r.status].badge}>{STATUS[r.status].label}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
