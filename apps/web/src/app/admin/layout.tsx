import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Nudge admin" }, description: "For the administrator of this site.", robots: { index: false, follow: false } };

/** Says nothing about who may see a page. Each page asks for itself, because a layout is not run again on every move. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="viz">{children}</div>;
}
