"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, ExternalLink, Link2, Link2Off, RefreshCw, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { DeviceBinding, DeviceCommandRow, Pairing } from "@/lib/types";
import { cn, fmt, timeAgo } from "@/lib/utils";

const PAIR_KEY = (id: string) => `pair:${id}`;

/** Remember a fresh pairing token for this browser tab so the QR code can be shown after navigation. */
export function rememberPairing(instanceId: string, token: string) {
  try {
    window.sessionStorage.setItem(PAIR_KEY(instanceId), token);
  } catch {
    /* storage unavailable: the user can make a new link */
  }
}

const STATUS_VARIANT: Record<string, "success" | "secondary" | "warning" | "destructive" | "outline"> = {
  done: "success",
  delivered: "secondary",
  queued: "outline",
  failed: "destructive",
  unsupported: "warning",
  expired: "secondary",
};

export function PairingPanel({ instanceId, binding, onChange }: { instanceId: string; binding: DeviceBinding | null; onChange: () => Promise<unknown> }) {
  const [token, setToken] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const commands = useApi<DeviceCommandRow[]>(`/instances/${instanceId}/device-commands?limit=8`, 2000);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setToken(window.sessionStorage.getItem(PAIR_KEY(instanceId)));
      } catch {
        /* ignore */
      }
    }, 0);
    return () => clearTimeout(t);
  }, [instanceId]);

  const link = token && typeof window !== "undefined" ? `${window.location.origin}/connect/${token}` : null;

  useEffect(() => {
    let cancelled = false;
    if (!link) return;
    QRCode.toDataURL(link, { margin: 1, width: 220 }).then((d) => !cancelled && setQr(d)).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [link]);

  async function newLink() {
    setBusy(true);
    setError(null);
    try {
      const p = await api<Pairing>(`/instances/${instanceId}/pairing`, { method: "POST" });
      rememberPairing(instanceId, p.token);
      setToken(p.token);
      await onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function unlink() {
    setBusy(true);
    setError(null);
    try {
      await api(`/instances/${instanceId}/pairing`, { method: "DELETE" });
      window.sessionStorage.removeItem(PAIR_KEY(instanceId));
      setToken(null);
      setQr(null);
      await onChange();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const info = binding?.info ?? {};
  const infoRows = Object.entries(info).filter(([, v]) => v !== null && v !== "" && typeof v !== "object");
  const showQr = link && !binding?.online;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <Smartphone className="size-4" /> Physical phone
          {binding?.online ? <Badge variant="success">● live</Badge> : binding?.paired ? <Badge variant="secondary">offline</Badge> : binding ? <Badge variant="outline">waiting for phone</Badge> : <Badge variant="outline">not linked</Badge>}
        </CardTitle>
        <CardDescription>
          {binding?.online
            ? "Your phone is streaming its sensors into this twin, and commands you send here run on it."
            : "Open the link on your phone (or scan the QR code) and tap Start. Keep that page open while you use the twin."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <div className="text-sm text-destructive">{error}</div>}

        {showQr && (
          <div className="flex flex-col items-start gap-4 sm:flex-row">
            {qr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="QR code to connect your phone" className="size-44 rounded-lg border bg-white p-1" data-testid="pair-qr" />
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="break-all rounded-md bg-muted px-2 py-1.5 font-mono text-xs" data-testid="pair-link">{link}</div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={async () => { await navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                  {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
                </Button>
                <Button size="sm" asChild>
                  <a href={link} target="_blank" rel="noreferrer"><ExternalLink /> Open on this phone</a>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">On a laptop? Scan the code with your phone camera. Already on the phone? Tap &ldquo;Open on this phone&rdquo;.</p>
            </div>
          </div>
        )}

        {!link && !binding?.online && (
          <p className="text-sm text-muted-foreground">
            {binding ? "For security the link is only shown once, right after it's made. Make a new link to connect a phone." : "Make a link to connect a phone to this twin."}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={link ? "outline" : "default"} disabled={busy} onClick={newLink}>
            {binding ? <RefreshCw /> : <Link2 />} {binding ? "Make new link" : "Make link"}
          </Button>
          {binding && <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={unlink}><Link2Off /> Unlink phone</Button>}
        </div>
        {binding && <p className="text-xs text-muted-foreground">Making a new link disconnects any phone using the old one.</p>}

        {binding?.paired && (
          <dl className="grid grid-cols-2 gap-y-1 border-t pt-3 text-sm">
            <dt className="text-muted-foreground">Last seen</dt><dd>{binding.last_seen_at ? timeAgo(binding.last_seen_at) : "—"}</dd>
            {infoRows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted-foreground">{k.replace(/_/g, " ")}</dt>
                <dd className="truncate">{fmt(v)} <Badge variant="success" className="ml-1">Discovered</Badge></dd>
              </div>
            ))}
          </dl>
        )}

        {!!commands.data?.length && (
          <div className="border-t pt-3">
            <div className="mb-1 text-xs font-medium text-muted-foreground">Sent to the phone</div>
            <ul className="divide-y text-sm">
              {commands.data.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-1.5">
                  <span className="min-w-0 truncate font-mono text-xs">{c.command} {Object.keys(c.params).length ? JSON.stringify(c.params) : ""}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge variant={STATUS_VARIANT[c.status] ?? "outline"} className={cn(c.status === "unsupported" && "cursor-help")} title={c.result?.reason ? String(c.result.reason) : undefined}>{c.status}</Badge>
                    <span className="text-xs text-muted-foreground">{timeAgo(c.created_at)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
