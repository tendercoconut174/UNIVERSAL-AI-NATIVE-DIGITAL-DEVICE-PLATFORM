import type { Metadata } from "next";
import { AccountPanel } from "@/components/account";
import { sharing } from "@/lib/site";

export const metadata: Metadata = sharing("Your account (optional)", "Sync your progress across devices. Learning here never needs an account.", "/account");

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Your account</h1>
      <p className="mt-4 max-w-2xl text-soft">
        Optional, always. Every lesson, the tutor, planning, practice and goal routing work without an account,
        and progress kept only in your browser is a permanent first-class option. An account syncs that progress
        across devices and will hold your credential when exams arrive.
      </p>
      <div className="mt-8"><AccountPanel full /></div>
    </div>
  );
}
