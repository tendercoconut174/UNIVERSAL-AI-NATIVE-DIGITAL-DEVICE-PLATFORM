"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { parse, write } from "@/lib/backup";
import { restore, snapshot } from "@/lib/progress";
import { cn } from "@/lib/utils";

/** Saves the progress of all domains to a file and loads it again. */
export function ProgressFile() {
  const file = useRef<HTMLInputElement>(null);
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  const save = () => {
    const day = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(new Blob([write(snapshot(), day)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `nudge-progress-${day}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setSaid({ text: "Saved. Open the file here on another device to go on there." });
  };
  const load = async (f?: File) => {
    if (!f) return;
    try { restore(parse(await f.text())); setSaid({ text: "Loaded, and added to what was already here." }); } catch (e) { setSaid({ text: (e as Error).message, bad: true }); }
    if (file.current) file.current.value = "";
  };
  return (
    <section>
      <h2 className="mb-3 text-2xl font-bold tracking-tight">Take it with you</h2>
      <p className="max-w-2xl">Your progress in all subjects is stored in this browser; an optional account can sync it, but a file works too and needs no account. Save it to a file to keep it or to move it to another device.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={save} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85"><Download className="size-4" /> Save to a file</button>
        <button type="button" onClick={() => file.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-md border px-5 font-semibold hover:bg-wash"><Upload className="size-4" /> Load a file</button>
        <input ref={file} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label="Progress file" onChange={(e) => load(e.target.files?.[0])} />
      </div>
      <p role="status" className={cn("mt-3 min-h-6", said?.bad && "text-bad")}>{said?.text}</p>
    </section>
  );
}
