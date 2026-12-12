"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Boxes, Copy, Loader2, PackagePlus, SquareCheck, Trash2, Upload } from "lucide-react";
import { PageHeader, ErrorNote } from "@/components/app-shell";
import { SelectionBar } from "@/components/selection-bar";
import { SelectableCard } from "@/components/selectable-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { Blueprint, BlueprintDetail, BulkResult, CatalogItem } from "@/lib/types";

/** Blueprints that describe the same device as an older one (same fingerprint), oldest kept. */
function findDuplicates(bps: Blueprint[]): Set<string> {
  const seen = new Set<string>();
  const dups = new Set<string>();
  for (const b of [...bps].sort((x, y) => x.created_at.localeCompare(y.created_at))) {
    if (!b.fingerprint) continue;
    if (seen.has(b.fingerprint)) dups.add(b.id);
    else seen.add(b.fingerprint);
  }
  return dups;
}

export default function BlueprintsPage() {
  const router = useRouter();
  const { data, error, reload } = useApi<Blueprint[]>("/blueprints");
  const catalog = useApi<CatalogItem[]>("/blueprints/catalog");
  const [showImport, setShowImport] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = useMemo(() => data ?? [], [data]);
  const dups = useMemo(() => findDuplicates(items), [items]);
  const selected = items.filter((b) => picked.has(b.id));
  const withDevices = selected.filter((b) => b.instance_count > 0);
  const deviceCount = withDevices.reduce((n, b) => n + b.instance_count, 0);

  const exitSelect = () => {
    setSelectMode(false);
    setPicked(new Set());
  };
  const selectOnly = (ids: Iterable<string>) => {
    setSelectMode(true);
    setPicked(new Set(ids));
  };
  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  async function remove(deleteInstances: boolean) {
    setBusy(true);
    setActionError(null);
    try {
      const r = await api<BulkResult>("/blueprints/bulk-delete", {
        method: "POST",
        json: { ids: selected.map((b) => b.id), delete_instances: deleteInstances },
      });
      const parts = [`Deleted ${r.deleted.length} blueprint(s)`];
      if (r.instances_deleted) parts.push(`${r.instances_deleted} device(s)`);
      if (r.skipped.length) parts.push(`kept ${r.skipped.length} that still have devices`);
      setMessage(parts.join(", "));
      setPicked(new Set());
      setSelectMode(false);
      await reload();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  async function addBuiltin(key: string) {
    try {
      const bp = await api<BlueprintDetail>(`/blueprints/catalog/${key}`, { method: "POST" });
      router.push(`/blueprints/${bp.id}`);
    } catch (e) {
      setActionError((e as Error).message);
    }
  }

  return (
    <>
      <PageHeader
        title="Blueprints"
        description="Reusable, versioned device types. Tap one to open it, or tap Select (or long-press) to pick several."
        actions={
          <>
            {dups.size > 0 && (
              <Button variant="outline" onClick={() => selectOnly(dups)}>
                <Copy /> Select duplicates ({dups.size})
              </Button>
            )}
            <Button variant={selectMode ? "secondary" : "outline"} onClick={() => (selectMode ? exitSelect() : setSelectMode(true))} disabled={!items.length}>
              <SquareCheck /> {selectMode ? "Done" : "Select"}
            </Button>
            <Button variant="outline" onClick={() => setShowImport((s) => !s)}><Upload /> Import</Button>
          </>
        }
      />

      <SelectionBar active={selectMode} count={selected.length} total={items.length} onSelectAll={() => setPicked(new Set(items.map((b) => b.id)))} onDone={exitSelect}>
        <Button variant="destructive" size="sm" onClick={() => setConfirm(true)}><Trash2 /> Delete {selected.length}</Button>
      </SelectionBar>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Delete ${selected.length} blueprint${selected.length === 1 ? "" : "s"}?`}
        footer={
          withDevices.length === 0 ? (
            <>
              <Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
              <Button variant="destructive" disabled={busy} onClick={() => remove(false)}>
                {busy ? <Loader2 className="animate-spin" /> : <Trash2 />} Delete permanently
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
              {withDevices.length < selected.length && (
                <Button variant="outline" disabled={busy} onClick={() => remove(false)}>Only those without devices</Button>
              )}
              <Button variant="destructive" disabled={busy} onClick={() => remove(true)}>
                {busy ? <Loader2 className="animate-spin" /> : <Trash2 />} Delete with {deviceCount} device{deviceCount === 1 ? "" : "s"}
              </Button>
            </>
          )
        }
      >
        <p>All versions of these blueprints are deleted. This cannot be undone.</p>
        {withDevices.length > 0 && (
          <p className="mt-2 font-medium text-destructive">
            {withDevices.length} of them still {withDevices.length === 1 ? "has" : "have"} {deviceCount} device{deviceCount === 1 ? "" : "s"}, which would be deleted too.
          </p>
        )}
        <ul className="mt-3 max-h-40 list-disc overflow-auto pl-5 text-foreground">
          {selected.map((b) => (
            <li key={b.id}>{b.name} <span className="text-muted-foreground">({b.instance_count} device{b.instance_count === 1 ? "" : "s"})</span></li>
          ))}
        </ul>
      </Dialog>

      {showImport && <ImportCard />}
      <div className="mb-3 space-y-2">
        <ErrorNote message={error ?? actionError} />
        {message && <div className="text-sm text-muted-foreground">✓ {message}</div>}
      </div>

      {data && items.length === 0 && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>No blueprints yet</CardTitle>
            <CardDescription>Add a built-in device type or import one.</CardDescription>
          </CardHeader>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((b) => (
          <SelectableCard
            key={b.id}
            href={`/blueprints/${b.id}`}
            label={b.name}
            selectMode={selectMode}
            selected={picked.has(b.id)}
            onToggle={() => toggle(b.id)}
            onStartSelect={() => selectOnly([b.id])}
          >
            <div className="flex flex-col gap-4 py-5">
              <CardHeader className="pr-12">
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Boxes className="size-5" /></div>
                  <div className="min-w-0">
                    <CardTitle className="truncate">{b.name}</CardTitle>
                    <CardDescription className="line-clamp-2">{b.description || "No description"}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Badge variant="outline">v{b.latest_version}</Badge>
                <Badge variant="secondary">{b.category.replace("_", " ")}</Badge>
                <Badge variant="secondary">{b.origin}</Badge>
                <Badge variant="outline">{b.instance_count} device{b.instance_count === 1 ? "" : "s"}</Badge>
                {dups.has(b.id) && <Badge variant="warning"><Copy /> duplicate</Badge>}
              </CardContent>
            </div>
          </SelectableCard>
        ))}
      </div>

      {catalog.data && catalog.data.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 text-lg font-semibold">Built-in device types</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {catalog.data.map((c) => (
              <Card key={c.key}>
                <CardHeader>
                  <CardTitle>{c.name}</CardTitle>
                  <CardDescription className="line-clamp-2">{c.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" size="sm" onClick={() => addBuiltin(c.key)}><PackagePlus /> Add to my blueprints</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function ImportCard() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function submit() {
    setError(null);
    let doc: unknown;
    try {
      doc = JSON.parse(text);
    } catch {
      setError("That is not valid JSON.");
      return;
    }
    try {
      const bp = await api<BlueprintDetail>("/blueprints/import", { method: "POST", json: doc });
      router.push(`/blueprints/${bp.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Import a blueprint</CardTitle>
        <CardDescription>
          Paste or upload an exported <code>.udp.json</code> blueprint or a bare Device Manifest. It is validated against the manifest schema (
          <a className="text-primary hover:underline" href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/schema/manifest`} target="_blank" rel="noreferrer">JSON Schema</a>).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea className="min-h-48 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder='{"device_id": "smart_lamp", "name": "Smart Lamp", ...}' />
        <ErrorNote message={error} />
        <div className="flex gap-2">
          <Button onClick={submit} disabled={!text.trim()}>Validate and import</Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>Choose file…</Button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setText(await f.text());
          }} />
        </div>
      </CardContent>
    </Card>
  );
}
