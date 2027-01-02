import type { MetadataRoute } from "next";
import { ownLessons, worlds } from "@/domains";
import { SITE } from "@/lib/site";
import { CAPSTONE_BRIEFS } from "@/lib/capstone";

/** Every public page, for search engines. Lessons appear once, at the address of the domain that teaches them. The admin pages, the counting endpoint and a learner's own progress are not public pages and stay out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: `${SITE}${path}`, changeFrequency: "monthly", priority });
  return [
    page("/", 1),
    page("/privacy", 0.3),
    page("/tutor", 0.6),
    ...worlds().flatMap((w) => {
      const at = `/${w.domain.id}`;
      return [
        page(at, 0.9),
        page(`${at}/courses`, 0.8),
        ...w.domain.courses.map((c) => page(`${at}/courses/${c.id}`, 0.8)),
        ...CAPSTONE_BRIEFS.filter((b) => b.domain === w.domain.id).map((b) => page(`${at}/courses/${b.course}/capstone`, 0.7)),
        ...ownLessons(w).map((e) => page(`${at}/learn/${e.lesson.slug}`, 0.7)),
        page(`${at}/labs`, 0.7),
        ...[...w.labs.keys()].map((lab) => page(`${at}/labs/${lab}`, 0.6)),
        page(`${at}/challenges`, 0.6),
        page(`${at}/projects`, 0.6),
        page(`${at}/paths`, 0.6),
        page(`${at}/map`, 0.6),
        page(`${at}/resources`, 0.6),
        page(`${at}/start`, 0.6),
      ];
    }),
  ];
}
