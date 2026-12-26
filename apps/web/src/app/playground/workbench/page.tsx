import type { Metadata } from "next";
import Link from "next/link";
import { ConnectionList, NextStep, WhereYouAre } from "@/components/guide";
import { LabProvider } from "@/labs/kit/params";
import { Workbench } from "@/labs/registry";
import { lesson } from "@/curriculum";

export const metadata: Metadata = { title: "Model workbench", description: "Bring a table of data, train a real model in your browser, test it honestly and take it with you." };

const TASKS = [
  "Flat prices: beat the linear model with a network. Then look at step 4 and find out which column the network uses better.",
  "Leaving customers: always guessing “no” looks good. Find a model that really catches the people who leave, and see what that costs elsewhere.",
  "Three spirals: which models fail, and why? Try all five.",
  "Any table: how many bits per weight can you take away before the test score drops?",
];
const LESSONS = ["train-test", "overfitting", "evaluation", "fine-tuning", "quantization", "random-forests", "neural-networks", "deployment"];

export default function WorkbenchPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <p className="text-sm text-soft"><Link href="/playground" className="hover:text-ink hover:underline">Playground</Link></p>
      <h1 className="mt-1.5 text-4xl font-bold tracking-tight">Model workbench</h1>
      <p className="mt-2 max-w-3xl text-lg text-soft">Bring a table of data, train a real model on it, test it honestly and take it with you. Your data never leaves this device.</p>
      <WhereYouAre slug="workbench" />
      <section id="bench" aria-label="Lab" className="bench -mx-4 mt-7 min-h-[40rem] scroll-mt-20 bg-bench p-4 text-bench-ink sm:mx-0 sm:rounded-2xl sm:p-7"><LabProvider slug="workbench"><Workbench /></LabProvider></section>
      <div className="mt-14 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section><h2 className="mb-4 text-2xl font-bold tracking-tight">Four projects</h2><ol>{TASKS.map((t) => <li key={t} className="border-t py-4 text-lg">{t}</li>)}</ol></section>
        <div className="space-y-9">
          <section><h2 className="mb-3 text-2xl font-bold tracking-tight">What is real here</h2><div className="prose-lesson"><p>Everything is computed on your device: the preparation, five kinds of models, the training, the tests and the files you download. The practice tables are made up.</p><p>The workbench handles tables of up to 5,000 rows. For more data, or for models with millions of weights, step 7 writes a PyTorch program that trains the same model on a graphics card.</p></div></section>
          <section><h2 className="mb-3 text-2xl font-bold tracking-tight">Lessons behind it</h2><ul>{LESSONS.map((s) => <li key={s} className="border-t"><Link href={`/learn/${s}`} className="block py-2.5 font-semibold hover:text-brand">{lesson(s)!.title}</Link></li>)}</ul></section>
        </div>
      </div>
      <div className="mt-14 space-y-10"><ConnectionList slug="workbench" /><NextStep /></div>
    </div>
  );
}
