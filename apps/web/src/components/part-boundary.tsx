"use client";

import { catchError, type ErrorInfo } from "next/error";

/** What a learner sees when a bench or exercise cannot be loaded or breaks: the lesson text stays, and there is a way to try again. */
export function PartFallback({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center">
      <p className="max-w-md">This part could not be loaded. The rest of the lesson still works — check your connection and try again.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="min-h-11 rounded-md border px-5 font-semibold hover:bg-wash">Try again</button>
        <button type="button" onClick={() => window.location.reload()} className="min-h-11 rounded-md border px-5 font-semibold hover:bg-wash">Reload the page</button>
      </div>
    </div>
  );
}

/** Wraps a bench or exercise so that its failure never takes the lesson with it. */
const BoundaryFallback = (_props: object, { retry }: ErrorInfo) => <PartFallback retry={retry} />;
export const PartBoundary = catchError(BoundaryFallback);
