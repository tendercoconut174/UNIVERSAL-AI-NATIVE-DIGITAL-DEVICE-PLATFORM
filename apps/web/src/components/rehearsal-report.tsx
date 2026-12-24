import { ArrowRight, Check, CircleCheck, CircleX, TriangleAlert, X } from "lucide-react";
import type { CommandRun, RehearsalReport } from "@/lib/types";
import { cn } from "@/lib/utils";

const VERDICT = {
  passed: { title: "It works on the copy", icon: CircleCheck, tone: "text-success", box: "border-success/40 bg-success/10" },
  caution: { title: "It works on the copy, but read this first", icon: TriangleAlert, tone: "text-warning", box: "border-warning/50 bg-warning/10" },
  failed: { title: "This would break something", icon: CircleX, tone: "text-destructive", box: "border-destructive/40 bg-destructive/10" },
};

export function Verdict({ report, className }: { report: RehearsalReport; className?: string }) {
  const v = VERDICT[report.result];
  return (
    <div className={cn("rounded-xl border p-5", v.box, className)}>
      <div className="flex items-center gap-2.5">
        <v.icon className={cn("size-6 shrink-0", v.tone)} />
        <h2 className="text-lg font-semibold">{v.title}</h2>
      </div>
      {report.problems.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm">
          {report.problems.map((p, i) => <li key={i} className="[overflow-wrap:anywhere]">{p}</li>)}
        </ul>
      )}
      {report.result === "caution" && <Cautions items={report.cautions} />}
      <p className="mt-3 text-sm text-muted-foreground">The real device was not changed.</p>
    </div>
  );
}

function Cautions({ items }: { items: string[] }) {
  return <ul className="mt-3 space-y-2 text-sm">{items.map((c, i) => <li key={i} className="[overflow-wrap:anywhere]">{c}</li>)}</ul>;
}

export function ReportDetails({ report }: { report: RehearsalReport }) {
  const { files, packages } = report;
  const changedFiles = files.added + files.changed + files.removed;
  return (
    <div className="space-y-8">
      {report.result === "failed" && report.cautions.length > 0 && (
        <Section title="Also worth knowing"><Cautions items={report.cautions} /></Section>
      )}

      <Section title="Before and after">
        <ul className="divide-y rounded-xl border bg-card">
          {report.checks.map((c, i) => (
            <li key={i} className="px-4 py-3">
              <div className="flex items-center justify-between gap-4">
                <span className={cn("min-w-0 text-sm [overflow-wrap:anywhere]", !c.auto && "font-mono text-xs")}>{c.name}</span>
                <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                  <Outcome run={c.before} when="before" /> <ArrowRight className="size-3.5" /> <Outcome run={c.after} when="after" />
                </span>
              </div>
              {c.after.code !== 0 && c.after.output && <Output text={c.after.output} />}
            </li>
          ))}
          <li className="px-4 py-3 text-sm">
            {report.services_checked === 0
              ? "No services that start with the device were found."
              : `Looked at ${report.services_checked} service${report.services_checked === 1 ? "" : "s"} that start${report.services_checked === 1 ? "s" : ""} with the device: is the program there, does it have its libraries, and are its Python imports installed? They are not started in the copy.`}
          </li>
        </ul>
      </Section>

      <Section title={`${packages.length} package${packages.length === 1 ? "" : "s"} would change`}>
        {packages.length > 0 && (
          <Folded open={packages.length <= 8} label="Show packages">
            <ul className="divide-y">
              {packages.map((p) => (
                <li key={p.name} className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-2 text-sm">
                  <span className="font-medium [overflow-wrap:anywhere]">{p.name}</span>
                  <span className="font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">
                    {p.before === null ? `new, ${p.after}` : p.after === null ? "removed" : `${p.before} → ${p.after}`}
                  </span>
                </li>
              ))}
            </ul>
          </Folded>
        )}
      </Section>

      <Section title={`${changedFiles} file${changedFiles === 1 ? "" : "s"} would change`}>
        {files.listed.length > 0 && (
          <Folded open={files.listed.length <= 8} label="Show settings and personal files">
            <ul className="divide-y">
              {files.listed.map((f) => (
                <li key={f.path} className="flex items-baseline justify-between gap-4 px-4 py-2">
                  <span className="min-w-0 font-mono text-xs [overflow-wrap:anywhere]">{f.path}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{f.kind}</span>
                </li>
              ))}
            </ul>
            {files.more > 0 && <p className="border-t px-4 py-2 text-xs text-muted-foreground">and {files.more} more</p>}
          </Folded>
        )}
        {changedFiles > 0 && files.listed.length === 0 && (
          <p className="text-sm text-muted-foreground">All of them belong to the system. None are settings or files of yours.</p>
        )}
      </Section>

      <Section title="What the change printed">
        <Folded label="Show output"><Output text={report.change.output || "(nothing)"} flat /></Folded>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Folded({ label, open, children }: { label: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="overflow-hidden rounded-xl border bg-card">
      <summary className="cursor-pointer px-4 py-3 text-sm text-muted-foreground hover:text-foreground">{label}</summary>
      <div className="border-t">{children}</div>
    </details>
  );
}

function Outcome({ run, when }: { run: CommandRun; when: string }) {
  const ok = run.code === 0;
  const Icon = ok ? Check : X;
  return <Icon role="img" aria-label={`${ok ? "worked" : "failed"} ${when}`} className={cn("size-4", ok ? "text-success" : "text-destructive")} />;
}

function Output({ text, flat }: { text: string; flat?: boolean }) {
  return (
    <pre className={cn("max-h-72 overflow-auto p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]", !flat && "mt-2 rounded-md bg-muted")}>{text}</pre>
  );
}
