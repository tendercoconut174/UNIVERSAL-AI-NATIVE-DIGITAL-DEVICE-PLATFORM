import Link from "next/link";
import { leave } from "@/app/admin/actions";
import { Logo } from "@/components/logo";

/** The bar above all pages that need a login. */
export function Shell({ children }: { children: React.ReactNode }) {
  const item = "flex min-h-11 items-center rounded-md px-2.5 text-[0.95rem] whitespace-nowrap hover:bg-wash";
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-[80rem] items-center gap-1 px-4 sm:px-6">
          <Link href="/admin" aria-label="Dashboard" className="mr-auto"><Logo /></Link>
          <nav aria-label="Admin" className="flex items-center">
            <Link href="/admin" className={item}>Dashboard</Link>
            <Link href="/admin/authoring" className={item}>Authoring</Link>
            <Link href="/admin/learners" className={item}>Learners</Link>
            <Link href="/admin/analytics" className={item}>Analytics</Link>
            <Link href="/admin/credentials" className={item}>Credentials</Link>
            <Link href="/admin/password" className={item}>Password</Link>
          </nav>
          <form action={leave}><button className={`${item} border font-semibold`}>Log out</button></form>
        </div>
      </header>
      <div className="mx-auto max-w-[80rem] px-4 py-8 sm:px-6">{children}</div>
    </>
  );
}
