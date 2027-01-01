import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk, Source_Serif_4 } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { Header } from "@/components/header";
import { PublicOnly } from "@/components/public-only";
import { StorageNotice } from "@/components/storage-notice";
import { Visits } from "@/components/visits";
import { DOMAINS } from "@/domains";
import { SITE } from "@/lib/site";
import Link from "next/link";

const ui = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-ui" });
const read = Source_Serif_4({ subsets: ["latin"], variable: "--font-read" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Nudge: learn how technology works by moving the parts", template: "%s · Nudge" },
  description: "Technical subjects from first principles. Every lesson has a working model you can change, break and understand.",
  openGraph: { title: "Nudge: learn how technology works by moving the parts", description: "Technical subjects from first principles. Every lesson has a working model you can change, break and understand.", url: "/", siteName: "Nudge", type: "website" },
  twitter: { card: "summary", title: "Nudge: learn how technology works by moving the parts", description: "Technical subjects from first principles. Every lesson has a working model you can change, break and understand." },
};

export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#101418" }, { media: "(prefers-color-scheme: light)", color: "#ffffff" }] };

const themeScript = `try{if(window.matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${ui.variable} ${read.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <PublicOnly><Header domains={DOMAINS.map(({ id, short, title, icon }) => ({ id, short, title, icon }))} /><StorageNotice /><Visits /></PublicOnly>
        <main id="main" tabIndex={-1} className="focus:outline-none">{children}</main>
        <PublicOnly><footer className="mt-24 border-t">
          <div className="mx-auto flex max-w-[90rem] flex-wrap justify-between gap-x-10 gap-y-4 px-4 py-8 text-sm text-soft sm:px-6">
            <p className="max-w-md">No account, and your progress stays on this device. The optional AI tutor sends only what you type to it, and only if you switch it on. We count visits without knowing who you are: <Link href="/privacy" className="underline underline-offset-4 hover:text-ink">what is counted</Link>.</p>
            <nav aria-label="Subjects" className="flex flex-wrap gap-x-5 gap-y-2">
              {DOMAINS.map((d) => <Link key={d.id} href={`/${d.id}`} className="hover:text-ink hover:underline">{d.title}</Link>)}
            </nav>
          </div>
        </footer></PublicOnly>
      </body>
    </html>
  );
}
