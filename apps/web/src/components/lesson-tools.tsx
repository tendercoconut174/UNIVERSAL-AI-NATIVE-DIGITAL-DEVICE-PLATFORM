"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Thin reading-progress bar under the header; aria-hidden, purely visual. */
export function ReadingProgress() {
  const [share, setShare] = useState(0);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setShare(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  return <div aria-hidden className="fixed inset-x-0 top-16 z-30 h-1 bg-transparent"><div className="h-full bg-primary transition-[width] duration-150" style={{ width: `${share * 100}%` }} /></div>;
}

/** Copy button for a code block; reports success in place. */
export function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-live="polite" onClick={async () => { try { await navigator.clipboard.writeText(code); setDone(true); setTimeout(() => setDone(false), 2000); } catch { setDone(false); } }}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-bench-line px-3 text-sm font-semibold text-bench-ink hover:bg-bench-raise">
      {done ? <Check className="size-4" /> : <Copy className="size-4" />} {done ? "Copied" : "Copy"}
    </button>
  );
}
