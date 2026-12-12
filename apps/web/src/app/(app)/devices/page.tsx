"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { GitCompare, Plus } from "lucide-react";
import { PageHeader, ErrorNote } from "@/components/app-shell";
import { InstanceCard } from "@/components/device";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/hooks";
import type { Instance } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function DevicesPage() {
  return (
    <Suspense>
      <Devices />
    </Suspense>
  );
}

function Devices() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") === "archived" ? "archived" : "active";
  const { data, error, loading } = useApi<Instance[]>(`/instances?status=${status}`, 3000);
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s.slice(-1), id]));

  return (
    <>
      <PageHeader
        title="My Devices"
        description="Each instance has its own state, configuration, history and simulation. Temperatures update live."
        actions={
          <>
            <Button variant="outline" disabled={selected.length !== 2} onClick={() => router.push(`/devices/compare?a=${selected[0]}&b=${selected[1]}`)}>
              <GitCompare /> Compare {selected.length}/2
            </Button>
            <Button asChild>
              <Link href="/blueprints"><Plus /> New instance</Link>
            </Button>
          </>
        }
      />
      <div className="mb-4 inline-flex rounded-lg bg-muted p-1 text-sm">
        {(["active", "archived"] as const).map((s) => (
          <Link
            key={s}
            href={s === "active" ? "/devices" : "/devices?status=archived"}
            className={cn("rounded-md px-3 py-1 font-medium capitalize text-muted-foreground", status === s && "bg-card text-foreground shadow-xs")}
          >
            {s}
          </Link>
        ))}
      </div>
      <ErrorNote message={error} />
      {!loading && data?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No {status} instances. {status === "active" && <>Create one from a <Link className="text-primary hover:underline" href="/blueprints">blueprint</Link>.</>}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data?.map((i) => (
          <InstanceCard key={i.id} inst={i} selected={selected.includes(i.id)} onSelect={() => toggle(i.id)} />
        ))}
      </div>
    </>
  );
}
