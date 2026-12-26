import type { Metadata } from "next";
import { Schibsted_Grotesk, Source_Serif_4 } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { Header } from "@/components/header";
import { card, LESSONS, LEVELS, PATHS } from "@/curriculum";
import { MapProvider } from "@/components/guide";
import { PLACES } from "@/curriculum/map";
import { labCards } from "@/curriculum/workshops";
import Link from "next/link";

const ui = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-ui" });
const read = Source_Serif_4({ subsets: ["latin"], variable: "--font-read" });

export const metadata: Metadata = {
  title: { default: "Nudge: learn how AI works by moving the parts", template: "%s · Nudge" },
  description: "Machine learning, deep learning and modern AI from first principles. Every lesson has a working model you can change, break and understand.",
};

const themeScript = `try{if(window.matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${ui.variable} ${read.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <MapProvider places={PLACES} paths={PATHS.map(({ id, title, goals }) => ({ id, title, goals }))}>
        <Header cards={[...LESSONS.map(card), ...labCards]} />
        <main id="main">{children}</main>
        <footer className="mt-24 border-t">
          <div className="mx-auto flex max-w-[90rem] flex-wrap justify-between gap-x-10 gap-y-4 px-4 py-8 text-sm text-soft sm:px-6">
            <p className="max-w-md">Everything runs in your browser. There is no account, and your progress stays on this device.</p>
            <nav aria-label="Levels" className="flex flex-wrap gap-x-5 gap-y-2">
              {LEVELS.map((l) => <Link key={l.id} href={`/level/${l.id}`} className="hover:text-ink hover:underline">{l.title}</Link>)}
            </nav>
          </div>
        </footer>
        </MapProvider>
      </body>
    </html>
  );
}
