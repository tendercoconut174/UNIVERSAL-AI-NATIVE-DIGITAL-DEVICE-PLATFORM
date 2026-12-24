"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { ErrorNote, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { api } from "@/lib/api";
import { codeStore } from "@/lib/rehearsals";
import type { RehearsalWithCode } from "@/lib/types";

const EXAMPLES = [
  { label: "Update everything", title: "Update everything", change: "apt-get update\napt-get full-upgrade" },
  { label: "Remove unused packages", title: "Remove unused packages", change: "apt-get autoremove" },
  { label: "Install something", title: "Install Mosquitto", change: "apt-get update\napt-get install mosquitto" },
  { label: "Turn on SPI", title: "Turn on SPI", change: 'echo "dtparam=spi=on" >> /boot/firmware/config.txt' },
];

export default function NewRehearsalPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [change, setChange] = useState("");
  const [checks, setChecks] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<RehearsalWithCode>("/rehearsals", {
        method: "POST",
        json: { title, change, checks: checks.split("\n").map((c) => c.trim()).filter(Boolean) },
      });
      codeStore.set(r.id, r.code);
      router.push(`/rehearsals/${r.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title="New rehearsal" />
      <form onSubmit={submit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="change">What would you run on the device?</Label>
          <Textarea
            id="change" required maxLength={4000} value={change} onChange={(e) => setChange(e.target.value)}
            className="min-h-32 font-mono" placeholder="apt-get update" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          />
          <p className="text-sm text-muted-foreground">One command per line. It stops at the first one that fails, and “yes” is answered for apt.</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {EXAMPLES.map((x) => (
              <Button key={x.label} type="button" size="sm" variant="outline" onClick={() => { setChange(x.change); setTitle(x.title); }}>
                {x.label}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="checks">What has to keep working? (optional)</Label>
          <Textarea
            id="checks" value={checks} onChange={(e) => setChecks(e.target.value)} className="font-mono"
            placeholder={'python3 -c "import gpiozero"'} autoCapitalize="none" autoCorrect="off" spellCheck={false}
          />
          <p className="text-sm text-muted-foreground">
            One command per line, tried before and after. Services that start with the device, plus SSH, sudo, nginx and Apache settings, are looked at without asking.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="title">Name (optional)</Label>
          <Input id="title" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <ErrorNote message={error} />
        <Button type="submit" size="lg" disabled={busy || !change.trim()}>
          {busy && <Loader2 className="animate-spin" />} Get the command to run
        </Button>
      </form>
    </div>
  );
}
