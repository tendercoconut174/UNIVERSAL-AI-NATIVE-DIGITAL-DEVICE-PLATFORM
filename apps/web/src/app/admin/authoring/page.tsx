import type { Metadata } from "next";
import { Authoring, type Catalogue } from "@/components/admin/authoring";
import { Shell } from "@/components/admin/shell";
import { DOMAINS } from "@/domains";
import { requireAdmin } from "@/server/admin";
import { tutorEnabled } from "@/server/tutor";

export const metadata: Metadata = { title: "Authoring copilot" };

/**
 * Drafting new lessons with the model, behind the dashboard login.
 * The copilot proposes; the author reviews, exports to a branch, runs
 * the integrity suite and merges by pull request. Nothing here can
 * publish, and the learner site never sees this page.
 */
export default async function AuthoringPage() {
  await requireAdmin();
  const catalogue: Catalogue[] = DOMAINS.map((d) => ({
    domain: d.id, title: d.title,
    courses: d.courses.map((c) => ({
      id: c.id, title: c.title,
      chapters: [...new Set(c.lessons.map((l) => l.chapter).filter((x): x is string => !!x))],
      lessons: c.lessons.map((l) => ({ slug: l.slug, title: l.title })),
    })),
  }));
  return (
    <Shell>
      <h1 className="text-3xl font-bold tracking-tight">Authoring copilot</h1>
      <p className="mt-2 max-w-prose text-soft">
        Draft a lesson in house format — content, bench, experiments, quiz, glossary, connections —
        then review it like any other contribution. The draft is machine-checked against the same
        rules the integrity suite enforces, and exported as patch text for a branch. It is never
        written to the site from here.
      </p>
      <div className="mt-6">
        <Authoring catalogue={catalogue} enabled={tutorEnabled()} />
      </div>
    </Shell>
  );
}
