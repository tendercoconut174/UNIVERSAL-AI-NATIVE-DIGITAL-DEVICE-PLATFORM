import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LabProvider } from "@/labs/kit/params";
import { Playground } from "@/labs/registry";

export const metadata: Metadata = { title: "Playground", description: "Build a neural network, train it in your browser and look inside every unit." };

const DARES: [string, string, string][] = [
  ["Separate the ring with a single hidden layer. How few units are enough?", "neural-networks", "Neural networks"],
  ["Solve the spiral. Which matters more, extra layers or extra units?", "activation-functions", "Activation functions"],
  ["Turn the noise up, use the largest network, and make it learn the noise by heart. Then stop it with the penalty or dropout.", "dropout", "Dropout"],
  ["Find a learning rate at which SGD fails and Adam succeeds. Then find one that breaks both.", "optimizers", "Optimizers"],
];

export default function PlaygroundPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Playground</h1>
      <p className="mt-3 mb-8 max-w-2xl text-xl text-soft">Build a network, train it and look inside. Nothing here is prepared: what you see is what your network computes.</p>
      <section aria-label="Network workbench" className="bench -mx-4 bg-bench p-4 text-bench-ink sm:mx-0 sm:rounded-2xl sm:p-7"><LabProvider><Playground /></LabProvider></section>
      <Link href="/playground/workbench" className="group mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-y py-6">
        <span><span className="block text-2xl font-bold tracking-tight group-hover:text-brand">Model workbench</span><span className="mt-1 block text-lg text-soft">Train on a table of your own, test it, fine-tune it, shrink it and download the model.</span></span>
        <ArrowRight className="size-6 shrink-0 text-soft group-hover:text-brand" />
      </Link>
      <h2 className="mt-16 text-2xl font-bold tracking-tight">Four things to try</h2>
      <ol className="mt-5 grid gap-x-12 sm:grid-cols-2">
        {DARES.map(([dare, slug, title]) => (
          <li key={slug} className="border-t py-5"><p className="text-lg">{dare}</p><p className="mt-1.5 text-[0.95rem] text-soft">Stuck? See <Link className="text-ink underline underline-offset-4 hover:text-brand" href={`/learn/${slug}`}>{title}</Link>.</p></li>
        ))}
      </ol>
    </div>
  );
}
