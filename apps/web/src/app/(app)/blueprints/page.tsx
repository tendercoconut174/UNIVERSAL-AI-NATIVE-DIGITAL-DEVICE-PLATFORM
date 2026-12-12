"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Boxes, Upload } from "lucide-react";
import { PageHeader, ErrorNote } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { Blueprint, BlueprintDetail } from "@/lib/types";

export default function BlueprintsPage() {
  const { data, error } = useApi<Blueprint[]>("/blueprints");
  const [showImport, setShowImport] = useState(false);

  return (
    <>
      <PageHeader
        title="Blueprints"
        description="Reusable, versioned device types. Revisions are immutable: editing creates a new version, and instances stay pinned to theirs."
        actions={<Button variant="outline" onClick={() => setShowImport((s) => !s)}><Upload /> Import</Button>}
      />
      {showImport && <ImportCard />}
      <ErrorNote message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        {data?.map((b) => (
          <Link key={b.id} href={`/blueprints/${b.id}`}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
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
                <Badge variant="outline">{b.instance_count} instance{b.instance_count === 1 ? "" : "s"}</Badge>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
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
