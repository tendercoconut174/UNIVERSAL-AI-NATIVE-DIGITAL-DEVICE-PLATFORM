import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ownLessons, worlds } from "@/domains";
import { sharing } from "@/lib/site";

export const metadata: Metadata = sharing("AI Tutor", "A tutor inside every lesson, grounded in that lesson.", "/tutor");

/** The tutor lives inside lessons, where it can see the concept and the bench. This page routes you to one. */
export default function TutorPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="eyebrow flex items-center gap-2"><Sparkles className="size-4" /> AI Tutor</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">Inside every lesson.</h1>
      <p className="mt-3 max-w-2xl text-lg text-soft">Open a lesson and choose “Walk through it with a tutor”. It knows the concept, its prerequisites and your bench.</p>
      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {worlds().map((w) => {
          const first = ownLessons(w)[0]?.lesson;
          return (
            <li key={w.domain.id} className="card card-hover p-6">
              <h2 className="text-2xl font-bold tracking-tight">{w.domain.title}</h2>
              <p className="mt-1 text-soft">{ownLessons(w).length} lessons, each with a tutor.</p>
              {first && <Link href={`/${w.domain.id}/learn/${first.slug}`} className="btn-primary mt-5">Start: {first.title} <ArrowRight className="size-4" /></Link>}
              <Link href={`/${w.domain.id}/courses`} className="mt-3 block font-semibold underline underline-offset-4 hover:text-brand">Choose a lesson</Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
