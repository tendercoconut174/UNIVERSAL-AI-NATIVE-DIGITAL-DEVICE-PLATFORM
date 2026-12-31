import type { Metadata } from "next";

/** The public address of the site. Canonical links, the sitemap and shared previews are built from it. */
export const SITE = "https://universal-ai-native-digital-device.vercel.app";

/**
 * Title, description, canonical address and shared preview of a public page.
 * `title` is the page title before the root template adds "· Nudge"; `path` is its own address.
 */
export function sharing(title: string, description: string, path: string): Metadata {
  const shown = `${title} · Nudge`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: shown, description, url: path, siteName: "Nudge", type: "website" },
    twitter: { card: "summary", title: shown, description },
  };
}
