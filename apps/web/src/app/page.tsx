import Link from "next/link";
import { PublicHeader } from "@/components/public-header";
import { Verdict } from "@/components/rehearsal-report";
import { StartButton } from "@/components/start-button";
import { Button } from "@/components/ui/button";
import { SAMPLE } from "@/lib/sample";

const STEPS = [
  ["Write down the change", "An update, a new package, an edited setting. Add any command that has to keep working."],
  ["Run one line on the device", "It layers an empty scratch disk over your real system and makes the change there, for real, as root."],
  ["Read what would break", "Services, packages, settings and your own checks, compared before and after. Then the copy is deleted."],
];

export default function LandingPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="grid items-center gap-10 py-10 md:grid-cols-2 md:py-20">
          <div>
            <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-5xl">
              Find out what an update breaks before you run it
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Rehearse a change on a throwaway copy of your Raspberry Pi or Linux box. The copy lives on the device itself, and the real system stays as it was.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <StartButton />
              <Button asChild size="lg" variant="outline"><Link href="/sample">See a real report</Link></Button>
            </div>
          </div>
          <figure>
            <div className="rounded-t-xl border border-b-0 bg-card px-5 py-3 font-mono text-sm">$ {SAMPLE.change}</div>
            <Verdict report={SAMPLE.report} className="rounded-t-none" />
            <figcaption className="mt-3 text-sm text-muted-foreground">
              A routine clean-up. It would have removed a library that a sensor script still needed.
            </figcaption>
          </figure>
        </section>

        <section className="border-t py-12">
          <h2 className="text-2xl font-semibold tracking-tight">How a rehearsal goes</h2>
          <ol className="mt-6 grid gap-8 md:grid-cols-3">
            {STEPS.map(([title, text], i) => (
              <li key={title}>
                <div className="font-mono text-sm text-primary">{i + 1}</div>
                <h3 className="mt-1 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-10 border-t py-12 md:grid-cols-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">What a copy cannot tell you</h2>
            <p className="mt-3 text-muted-foreground">
              It has no GPIO pins, no attached sensors and no running services, and it cannot be booted. When a change touches the kernel, the boot files or a service restart, the report says so, so you know what is still a guess.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Who is in control</h2>
            <p className="mt-3 text-muted-foreground">
              You are. This website cannot reach your device. You start each rehearsal there yourself, and it asks before it begins. <a className="text-primary underline underline-offset-4" href="/rehearse.py">Read the program</a> first if you like: it is one Python file.
            </p>
          </div>
        </section>

        <section className="border-t pt-12">
          <h2 className="text-xl font-semibold tracking-tight">What you need</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            A device running Raspberry Pi OS, Debian or Ubuntu, with sudo, Python 3.9 or newer and about 1 GB free. Docker containers are not included in the copy.
          </p>
        </section>
      </main>
    </>
  );
}
