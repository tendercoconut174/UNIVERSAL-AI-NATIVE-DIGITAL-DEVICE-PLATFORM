import type { Metadata } from "next";
import { MySubjects } from "@/components/my-subjects";
import { ProgressFile } from "@/components/progress-file";
import { AccountPanel } from "@/components/account";
import { ownLessons, worlds } from "@/domains";
import { Crumbs } from "@/components/tally";
import { sharing } from "@/lib/site";

export const metadata: Metadata = sharing("My progress", "How far you have come in each subject, and your progress as a file.", "/progress");

export default function AllProgressPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-2"><Crumbs trail={[["All subjects", "/"]]} /></div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">My progress</h1>
      <MySubjects domains={worlds().map((w) => ({ id: w.domain.id, title: w.domain.title, bare: !!w.domain.bareKeys, lessons: ownLessons(w).length }))} all />
      <div className="mt-16 grid gap-10"><AccountPanel /><ProgressFile /></div>
    </div>
  );
}
