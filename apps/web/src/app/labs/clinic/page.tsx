import type { Metadata } from "next";
import Link from "next/link";
import { ConnectionList, NextStep, WhereYouAre } from "@/components/guide";
import { LabProvider } from "@/labs/kit/params";
import { Clinic } from "@/labs/registry";

export const metadata: Metadata = { title: "Model clinic", description: "Eleven ways in which models go wrong. Cause each one, learn its signs and try the cures." };

export default function ClinicPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <p className="text-sm text-soft"><Link href="/labs" className="hover:text-ink hover:underline">Interactive labs</Link></p>
      <h1 className="mt-1.5 text-4xl font-bold tracking-tight">Model clinic</h1>
      <p className="mt-2 max-w-3xl text-lg text-soft">Eleven ways in which models go wrong. Cause each one, learn its signs and try the cures. Then diagnose patients whose fault nobody tells you.</p>
      <WhereYouAre slug="lab-clinic" />
      <section id="bench" aria-label="Lab" className="bench -mx-4 mt-7 min-h-[40rem] scroll-mt-20 bg-bench p-4 text-bench-ink sm:mx-0 sm:rounded-2xl sm:p-7"><LabProvider slug="lab-clinic"><Clinic /></LabProvider></section>
      <section className="prose-lesson mt-14 max-w-3xl"><h2 className="mb-3 font-sans text-2xl font-bold tracking-tight">What is real here</h2><p>Every change trains or computes the model again on your device. Nothing is a recording. The models are very small, so that this takes less than a second. The faults are the same ones that occur in large models, but there they are harder to see and often come several at a time.</p><p>Two cases stand in for something larger. The hallucination patient is a small classifier of city names, not a language model. The reward-hacking patient picks the best of many drawn answers, instead of training a chatbot. Both show the cause, not the full extent.</p></section>
      <div className="mt-14 space-y-10"><ConnectionList slug="lab-clinic" /><NextStep /></div>
    </div>
  );
}
