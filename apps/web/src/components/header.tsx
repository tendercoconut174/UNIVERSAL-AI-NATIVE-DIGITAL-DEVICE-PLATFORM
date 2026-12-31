"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChartNoAxesColumn, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { Search } from "./search";

const PAGES = [["courses", "Courses"], ["map", "Knowledge map"], ["paths", "Paths"], ["labs", "Labs"], ["projects", "Projects"], ["challenges", "Challenges"], ["resources", "Resources"]] as const;

/** Outside a domain the menu lists the domains, inside one its pages. */
export function Header({ domains }: { domains: { id: string; short: string }[] }) {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path; // closes by itself when the page changes
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpenOn(null); menuButton.current?.focus(); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  const here = domains.find((d) => d.id === path.split("/")[1]);
  const items: [string, string][] = here ? [["/", "All subjects"], [`/${here.id}`, here.short], ...PAGES.map(([p, name]): [string, string] => [`/${here.id}/${p}`, name])] : domains.slice(0, 7).map((d) => [`/${d.id}`, d.short]);
  const links = items.map(([href, label], i) => (
    <Link
      key={href} href={href} aria-current={path === href ? "page" : undefined}
      className={cn("rounded-md px-2.5 py-2 text-[0.95rem] whitespace-nowrap hover:bg-wash", here && i === 0 && "text-soft", here && i === 1 && "font-bold xl:mr-3 xl:border xl:px-3", path === href && "font-semibold text-brand")}
    >
      {label}
    </Link>
  ));
  const progress = here ? `/${here.id}/progress` : "/progress";
  return (
    <header className="sticky top-0 z-30 border-b bg-page/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-sheet focus:p-2 focus:font-semibold">Skip to content</a>
      <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Nudge, all subjects"><Logo /></Link>
        {here && <Link href={`/${here.id}`} className="min-w-0 truncate rounded-md border px-2.5 py-1.5 text-sm font-semibold hover:bg-wash xl:hidden">{here.short}</Link>}
        <nav aria-label="Main" className="hidden flex-1 items-center xl:flex">{links}</nav>
        <div className="ml-auto flex items-center gap-2">
          <Search home={here?.id} />
          <Link href={progress} aria-label="My progress" title="My progress" className={cn("flex size-10 items-center justify-center rounded-md hover:bg-wash", path === progress && "text-brand")}><ChartNoAxesColumn className="size-5" /></Link>
          <button ref={menuButton} type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpenOn(open ? null : path)} className="flex size-10 items-center justify-center rounded-md hover:bg-wash xl:hidden">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && <nav id="menu" aria-label="Main" className="grid border-t px-3 py-3 sm:grid-cols-2 xl:hidden">{links}</nav>}
    </header>
  );
}
