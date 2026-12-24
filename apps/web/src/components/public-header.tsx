import Link from "next/link";
import { Logo } from "./logo";
import { AccountLink } from "./start-button";

export function PublicHeader() {
  return (
    <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
      <Link href="/"><Logo /></Link>
      <AccountLink />
    </header>
  );
}
