import type { NextConfig } from "next";

/** Addresses from before there were several subjects. All of them belonged to AI. */
const MOVED = [["/learn/:slug", "/learn/:slug"], ["/level/:id", "/courses/:id"], ["/map", "/map"], ["/paths", "/paths"], ["/start", "/start"], ["/labs", "/labs"], ["/labs/:lab", "/labs/:lab"], ["/challenges", "/challenges"], ["/resources", "/resources"], ["/playground", "/labs/playground"], ["/playground/workbench", "/labs/workbench"]];

const nextConfig: NextConfig = {
  redirects: async () => MOVED.map(([source, to]) => ({ source, destination: `/ai${to}`, permanent: true })),
  headers: async () => [{ source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }] }, { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Content-Type", value: "application/javascript; charset=utf-8" }] }, { source: "/admin/:path*", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'" }, { key: "Referrer-Policy", value: "same-origin" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
