"use client";

import { useActionState } from "react";
import type { Answer } from "@/app/admin/actions";

export interface Field { name: string; label: string; hint?: string; auto: "current-password" | "new-password" | "off" }

/** All forms that ask for a password. The server decides, this only shows its answer. */
export function PasswordForm({ action, fields, button }: { action: (a: Answer, f: FormData) => Promise<Answer>; fields: Field[]; button: string }) {
  const [answer, send, busy] = useActionState(action, {});
  return (
    <form action={send} className="space-y-5">
      {fields.map((f, i) => (
        <div key={f.name}>
          <label htmlFor={f.name} className="font-semibold">{f.label}</label>
          {f.hint && <p id={`${f.name}-hint`} className="text-sm text-soft">{f.hint}</p>}
          <input id={f.name} name={f.name} type="password" required autoFocus={i === 0} autoComplete={f.auto} aria-describedby={f.hint && `${f.name}-hint`} className="mt-1.5 h-12 w-full rounded-lg border bg-sheet px-3 text-lg" />
        </div>
      ))}
      <button disabled={busy} className="h-12 w-full rounded-lg bg-ink px-5 font-semibold text-page hover:opacity-90 disabled:opacity-60">{busy ? "One moment" : button}</button>
      <p role="alert" className="min-h-6 font-semibold text-bad">{!busy && answer.error}</p>
      {answer.done && !busy && <p role="status" className="font-semibold text-good">{answer.done}</p>}
    </form>
  );
}
