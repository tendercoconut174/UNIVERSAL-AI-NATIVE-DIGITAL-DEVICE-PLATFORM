"use client";

import Link from "next/link";
import { useRef } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const LONG_PRESS_MS = 450;

/**
 * A card that opens `href` when tapped, or toggles selection while `selectMode` is on.
 * Long-pressing (or right-clicking) a card starts selection mode with that card selected,
 * so selecting on a phone never opens a device by accident.
 */
export function SelectableCard({
  href,
  label,
  selectMode,
  selected,
  onToggle,
  onStartSelect,
  className,
  children,
}: {
  href: string;
  label: string;
  selectMode: boolean;
  selected: boolean;
  onToggle: () => void;
  onStartSelect: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const longPressed = useRef(false);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const pressHandlers = {
    onPointerDown: (e: React.PointerEvent) => {
      if (selectMode || e.button !== 0) return;
      longPressed.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      cancel();
      timer.current = setTimeout(() => {
        longPressed.current = true;
        navigator.vibrate?.(20);
        onStartSelect();
      }, LONG_PRESS_MS);
    },
    onPointerMove: (e: React.PointerEvent) => {
      // scrolling, not pressing
      if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      if (!selectMode) onStartSelect();
    },
  };

  const base = cn(
    "relative block h-full rounded-xl border bg-card text-card-foreground shadow-xs transition-all select-none [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent]",
    selected ? "ring-2 ring-primary border-primary" : "hover:shadow-md",
    className,
  );

  const indicator = selectMode && (
    <span
      aria-hidden
      className={cn(
        "absolute top-3 right-3 z-10 flex size-7 items-center justify-center rounded-full border-2 transition-colors",
        selected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40 bg-card",
      )}
    >
      {selected && <Check className="size-4" strokeWidth={3} />}
    </span>
  );

  if (selectMode) {
    return (
      <button type="button" role="checkbox" aria-checked={selected} aria-label={`Select ${label}`} onClick={onToggle} {...pressHandlers} className={cn(base, "w-full cursor-pointer text-left active:scale-[0.99]")}>
        {indicator}
        {children}
      </button>
    );
  }

  return (
    <Link
      href={href}
      aria-label={`Open ${label}`}
      draggable={false}
      onClick={(e) => {
        if (longPressed.current) {
          e.preventDefault();
          longPressed.current = false;
        }
      }}
      {...pressHandlers}
      className={base}
    >
      {children}
    </Link>
  );
}
