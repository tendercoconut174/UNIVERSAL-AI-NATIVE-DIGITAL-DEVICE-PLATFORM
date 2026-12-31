"use client";

import { usePathname } from "next/navigation";

/** The menu, the footer and the counting of visits belong to the site, not to the admin pages. */
export function PublicOnly({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return path === "/admin" || path.startsWith("/admin/") ? null : children;
}
