"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Smartphone } from "lucide-react";
import { rememberPairing } from "@/components/pairing-panel";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { ClonePhone } from "@/lib/types";

/** One tap: create a phone twin plus a pairing link, then open the twin to show the QR code. */
export function ClonePhoneButton({ variant = "outline" }: { variant?: "outline" | "default" | "secondary" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col">
      <Button
        variant={variant}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const r = await api<ClonePhone>("/clone/phone", { method: "POST", json: {} });
            rememberPairing(r.instance_id, r.token);
            router.push(`/devices/${r.instance_id}`);
          } catch (e) {
            setError((e as Error).message);
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2 className="animate-spin" /> : <Smartphone />} Clone my phone
      </Button>
      {error && <span className="mt-1 text-xs text-destructive">{error}</span>}
    </span>
  );
}
