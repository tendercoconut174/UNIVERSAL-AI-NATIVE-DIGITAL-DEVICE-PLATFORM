"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Copy, Download, Pencil, Plus, Trash2 } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { PageHeader, ErrorNote } from "@/components/app-shell";
import { InstanceCard, ProvenanceBadge } from "@/components/device";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TwinPhone } from "@/components/twin-phone";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { api, downloadJson } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { BlueprintDetail, Instance, Manifest, Revision, SourcedValue } from "@/lib/types";
import { cn, fmt, timeAgo } from "@/lib/utils";

export default function BlueprintPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: bp, error, reload } = useApi<BlueprintDetail>(`/blueprints/${id}`);
  const instances = useApi<Instance[]>(`/instances?blueprint_id=${id}`, 5000);
  const [viewVersion, setViewVersion] = useState<number | null>(null);
  const revision = useApi<Revision>(viewVersion ? `/blueprints/${id}/revisions/${viewVersion}` : null);
  const [editing, setEditing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  if (error && !bp) return <ErrorNote message={error} />;
  if (!bp) return <div className="text-sm text-muted-foreground">Loading blueprint…</div>;

  const shown: Revision = viewVersion && revision.data ? revision.data : bp.latest;
  const m = shown.manifest;

  async function exportBp() {
    try {
      const doc = await api(`/blueprints/${id}/export?version=${shown.version}`);
      downloadJson(doc, `${bp!.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-v${shown.version}.udp.json`);
    } catch (e) {
      setActionError((e as Error).message);
    }
  }

  async function duplicate() {
    try {
      const d = await api<BlueprintDetail>(`/blueprints/${id}/duplicate`, { method: "POST", json: {} });
      router.push(`/blueprints/${d.id}`);
    } catch (e) {
      setActionError((e as Error).message);
    }
  }

  return (
    <>
      <Link href="/blueprints" className="text-xs text-muted-foreground hover:underline">Blueprints</Link>
      <PageHeader
        title={bp.name}
        description={bp.description}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditing((e) => !e)}><Pencil /> Edit metadata</Button>
            <Button variant="outline" onClick={duplicate}><Copy /> Duplicate</Button>
            <Button variant="outline" onClick={exportBp}><Download /> Export v{shown.version}</Button>
            <Button variant="ghost" className="text-destructive" onClick={() => setConfirmDel(true)}><Trash2 /> Delete</Button>
          </>
        }
      />
      <ErrorNote message={actionError} />
      <Dialog
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title={`Delete "${bp.name}"?`}
        footer={<>
          <Button variant="outline" onClick={() => setConfirmDel(false)}>Cancel</Button>
          <Button variant="destructive" onClick={async () => {
            try {
              await api(`/blueprints/${id}?delete_instances=true`, { method: "DELETE" });
              router.push("/blueprints");
            } catch (e) {
              setConfirmDel(false);
              setActionError((e as Error).message);
            }
          }}><Trash2 /> {bp.instance_count ? `Delete with ${bp.instance_count} device(s)` : "Delete permanently"}</Button>
        </>}
      >
        All {bp.latest_version} version(s) of this blueprint are deleted
        {bp.instance_count ? <>, <span className="font-medium text-destructive">together with its {bp.instance_count} device(s)</span></> : null}. This cannot be undone.
      </Dialog>
      {editing && <MetadataForm bp={bp} manifest={bp.latest.manifest} onDone={async () => { setEditing(false); setViewVersion(null); await reload(); }} />}

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          {m.appearance && (
            <Card>
              <CardHeader>
                <CardTitle>Look</CardTitle>
                <CardDescription>Every instance of this device starts with this look. Tap the screen to try it: apps show that they can&apos;t open in a twin.</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center"><TwinPhone look={m.appearance} width={240} /></CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Device manifest · v{shown.version}</CardTitle>
                <Badge variant="outline">schema {m.manifest_version}</Badge>
              </div>
              <CardDescription>
                Every hardware fact shows where it came from: discovered, manufacturer, user provided, AI inferred (with confidence) or unknown.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <PropTable title="Identity" rows={[["manufacturer", m.manufacturer], ["model", m.model]].filter(([, v]) => v) as [string, SourcedValue][]} />
              <PropTable title="Hardware" rows={Object.entries(m.hardware)} />
              <PropTable title="Firmware" rows={Object.entries(m.firmware)} />
              <Section title="Sensors & actuators">
                <ul className="space-y-1 text-sm">
                  {[...m.sensors.map((s) => ({ ...s, t: "sensor" })), ...m.actuators.map((a) => ({ ...a, t: "actuator" }))].map((x) => (
                    <li key={x.id} className="flex items-center justify-between gap-2">
                      <span>{x.name} <span className="text-xs text-muted-foreground">({x.t}, {x.kind}{x.state_key ? ` → ${x.state_key}` : ""})</span></span>
                      <ProvenanceBadge p={x.provenance} />
                    </li>
                  ))}
                </ul>
              </Section>
              <Section title="Capabilities & commands">
                <div className="space-y-2">
                  {m.capabilities.map((c) => (
                    <div key={c.id} className="rounded-md border p-2 text-sm">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.description}</div>
                      <div className="mt-1 flex flex-wrap gap-1">{c.commands.map((cmd) => <Badge key={cmd} variant="secondary" className="font-mono">{cmd}</Badge>)}</div>
                    </div>
                  ))}
                </div>
              </Section>
              <Section title="Interfaces">
                <div className="flex flex-wrap gap-2">
                  {m.interfaces.map((i, n) => <Badge key={n} variant="outline" title={i.provenance.note ?? undefined}>{i.type}{i.name ? ` · ${i.name}` : ""}</Badge>)}
                </div>
              </Section>
              <Section title="Runtime">
                <div className="text-sm">engine <code className="font-mono">{m.behaviour_model.engine}</code> · targets {m.deployment_profile.targets.join(", ")} · {m.deployment_profile.runtime}</div>
              </Section>
              <details>
                <summary className="cursor-pointer text-sm font-medium">Raw manifest JSON</summary>
                <pre className="mt-2 max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs">{JSON.stringify(m, null, 2)}</pre>
              </details>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <CreateInstances bp={bp} onCreated={() => { void instances.reload(); void reload(); }} />
          <Card>
            <CardHeader>
              <CardTitle>Revisions</CardTitle>
              <CardDescription>Immutable. Click one to view it.</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="space-y-1">
                {[...bp.revisions].reverse().map((r) => (
                  <li key={r.id}>
                    <button
                      onClick={() => setViewVersion(r.version === bp.latest_version ? null : r.version)}
                      className={cn("w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent", shown.version === r.version && "bg-accent")}
                    >
                      <span className="font-medium">v{r.version}</span>
                      {r.version === bp.latest_version && <Badge variant="success" className="ml-2">latest</Badge>}
                      <div className="truncate text-xs text-muted-foreground">{r.changelog} · {timeAgo(r.created_at)}</div>
                    </button>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>

      <h2 className="mt-8 mb-3 text-lg font-semibold">Instances of this blueprint</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {instances.data?.map((i) => <InstanceCard key={i.id} inst={i} />)}
      </div>
      {instances.data?.length === 0 && <p className="text-sm text-muted-foreground">No instances yet.</p>}
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</div>
      {children}
    </div>
  );
}

function PropTable({ title, rows }: { title: string; rows: [string, SourcedValue | null | undefined][] }) {
  if (!rows.length) return null;
  return (
    <Section title={title}>
      <dl className="divide-y text-sm">
        {rows.map(([k, v]) => v && (
          <div key={k} className="flex items-center justify-between gap-2 py-1.5">
            <dt className="font-mono text-xs text-muted-foreground">{k}</dt>
            <dd className="flex items-center gap-2">
              <span className="font-medium">{fmt(v.value)}{v.unit ? ` ${v.unit}` : ""}</span>
              <ProvenanceBadge p={v.provenance} />
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function MetadataForm({ bp, manifest, onDone }: { bp: BlueprintDetail; manifest: Manifest; onDone: () => Promise<void> }) {
  const [name, setName] = useState(bp.name);
  const [description, setDescription] = useState(bp.description);
  const [tags, setTags] = useState(manifest.tags.join(", "));
  const [changelog, setChangelog] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle>Edit metadata</CardTitle>
        <CardDescription>Saving creates v{bp.latest_version + 1}. Existing instances keep running v{bp.latest_version} or earlier.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            await api(`/blueprints/${bp.id}/metadata`, {
              method: "POST",
              json: { name, description, tags: tags.split(",").map((t) => t.trim()).filter(Boolean), changelog },
            });
            await onDone();
          } catch (err) {
            setError((err as Error).message);
          }
        }}>
          <div className="space-y-1"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="space-y-1"><Label>Tags (comma separated)</Label><Input value={tags} onChange={(e) => setTags(e.target.value)} /></div>
          <div className="space-y-1 sm:col-span-2"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="space-y-1 sm:col-span-2"><Label>Changelog</Label><Input value={changelog} onChange={(e) => setChangelog(e.target.value)} placeholder="What changed?" /></div>
          <div className="sm:col-span-2"><ErrorNote message={error} /></div>
          <div className="sm:col-span-2"><Button type="submit">Save new revision</Button></div>
        </form>
      </CardContent>
    </Card>
  );
}

function CreateInstances({ bp, onCreated }: { bp: BlueprintDetail; onCreated: () => void }) {
  const [count, setCount] = useState(1);
  const [name, setName] = useState("");
  const [version, setVersion] = useState(String(bp.latest_version));
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Create instances</CardTitle>
        <CardDescription>Each one is fully independent.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            const created = await api<Instance[]>(`/blueprints/${bp.id}/instances`, {
              method: "POST",
              json: { count, name: name.trim() || null, revision: Number(version) },
            });
            setDone(`Created ${created.map((c) => c.name).join(", ")}`);
            onCreated();
          } catch (err) {
            setError((err as Error).message);
          }
        }}>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1"><Label>How many</Label><Input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} /></div>
            <div className="space-y-1">
              <Label>Revision</Label>
              <Select value={version} onChange={(e) => setVersion(e.target.value)}>
                {[...bp.revisions].reverse().map((r) => <option key={r.version} value={r.version}>v{r.version}</option>)}
              </Select>
            </div>
          </div>
          <div className="space-y-1"><Label>Name (optional)</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={bp.name} /></div>
          <ErrorNote message={error} />
          {done && <div className="text-xs text-muted-foreground">✓ {done}</div>}
          <Button type="submit" className="w-full"><Plus /> Create</Button>
        </form>
      </CardContent>
    </Card>
  );
}
