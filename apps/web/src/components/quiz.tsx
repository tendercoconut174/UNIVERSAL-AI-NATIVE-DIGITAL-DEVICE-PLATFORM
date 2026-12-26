"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { setCheck, setDone, setSeen, useDone } from "@/lib/progress";
import { cn } from "@/lib/utils";

/** Questions arrive with their text already typeset. */
export function Quiz({ slug, questions }: { slug: string; questions: { q: React.ReactNode; options: React.ReactNode[]; answer: number; why: React.ReactNode }[] }) {
  const [picked, setPicked] = useState<Record<number, number[]>>({});
  const done = useDone().has(slug);

  function choose(i: number, k: number) {
    const next = { ...picked, [i]: [...(picked[i] ?? []), k] };
    setPicked(next);
    setSeen(slug);
    if (questions.every((x, j) => next[j]?.includes(x.answer))) {
      setDone(slug, true);
      setCheck(slug, questions.filter((x, j) => next[j][0] === x.answer).length, questions.length);
    }
  }
  const all = questions.every((x, j) => picked[j]?.includes(x.answer));
  const first = questions.filter((x, j) => picked[j]?.[0] === x.answer).length;
  return (
    <div className="space-y-8">
      {questions.map((x, i) => {
        const tried = picked[i] ?? [];
        const solved = tried.includes(x.answer);
        return (
          <fieldset key={i}>
            <legend className="mb-3 text-lg font-semibold">{x.q}</legend>
            <div className="grid gap-2">
              {x.options.map((o, k) => {
                const right = solved && k === x.answer;
                const wrong = tried.includes(k) && k !== x.answer;
                return (
                  <button
                    key={k} type="button" disabled={solved || wrong} onClick={() => choose(i, k)}
                    className={cn("flex min-h-11 items-center gap-3 rounded-lg border bg-sheet px-4 py-2.5 text-left transition-colors", !solved && !wrong && "hover:border-ink", right && "border-good bg-good/10", wrong && "text-soft line-through decoration-bad")}
                  >
                    <span className="flex-1">{o}</span>
                    {right && <Check className="size-5 text-good" aria-label="Right" />}
                    {wrong && <X className="size-5 text-bad" aria-label="Not this one" />}
                  </button>
                );
              })}
            </div>
            <p aria-live="polite" className={cn("mt-3 text-[1.02rem]", !tried.length && "sr-only")}>
              {solved ? x.why : tried.length ? "Not that one. Try it on the bench, then pick again." : ""}
            </p>
          </fieldset>
        );
      })}
      {all && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <p className="font-semibold">{first === questions.length ? "All right at the first try." : `${first} of ${questions.length} right at the first try.`}</p>
          {first < questions.length && <button type="button" onClick={() => setPicked({})} className="inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold hover:bg-wash"><RotateCcw className="size-4" /> Ask me again</button>}
        </div>
      )}
      <button type="button" aria-pressed={done} onClick={() => setDone(slug, !done)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-md border px-4 font-semibold", done ? "border-good text-good" : "hover:bg-wash")}>
        {done && <Check className="size-4" />} {done ? "Lesson done" : "Mark this lesson as done"}
      </button>
    </div>
  );
}
