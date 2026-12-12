"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader, ErrorNote } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/lib/hooks";
import type { Compare, DiffRow } from "@/lib/types";
import { cn, fmt } from "@/lib/utils";

export default function ComparePage() {
  return (
    <Suspense>
      <CompareView />
    </Suspense>
  );
}

function CompareView() {
  const p = useSearchParams();
  const a = p.get("a");
  const b = p.get("b");
  const { data, error } = useApi<Compare>(a && b ? `/instances/compare?a=${a}&b=${b}` : null, 3000);

  return (
    <>
      <PageHeader
        title="Compare instances"
        description={data ? (data.same_blueprint_revision ? "Both run the same blueprint revision." : "These instances run different blueprint revisions.") : undefined}
        actions={<Button variant="outline" asChild><Link href="/devices"><ArrowLeft /> My Devices</Link></Button>}
      />
      <ErrorNote message={!a || !b ? "Pick two instances to compare from My Devices." : error} />
      {data && (
        <div className="space-y-4">
          <DiffTable title="State" rows={data.state} a={data.a.name} b={data.b.name} />
          <DiffTable title="Configuration" rows={data.config} a={data.a.name} b={data.b.name} />
          <Card>
            <CardContent className="grid grid-cols-2 gap-4 text-sm">
              {[data.a, data.b].map((i) => (
                <div key={i.id}>
                  <Link href={`/devices/${i.id}`} className="font-medium hover:underline">{i.name}</Link>
                  <div className="text-xs text-muted-foreground">
                    {i.blueprint_name} v{i.blueprint_version} · instance v{i.version} · {i.status}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}

function DiffTable({ title, rows, a, b }: { title: string; rows: DiffRow[]; a: string; b: string }) {
  const diffs = rows.filter((r) => !r.equal).length;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{title}</CardTitle>
          <Badge variant={diffs ? "warning" : "success"}>{diffs ? `${diffs} different` : "identical"}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Both use the blueprint defaults.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Key</th>
                  <th className="py-2 pr-3 font-medium">{a}</th>
                  <th className="py-2 font-medium">{b}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className={cn("border-b last:border-0", !r.equal && "bg-warning/10")}>
                    <td className="py-2 pr-3 font-mono text-xs">{r.key}</td>
                    <td className="py-2 pr-3 tabular-nums">{fmt(r.a)}</td>
                    <td className="py-2 tabular-nums">{fmt(r.b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
