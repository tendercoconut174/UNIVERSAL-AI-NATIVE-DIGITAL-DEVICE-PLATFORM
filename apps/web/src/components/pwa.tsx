"use client";

import { useEffect, useState } from "react";

/** Registers the offline worker; offers install only when the browser does. */
export function Pwa() {
  const [install, setInstall] = useState<Event & { prompt?: () => void } | null>(null);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => { /* offline is a bonus, never a blocker */ });
    const onPrompt = (e: Event) => { e.preventDefault(); setInstall(e as Event & { prompt?: () => void }); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);
  if (!install || dismissed) return null;
  return (
    <div className="fixed bottom-4 left-4 z-40 flex items-center gap-3 rounded-xl border bg-sheet px-4 py-3 shadow-lg">
      <span className="text-sm font-semibold">Install Nudge</span>
      <button type="button" onClick={() => { install.prompt?.(); setDismissed(true); }} className="inline-flex min-h-11 items-center rounded-md bg-ink px-4 font-semibold text-page">Install</button>
      <button type="button" aria-label="Dismiss install prompt" onClick={() => setDismissed(true)} className="inline-flex min-h-11 items-center px-2 text-soft">✕</button>
    </div>
  );
}
