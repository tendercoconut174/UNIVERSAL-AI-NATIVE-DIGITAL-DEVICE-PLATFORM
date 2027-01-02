"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ChartNoAxesColumn, Check, ChevronDown, Flag, FlaskConical, FolderKanban, House, Library, Map, Menu, Route, Sparkles, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { DomainIcon } from "./domain-icon";
import { Logo } from "./logo";
import { Search } from "./search";
import { AccountLink } from "./account";

export interface Subject { id: string; short: string; title: string; icon: string }

const GROUPS: { label: string; pages: [string, string, LucideIcon][] }[] = [
  { label: "Learn", pages: [["courses", "Courses", BookOpen], ["map", "Knowledge Map", Map], ["paths", "Learning Paths", Route]] },
  { label: "Practice", pages: [["labs", "Labs", FlaskConical], ["projects", "Projects", FolderKanban], ["challenges", "Challenges", Flag]] },
  { label: "Library", pages: [["resources", "Resources", Library]] },
];
const SECTIONS = GROUPS.flatMap((g) => g.pages.map(([p]) => p));

/** The nav section a page belongs to, so a lesson still highlights Courses. */
const sectionOf = (path: string, domain?: string) => {
  if (!domain) return undefined;
  const part = path.split("/")[2];
  if (part === "learn" || part === "start") return "courses";
  return SECTIONS.includes(part) ? part : undefined;
};

/**
 * A subject selector in the header on wide screens and at the top of the
 * menu drawer on smaller ones, then the subject's pages in three groups:
 * Learn, Practice and Library.
 */
