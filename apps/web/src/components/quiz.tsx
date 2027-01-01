"use client";

import { useRef, useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { recordAttempt, setMark } from "@/lib/marks";
import { setSeen } from "@/lib/progress";
import { scoreAfter } from "@/lib/guide";
import { orderOf } from "@/lib/num";
import { useLab } from "@/labs/kit/params";
import { cn } from "@/lib/utils";
import { assistedScore, type HintLadder } from "@/lib/tutor";
import { Hints } from "./tutor";

/** Questions arrive with their text already typeset. `tags` names each wrong option, `replies` is what the tutor says when it is picked, and `hints` is its ladder — all derived from the content where it was authored. */
export function Quiz({ slug, questions }: { slug: string; questions: { q: React.ReactNode; options: React.ReactNode[]; answer: number; why: React.ReactNode; tags?: (string | undefined)[]; replies?: (string | undefined)[]; hints?: HintLadder }[] }) {
  const { spot } = useLab();
  const [picked, setPicked] = useState<Record<number, number[]>>({});
  const [hinted, setHinted] = useState<Record<number, number>>({});
  const [round, setRound] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  function choose(i: number, k: number) {
    // Answered options stay focusable (aria-disabled below), so they must refuse further picks here.
    if (picked[i]?.includes(questions[i].answer) || picked[i]?.includes(k)) return;
    const next = { ...picked, [i]: [...(picked[i] ?? []), k] };
    setPicked(next);
    setSeen(spot.trail);
    // Every pick joins the attempt log; a wrong one carries its tag. The
    // mark itself still comes only when the whole quiz is answered.
    const right = k === questions[i].answer;
    recordAttempt(slug, "questions", {
      outcome: right ? 1 : 0, misses: right ? 0 : 1, firstTry: !(picked[i]?.length),
      item: i, choice: k, ...(right ? {} : { tag: questions[i].tags?.[k] ?? `item:${slug}:q${i}:c${k}` }),
      ...(hinted[i] ? { assisted: true, hint: hinted[i] } : {}),
    });
    if (questions.every((x, j) => next[j]?.includes(x.answer))) {
      const wrong = questions.map((_, j) => next[j].length - 1);
      const deepest = Math.max(0, ...questions.map((_, j) => hinted[j] ?? 0));
      setMark(slug, "questions",
        wrong.reduce((s, w, j) => s + assistedScore(scoreAfter(w), hinted[j] ?? 0), 0) / questions.length,
        wrong.reduce((a, b) => a + b, 0),
        deepest ? { assisted: true, hint: deepest } : {});
    }
  }
  const all = questions.every((x, j) => picked[j]?.includes(x.answer));
  const first = questions.filter((x, j) => picked[j]?.[0] === x.answer).length;
  return (
    <div ref={box} className="space-y-8">
      {questions.map((x, i) => {
        const tried = picked[i] ?? [];
        const solved = tried.includes(x.answer);
        return (
          <fieldset key={i}>
            <legend className="mb-3 text-lg font-semibold">{x.q}</legend>
            <div className="grid gap-2">
              {/* Shown shuffled, so position gives nothing away; `k` is still the authored index, so picks, scoring and the explanation are unchanged. The order is seeded by lesson, question and round, so it is the same on the server and in the browser and never moves mid-attempt. */}
              {orderOf(x.options.length, `${slug}:${i}:${round}`).map((k) => {
                const right = solved && k === x.answer;
                const wrong = tried.includes(k) && k !== x.answer;
                return (
                  <button
                    key={k} type="button" aria-disabled={solved || wrong || undefined} onClick={() => choose(i, k)}
                    className={cn("flex min-h-11 items-center gap-3 rounded-lg border bg-sheet px-4 py-2.5 text-left transition-colors", !solved && !wrong && "hover:border-ink", (solved || wrong) && "cursor-default", right && "border-good bg-good/10", wrong && "text-soft line-through decoration-bad")}
                  >
                    <span className="flex-1">{x.options[k]}</span>
                    {right && <Check className="size-5 text-good" aria-label="Right" />}
                    {wrong && <X className="size-5 text-bad" aria-label="Not this one" />}
                  </button>
                );
              })}
            </div>
            <p aria-live="polite" className={cn("mt-3 text-[1.02rem]", !tried.length && "sr-only")}>
              {solved ? x.why : tried.length ? (x.replies?.[tried.at(-1)!] ?? "Not that one. Try it on the bench, then pick again.") : ""}
            </p>
            {!solved && x.hints && <Hints ladder={x.hints} level={hinted[i] ?? 0} onHint={(level) => setHinted({ ...hinted, [i]: level })} />}
          </fieldset>
        );
      })}
      {all && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <p className="font-semibold">{first === questions.length ? "All right at the first try." : `${first} of ${questions.length} right at the first try.`}</p>
          {first < questions.length && <button type="button" onClick={() => { setPicked({}); setHinted({}); setRound(round + 1); requestAnimationFrame(() => box.current?.querySelector<HTMLButtonElement>("button")?.focus()); }} className="inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold hover:bg-wash"><RotateCcw className="size-4" /> Ask me again</button>}
        </div>
      )}
    </div>
  );
}
