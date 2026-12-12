"use client";

import { X } from "lucide-react";
import { Button } from "./ui/button";

/** Sticky toolbar shown while items are selected. */
export function SelectionBar({ count, total, onSelectAll, onClear, children }: {
  count: number;
  total: number;
  onSelectAll: () => void;
  onClear: () => void;
  children: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <div className="sticky top-2 z-30 mb-4 flex flex-wrap items-center gap-2 rounded-xl border bg-card/95 p-2 pl-4 shadow-lg backdrop-blur">
      <span className="text-sm font-medium">{count} selected</span>
      {count < total && <Button variant="link" size="sm" className="px-1" onClick={onSelectAll}>Select all {total}</Button>}
      <div className="ml-auto flex flex-wrap gap-2">
        {children}
        <Button variant="ghost" size="icon" aria-label="Clear selection" onClick={onClear}><X /></Button>
      </div>
    </div>
  );
}