export function Header({ domains }: { domains: Subject[] }) {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [subjectsOn, setSubjectsOn] = useState<string | null>(null);
  const open = openOn === path; // closes by itself when the page changes
  const subjectsOpen = subjectsOn === path;
  const menuButton = useRef<HTMLButtonElement>(null);
  const subjectButton = useRef<HTMLButtonElement>(null);
  const subjectBox = useRef<HTMLDivElement>(null);
  const here = domains.find((d) => d.id === path.split("/")[1]);
  const section = sectionOf(path, here?.id);
  const progress = here ? `/${here.id}/progress` : "/progress";

  useEffect(() => {
    if (!open && !subjectsOpen) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (subjectsOpen) { setSubjectsOn(null); subjectButton.current?.focus(); }
      else { setOpenOn(null); menuButton.current?.focus(); }
    };
    const away = (e: PointerEvent) => {
      if (subjectsOpen && !subjectBox.current?.contains(e.target as Node)) setSubjectsOn(null);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", away);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", away); };
  }, [open, subjectsOpen]);

  // Zooming/resizing past the drawer breakpoint must not strand the scroll lock.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 80rem)");
    const clear = () => { if (mq.matches) { setOpenOn(null); setSubjectsOn(null); } };
    mq.addEventListener("change", clear);
    return () => mq.removeEventListener("change", clear);
  }, []);

  // The drawer scrolls on its own; the page behind it stays put.
  // Focus moves in on open and Tab cycles inside until it closes.
  useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const menu = document.getElementById("menu");
    const focusable = () => [...(menu?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [])];
    focusable()[0]?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = [menuButton.current, ...focusable()].filter(Boolean) as HTMLElement[];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", trap);
    return () => { document.body.style.overflow = before; window.removeEventListener("keydown", trap); };
  }, [open]);

  /** Switching subject keeps the section you are in where the subject has one. */
  const subjectHref = (d: Subject) => {
    const part = path.split("/")[2];
    return here && part && [...SECTIONS, "progress", "start"].includes(part) ? `/${d.id}/${part}` : `/${d.id}`;
  };

  const subjectOptions = (inDrawer: boolean) => (
    <>
      {domains.map((d) => {
        const current = here?.id === d.id;
        return (
          <Link
            key={d.id} href={subjectHref(d)} aria-current={current ? "true" : undefined}
            onClick={() => setSubjectsOn(null)}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-md px-3 py-2.5 hover:bg-wash",
              inDrawer && "border bg-sheet",
              current && "bg-wash font-semibold text-brand",
              current && inDrawer && "border-brand",
            )}
          >
            <DomainIcon d={d.icon} className="size-5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{d.title}</span>
            {current && <Check className="size-4 shrink-0" aria-hidden />}
          </Link>
        );
      })}
      <Link
        href="/" aria-current={!here && path === "/" ? "page" : undefined}
        onClick={() => setSubjectsOn(null)}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-md px-3 py-2.5 hover:bg-wash",
          inDrawer ? "border bg-sheet" : "mt-1 border-t pt-3",
          !here && "bg-wash font-semibold text-brand",
          !here && inDrawer && "border-brand",
        )}
      >
        <House className="size-5 shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate">All subjects</span>
        {!here && <Check className="size-4 shrink-0" aria-hidden />}
      </Link>
    </>
  );

  const pageLink = (page: string, label: string, Icon: LucideIcon, inDrawer: boolean) => {
    const href = `/${here!.id}/${page}`;
    const current = section === page;
    return (
      <Link
        key={page} href={href}
        aria-current={path === href ? "page" : current ? "true" : undefined}
        className={cn(
          "flex items-center gap-2 whitespace-nowrap rounded-md hover:bg-wash",
          inDrawer ? "min-h-11 gap-3 px-3 py-2.5 text-base" : "min-h-10 px-1.5 py-2 text-[0.9rem] 2xl:px-2.5",
          current && "bg-wash font-semibold text-brand",
        )}
      >
        <Icon className={cn("shrink-0", inDrawer ? "size-5" : "size-4", current ? "text-brand" : "text-soft")} aria-hidden />
        {label}
      </Link>
    );
  };

  const home = here?.id ?? domains[0]?.id;
  const primary: [string, string, LucideIcon][] = [
    ["/", "Home", House],
    [here ? `/${here.id}/courses` : "/", "Academy", BookOpen],
    [`/${home}/map`, "Knowledge Map", Map],
    [`/${home}/labs`, "Interactive Labs", FlaskConical],
    [`/${home}/projects`, "Projects", FolderKanban],
    ["/tutor", "AI Tutor", Sparkles],
  ];
  const primaryLink = ([href, label, Icon]: [string, string, LucideIcon], inDrawer: boolean) => {
    const current = label === "Academy" ? section === "courses" : label === "Knowledge Map" ? section === "map" : label === "Interactive Labs" ? section === "labs" : label === "Projects" ? section === "projects" : path === href;
    return (
      <Link key={label} href={href} aria-current={current ? "page" : undefined}
        className={cn("flex items-center gap-2 whitespace-nowrap rounded-md hover:bg-wash", inDrawer ? "min-h-11 gap-3 px-3 py-2.5 text-base" : "min-h-10 px-1.5 py-2 text-[0.9rem] 2xl:px-2.5", current && "bg-wash font-semibold text-brand")}>
        <Icon className={cn("shrink-0", inDrawer ? "size-5" : "size-4", current ? "text-brand" : "text-soft")} aria-hidden />
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-page/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-sheet focus:p-2 focus:font-semibold">Skip to content</a>
      <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <Link href="/" aria-label="Nudge, all subjects"><Logo /></Link>

        {/* Subject selector: a dropdown on wide screens. */}
        <div ref={subjectBox} className="relative hidden xl:block">
          <button
            ref={subjectButton} type="button" aria-expanded={subjectsOpen} aria-controls="subject-menu"
            aria-label={here ? `Subject: ${here.title}. Change subject` : "All subjects. Choose a subject"}
            onClick={() => setSubjectsOn(subjectsOpen ? null : path)}
            className="flex h-11 max-w-60 items-center gap-2.5 rounded-md border bg-sheet px-3 text-left hover:bg-wash"
          >
            {here ? <DomainIcon d={here.icon} className="size-5 shrink-0" /> : <House className="size-5 shrink-0" aria-hidden />}
            <span className="min-w-0 leading-tight">
              <span className="block text-[0.65rem] font-semibold tracking-wide text-soft uppercase">Subject</span>
              <span className="block truncate text-sm font-semibold">{here ? here.title : "All subjects"}</span>
            </span>
            <ChevronDown className="size-4 shrink-0 text-soft" aria-hidden />
          </button>
          {subjectsOpen && (
            <div id="subject-menu" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSubjectsOn(null); }} aria-label="Choose a subject" className="absolute top-[calc(100%+0.5rem)] left-0 z-50 grid w-80 gap-1 rounded-lg border bg-sheet p-2 shadow-xl">
              {subjectOptions(false)}
            </div>
          )}
        </div>

        {/* On smaller screens the subject button opens the drawer, where the selector sits at the top. */}
        <button
          type="button" aria-expanded={open} aria-controls="menu"
          aria-label={here ? `Subject: ${here.title}. Open menu to switch subject` : "All subjects. Open menu to choose a subject"}
          onClick={() => setOpenOn(open ? null : path)}
          className="flex h-10 min-w-0 items-center gap-1.5 rounded-md border bg-sheet px-2.5 text-sm font-semibold hover:bg-wash xl:hidden"
        >
          {here ? <DomainIcon d={here.icon} className="size-4 shrink-0" /> : <House className="size-4 shrink-0" aria-hidden />}
          <span className="truncate">{here ? here.short : "All subjects"}</span>
          <ChevronDown className="size-4 shrink-0 text-soft" aria-hidden />
        </button>

        <nav aria-label="Main" className="hidden flex-1 items-center xl:flex">
          {primary.map((item) => primaryLink(item, false))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Search home={here?.id} />
          <AccountLink />
          <Link href={progress} aria-label="My progress" title="My progress" aria-current={path === progress ? "page" : undefined} className={cn("hidden size-10 items-center justify-center rounded-md hover:bg-wash min-[420px]:flex", path === progress && "bg-wash text-brand")}><ChartNoAxesColumn className="size-5" /></Link>
          <button ref={menuButton} type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpenOn(open ? null : path)} className="flex size-10 items-center justify-center rounded-md hover:bg-wash xl:hidden">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="menu" aria-label="Main"
          className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto overscroll-contain border-t bg-page xl:hidden"
        >
          <div className="mx-auto grid max-w-[90rem] gap-8 px-4 py-5 sm:px-6">
            <section aria-labelledby="menu-subject">
              <h2 id="menu-subject" className="mb-3 text-xs font-semibold tracking-wide text-soft uppercase">
                Subject{here ? `: ${here.title}` : ""}
              </h2>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{subjectOptions(true)}</div>
            </section>
            <section aria-labelledby="menu-main">
              <h2 id="menu-main" className="mb-2 px-3 text-xs font-semibold tracking-wide text-soft uppercase">Explore</h2>
              <ul className="grid gap-1 sm:grid-cols-2">{primary.map((item) => <li key={item[1]}>{primaryLink(item, true)}</li>)}</ul>
            </section>
            {here ? (
              <div className="grid gap-8 sm:grid-cols-3">
                {GROUPS.map((g) => (
                  <section key={g.label} aria-labelledby={`menu-${g.label.toLowerCase()}`}>
                    <h2 id={`menu-${g.label.toLowerCase()}`} className="mb-2 px-3 text-xs font-semibold tracking-wide text-soft uppercase">{g.label}</h2>
                    <ul className="grid gap-1">
                      {g.pages.map(([p, label, Icon]) => <li key={p}>{pageLink(p, label, Icon, true)}</li>)}
                    </ul>
                  </section>
                ))}
              </div>
            ) : null}
            <div className="border-t pt-4">
              <Link href={progress} aria-current={path === progress ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 py-2.5 text-base hover:bg-wash", path === progress && "bg-wash font-semibold text-brand")}>
                <ChartNoAxesColumn className={cn("size-5 shrink-0", path === progress ? "text-brand" : "text-soft")} aria-hidden />
                My progress
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
