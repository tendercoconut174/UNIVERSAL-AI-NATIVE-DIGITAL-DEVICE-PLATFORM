import type { Metadata } from "next";
import { PublicHeader } from "@/components/public-header";
import { ReportDetails, Verdict } from "@/components/rehearsal-report";
import { StartButton } from "@/components/start-button";
import { SAMPLE } from "@/lib/sample";

export const metadata: Metadata = { title: "A real report · Rehearse" };

export default function SamplePage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-3xl px-5 pt-6 pb-20">
        <h1 className="text-2xl font-semibold tracking-tight">{SAMPLE.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Recorded on an {SAMPLE.device.os} test machine that we set up with a small garden sensor service. The report is unedited.
        </p>
        <pre className="my-5 rounded-lg border bg-muted/60 p-3 font-mono text-sm">{SAMPLE.change}</pre>
        <Verdict report={SAMPLE.report} className="mb-8" />
        <ReportDetails report={SAMPLE.report} />
        <div className="mt-10"><StartButton /></div>
      </main>
    </>
  );
}
