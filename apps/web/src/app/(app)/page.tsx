"use client";

import Link from "next/link";
import { ArrowRight, Boxes, Copy, Bot, FlaskConical, Download, MonitorSmartphone, Activity } from "lucide-react";
import { PageHeader, ErrorNote } from "@/components/app-shell";
import { ClonePhoneButton } from "@/components/clone-phone-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import type { Summary } from "@/lib/types";
import { fmt, timeAgo } from "@/lib/utils";

const ROADMAP = [
  { phase: "Phase 1", title: "Blueprints, instances, runtime", icon: Copy, status: "live" },
  { phase: "First real device", title: "Clone your phone into a live twin", icon: MonitorSmartphone, status: "live" },
  { phase: "Phase 2", title: "AI Studio: customise with prompts", icon: Bot, status: "next" },
  { phase: "Phase 3", title: "Simulation lab and connectivity", icon: FlaskConical, status: "planned" },
  { phase: "Phase 4", title: "Agents (MCP), sharing and export", icon: Download, status: "planned" },
];

export default function HomePage() {
  const { me } = useAuth();
  const { data, error } = useApi<Summary>("/workspace/summary", 5000);

  return (
    <>
      <PageHeader
        title={`Welcome, ${me?.user.name ?? ""}`}
        description="Your digital devices are first-class, independently usable and programmable objects."
        actions={
          <>
            <ClonePhoneButton />
            <Button asChild>
              <Link href="/devices">Open my devices <ArrowRight /></Link>
            </Button>
          </>
        }
      />
      <ErrorNote message={error} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={<Boxes className="size-4" />} label="Blueprints" value={data?.blueprints} href="/blueprints" />
        <StatCard icon={<MonitorSmartphone className="size-4" />} label="Active instances" value={data?.active_instances} href="/devices" />
        <StatCard icon={<Activity className="size-4" />} label="Archived instances" value={data?.archived_instances} href="/devices?status=archived" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>Commands and runtime events across your workspace</CardDescription>
          </CardHeader>
          <CardContent>
            {data && data.recent_events.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No activity yet. Open a <Link className="text-primary hover:underline" href="/devices">device</Link> and send it a command.
              </p>
            )}
            <ul className="divide-y">
              {data?.recent_events.map((e, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div className="min-w-0">
                    <Link href={`/devices/${e.instance_id}`} className="font-medium hover:underline">{e.instance_name}</Link>
                    <span className="ml-2 font-mono text-xs text-muted-foreground">{e.type}</span>
                    <div className="truncate text-xs text-muted-foreground">{summarise(e.payload)}</div>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(e.created_at)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Roadmap</CardTitle>
            <CardDescription>Clone. Create. Connect. Customise. Deploy.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {ROADMAP.map(({ phase, title, icon: Icon, status }) => (
              <div key={phase} className="flex items-center gap-3">
                <div className="flex size-8 items-center justify-center rounded-md bg-muted"><Icon className="size-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-muted-foreground">{phase}</div>
                  <div className="truncate text-sm font-medium">{title}</div>
                </div>
                <Badge variant={status === "live" ? "success" : status === "next" ? "warning" : "secondary"}>{status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function summarise(p: Record<string, unknown>) {
  return Object.entries(p).map(([k, v]) => `${k}: ${fmt(v)}`).join(" · ");
}

function StatCard({ icon, label, value, href }: { icon: React.ReactNode; label: string; value?: number; href: string }) {
  return (
    <Link href={href}>
      <Card className="gap-2 transition-shadow hover:shadow-md">
        <CardHeader>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">{icon}{label}</div>
        </CardHeader>
        <CardContent className="text-3xl font-semibold tabular-nums">{value ?? "—"}</CardContent>
      </Card>
    </Link>
  );
}
