import type { Metadata } from "next";
import { MySubjects } from "@/components/my-subjects";
import { ProgressFile } from "@/components/progress-file";
import { worlds } from "@/domains";

export const metadata: Metadata = { title: "My progress", description: "How far you have come in each subject, and your progress as a file." };

export default function AllProgressPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">My progress</h1>
      <MySubjects domains={worlds().map(({ domain: d }) => ({ id: d.id, title: d.title, bare: !!d.bareKeys }))} all />
      <div className="mt-16"><ProgressFile /></div>
    </div>
  );
}
