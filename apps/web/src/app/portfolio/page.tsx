import type { Metadata } from "next";
import { Portfolio } from "@/components/portfolio";
import { sharing } from "@/lib/site";

export const metadata: Metadata = sharing("Portfolio", "Recorded exams, capstones and credentials.", "/portfolio");

export default function PortfolioPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">Portfolio</h1>
      <div className="mt-6"><Portfolio /></div>
    </div>
  );
}
