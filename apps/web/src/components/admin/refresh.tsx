"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Reads the numbers again every minute while somebody looks at them. */
export function Refresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 60_000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
