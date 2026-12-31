"use client";

import { useSyncExternalStore } from "react";
import { asksForPrivacy, uncounted } from "@/lib/counting";

/** Lets a visitor stop being counted. */
export function CountingChoice() {
  const off = uncounted.use();
  const asks = useSyncExternalStore(() => () => {}, asksForPrivacy, () => false);
  if (asks) return <p className="font-semibold">Your browser asks sites not to track you, so your visits are not counted.</p>;
  const change = () => {
    uncounted.set(!off);
    if (!off) void fetch("/api/visit", { method: "DELETE" }).catch(() => {});
  };
  return (
    <div>
      <p role="status" className="font-semibold">{off ? "Your visits from this browser are not counted." : "Your visits from this browser are counted."}</p>
      <button type="button" onClick={change} className="mt-3 min-h-11 rounded-lg border px-4 font-semibold hover:bg-wash">{off ? "Count my visits again" : "Do not count my visits"}</button>
    </div>
  );
}
