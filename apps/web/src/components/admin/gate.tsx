import Link from "next/link";
import { Logo } from "@/components/logo";

/** The plain page around the login. */
export const Gate = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-12">
    <Link href="/" aria-label="Nudge, back to the site" className="mb-8 self-start"><Logo /></Link>
    <h1 className="mb-6 text-3xl font-bold tracking-tight">{title}</h1>
    {children}
  </div>
);
