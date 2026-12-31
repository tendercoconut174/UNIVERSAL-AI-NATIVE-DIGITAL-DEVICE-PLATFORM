"use client";

import { useState } from "react";
import { useStorageBroken } from "@/lib/store";

/**
 * Shown when this browser will not keep progress: private browsing, blocked
 * storage, or a full disk. The progress is still in memory for this visit,
 * so the learner is told to save it to a file before it is lost. Dismissing
 * hides it for this visit; if storage recovers and fails again, it returns.
 */
export function StorageNotice() {
  const broken = useStorageBroken();
  // A fresh notice each time storage breaks: dismissing hides this one only.
  return broken ? <Notice /> : null;
}

function Notice() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  const save = async () => {
    const [{ snapshot }, { write }] = await Promise.all([import("@/lib/progress"), import("@/lib/backup")]);
    const day = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(new Blob([write(snapshot(), day)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `nudge-progress-${day}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  return (
    <div role="alert" className="border-b bg-wash">
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
        <p className="min-w-64 flex-1"><strong className="font-semibold">Your progress cannot be saved in this browser.</strong> It is kept for this visit only and will be gone when you leave. This happens in private browsing or when storage is blocked or full.</p>
        <button type="button" onClick={save} className="min-h-11 rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">Save progress to a file</button>
        <button type="button" onClick={() => setDismissed(true)} className="min-h-11 rounded-md border px-5 font-semibold hover:bg-sheet">Dismiss</button>
      </div>
    </div>
  );
}
