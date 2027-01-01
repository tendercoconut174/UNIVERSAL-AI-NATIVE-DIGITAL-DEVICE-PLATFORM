"use client";

import Link from "next/link";

/** Last-resort boundary: a damaged saved state or a rendering fault should
 *  offer a way back, not a blank page. Progress in this browser is untouched. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Something went wrong on this page</h1>
      <p className="mt-3 text-soft">
        Your progress is kept in this browser and has not been touched. Try again,
        or go back to the subjects and carry on from there. If it keeps happening,
        saving your progress to a file from the progress page keeps it safe.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="inline-flex min-h-11 items-center rounded-md bg-ink px-5 font-semibold text-page hover:bg-ink/85">Try again</button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-md border px-5 font-semibold hover:bg-wash">Back to subjects</Link>
        <Link href="/progress" className="inline-flex min-h-11 items-center rounded-md border px-5 font-semibold hover:bg-wash">Your progress</Link>
      </div>
    </div>
  );
}
