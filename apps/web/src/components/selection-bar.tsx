"use client";

import { Button } from "./ui/button";

/** Sticky toolbar shown while selection mode is on. */
export function SelectionBar({ active, count, total, onSelectAll, onDone, children }: {
  active: boolean;
  count: number;
  total: number;
  onSelectAll: () => void;
  onDone: () => void;
  children: React.ReactNode;
}) {
  if (!active) return null;
  return (
    <div className="sticky top-2 z-30 mb-4 rounded-xl border bg-card/95 p-2 shadow-lg backdrop-blur">
      <div className="flex flex-wrap items-center gap-2 pl-2">
        <span className="text-sm font-medium">{count ? `${count} selected` : "Tap cards to select"}</span>
        {count < total && <Button variant="link" size="sm" className="px-1" onClick={onSelectAll}>Select all {total}</Button>}
        <Button variant="secondary" size="sm" className="ml-auto" onClick={onDone}>Done</Button>
      </div>
      {count > 0 && <div className="mt-2 flex flex-wrap gap-2 border-t pt-2">{children}</div>}
    </div>
  );
}
