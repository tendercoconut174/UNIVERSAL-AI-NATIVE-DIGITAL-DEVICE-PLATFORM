"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "lucide-react";
import type { Card } from "@/curriculum";
import { cn } from "@/lib/utils";

/** Titles count most, then other names for the topic, then the summary. Every word typed has to appear. */
export function find(cards: Card[], query: string): Card[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return cards;
  return cards
    .map((c) => {
      const title = c.title.toLowerCase();
      const also = c.also.join(" | ").toLowerCase();
      const rest = c.summary.toLowerCase();
      const scores = words.map((w) => (title.startsWith(w) ? 5 : title.includes(w) ? 4 : also.includes(w) ? 3 : rest.includes(w) ? 1 : 0));
      return { c, s: scores.every(Boolean) ? scores.reduce<number>((a, b) => a + b, 0) : 0 };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);
}

export function Search({ cards }: { cards: Card[] }) {
  const box = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const hits = find(cards, q).slice(0, 8);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.("input:not([type=range]), textarea");
      if (((e.metaKey || e.ctrlKey) && e.key === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        box.current?.showModal();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const go = (c?: Card) => {
    if (!c) return;
    box.current?.close();
    setQ("");
    setAt(0);
    router.push(c.href ?? `/learn/${c.slug}`);
  };
  return (
    <>
      <button type="button" onClick={() => box.current?.showModal()} className="flex h-10 items-center gap-2 rounded-md border bg-sheet px-3 text-sm text-soft hover:text-ink">
        <SearchIcon className="size-4" /> <span className="hidden whitespace-nowrap sm:inline xl:hidden 2xl:inline">Find a topic</span><span className="sr-only sm:hidden xl:not-sr-only xl:block xl:whitespace-nowrap 2xl:hidden">Search</span>
      </button>
      <dialog
        ref={box} aria-label="Find a topic" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] rounded-xl border bg-sheet p-0 text-ink shadow-2xl backdrop:bg-black/50"
      >
        <input
          autoFocus role="combobox" aria-expanded aria-controls="hits" aria-activedescendant={hits[at] && `hit-${hits[at].slug}`} aria-label="Topic"
          value={q} placeholder="Try “backprop”, “Q-learning” or “KV cache”"
          onChange={(e) => { setQ(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setAt(Math.min(at + 1, hits.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(at - 1, 0)); }
            if (e.key === "Enter") go(hits[at]);
          }}
          className="w-full border-b bg-transparent px-4 py-4 text-lg outline-none"
        />
        <ul id="hits" role="listbox" aria-label="Topics" className="max-h-[55vh] overflow-y-auto p-2">
          {hits.map((c, i) => (
            <li key={c.slug} id={`hit-${c.slug}`} role="option" aria-selected={i === at} onClick={() => go(c)} onPointerMove={() => setAt(i)} className={cn("cursor-pointer rounded-md px-3 py-2", i === at && "bg-wash")}>
              <div className="font-semibold">{c.title}</div>
              <div className="text-sm text-soft">{c.summary}</div>
            </li>
          ))}
          {!hits.length && <li className="px-3 py-4 text-soft">No topic matches “{q}”.</li>}
        </ul>
      </dialog>
    </>
  );
}
