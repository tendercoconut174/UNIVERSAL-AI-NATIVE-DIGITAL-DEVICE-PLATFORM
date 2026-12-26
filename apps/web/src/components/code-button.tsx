"use client";

import { Code } from "lucide-react";
import { useLab } from "@/labs/kit/params";

/** Opens the program on the bench, from the text that explains it. */
export function CodeButton() {
  const { showCode } = useLab();
  return (
    <button
      type="button" className="inline-flex min-h-10 items-center gap-2 rounded-md bg-ink font-sans px-3.5 text-sm font-semibold text-page hover:bg-ink/85"
      onClick={() => { showCode(true); setTimeout(() => document.getElementById("code")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 350); }}
    >
      <Code className="size-4" /> Open the code on the bench
    </button>
  );
}
