"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "./ui/button";

export function CopyCommand({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2500);
  }
  return (
    <div className="rounded-lg border bg-muted/60">
      <pre className="max-h-64 overflow-auto p-3 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap select-all">{text}</pre>
      <div className="flex items-center justify-end gap-2 border-t p-2">
        {state === "failed" && <span className="text-xs text-muted-foreground">Select the text above to copy it.</span>}
        <Button size="sm" variant="outline" onClick={copy}>
          {state === "copied" ? <Check /> : <Copy />}
          {state === "copied" ? "Copied" : label}
        </Button>
      </div>
    </div>
  );
}
