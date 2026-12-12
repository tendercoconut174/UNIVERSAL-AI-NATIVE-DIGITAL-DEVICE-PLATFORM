"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Archive, ArchiveRestore, Copy, GitCompare, Loader2, Plus, SquareCheck, Trash2 } from "lucide-react";
import { PageHeader, ErrorNote } from "@/components/app-shell";
import { ClonePhoneButton } from "@/components/clone-phone-button";
import { InstanceCard } from "@/components/device";
import { SelectionBar } from "@/components/selection-bar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { BulkResult, Instance } from "@/lib/types";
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
  const { data, error, loading, reload } = useApi<Instance[]>(`/instances?status=${status}`, 3000);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = useMemo(() => data ?? [], [data]);
  // Only count selections that are still on screen (items may vanish after a refresh).
  const selected = useMemo(() => items.filter((i) => picked.has(i.id)), [items, picked]);
  const copies = useMemo(() => items.filter((i) => i.copied_from_id || i.forked_from_id), [items]);

  const exitSelect = () => {
    setSelectMode(false);
    setPicked(new Set());
  };
  const selectOnly = (ids: string[]) => {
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

  async function bulk(path: string, body: Record<string, unknown>, done: (r: BulkResult) => string) {
    setBusy(true);
    setActionError(null);
    try {
      const r = await api<BulkResult>(path, { method: "POST", json: { ids: selected.map((i) => i.id), ...body } });
      setMessage(done(r));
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

  return (
    <>
      <PageHeader
        title="My Devices"
        description="Tap a device to open it. To delete, archive or compare several, tap Select (or long-press a card)."
        actions={
          <>
            {copies.length > 0 && (
              <Button variant="outline" onClick={() => selectOnly(copies.map((c) => c.id))}>
                <Copy /> Select copies ({copies.length})
              </Button>
            )}
            <Button variant={selectMode ? "secondary" : "outline"} onClick={() => (selectMode ? exitSelect() : setSelectMode(true))} disabled={!items.length}>
              <SquareCheck /> {selectMode ? "Done" : "Select"}
            </Button>
            <ClonePhoneButton />
            <Button asChild>
              <Link href="/blueprints"><Plus /> New device</Link>
            </Button>
          </>
        }
      />
      <div className="mb-4 inline-flex rounded-lg bg-muted p-1 text-sm">
        {(["active", "archived"] as const).map((s) => (
          <Link
            key={s}
            href={s === "active" ? "/devices" : "/devices?status=archived"}
            onClick={exitSelect}
            className={cn("rounded-md px-3 py-1 font-medium capitalize text-muted-foreground", status === s && "bg-card text-foreground shadow-xs")}
          >
            {s}
          </Link>
        ))}
      </div>

      <SelectionBar active={selectMode} count={selected.length} total={items.length} onSelectAll={() => setPicked(new Set(items.map((i) => i.id)))} onDone={exitSelect}>
        <Button variant="outline" size="sm" disabled={selected.length !== 2} title="Pick exactly two" onClick={() => router.push(`/devices/compare?a=${selected[0].id}&b=${selected[1].id}`)}>
          <GitCompare /> Compare
        </Button>
        {status === "active" ? (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => bulk("/instances/bulk-archive", { archived: true }, (r) => `Archived ${r.updated.length} device(s)`)}>
            <Archive /> Archive
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => bulk("/instances/bulk-archive", { archived: false }, (r) => `Restored ${r.updated.length} device(s)`)}>
            <ArchiveRestore /> Unarchive
          </Button>
        )}
        <Button variant="destructive" size="sm" disabled={busy} onClick={() => setConfirm(true)}>
          <Trash2 /> Delete {selected.length}
        </Button>
      </SelectionBar>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Delete ${selected.length} device${selected.length === 1 ? "" : "s"}?`}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={() => bulk("/instances/bulk-delete", {}, (r) => `Deleted ${r.deleted.length} device(s)`)}>
              {busy ? <Loader2 className="animate-spin" /> : <Trash2 />} Delete permanently
            </Button>
          </>
        }
      >
        <p>Their state, version history and event logs are deleted too. Blueprints and other devices are not affected. This cannot be undone.</p>
        <ul className="mt-3 max-h-40 list-disc overflow-auto pl-5 text-foreground">
          {selected.map((i) => <li key={i.id}>{i.name}</li>)}
        </ul>
      </Dialog>

      <div className="mb-3 space-y-2">
        <ErrorNote message={error ?? actionError} />
        {message && <div className="text-sm text-muted-foreground">✓ {message}</div>}
      </div>
      {!loading && items.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No {status} devices. {status === "active" && <>Create one from a <Link className="text-primary hover:underline" href="/blueprints">blueprint</Link>.</>}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <InstanceCard
            key={i.id}
            inst={i}
            selectMode={selectMode}
            selected={picked.has(i.id)}
            onToggle={() => toggle(i.id)}
            onStartSelect={() => selectOnly([i.id])}
          />
        ))}
      </div>
    </>
  );
}
