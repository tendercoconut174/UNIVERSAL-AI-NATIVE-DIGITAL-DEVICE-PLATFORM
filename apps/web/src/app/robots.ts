import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** The lessons are for everybody; the admin pages and the counting endpoint are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/account"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
