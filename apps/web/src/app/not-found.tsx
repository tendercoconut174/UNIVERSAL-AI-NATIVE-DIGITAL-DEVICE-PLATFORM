import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">This page does not exist</h1>
      <p className="mt-4 text-lg text-soft">The address may be old: this site was rebuilt from the ground up. All subjects are on the <Link href="/" className="text-ink underline underline-offset-4">front page</Link>, and the search at the top finds any topic.</p>
    </div>
  );
}
