import type { NextConfig } from "next";

/** Addresses from before there were several subjects. All of them belonged to AI. */
const MOVED = [["/learn/:slug", "/learn/:slug"], ["/level/:id", "/courses/:id"], ["/map", "/map"], ["/paths", "/paths"], ["/start", "/start"], ["/labs", "/labs"], ["/labs/:lab", "/labs/:lab"], ["/challenges", "/challenges"], ["/resources", "/resources"], ["/playground", "/labs/playground"], ["/playground/workbench", "/labs/workbench"]];

const nextConfig: NextConfig = {
  redirects: async () => MOVED.map(([source, to]) => ({ source, destination: `/ai${to}`, permanent: true })),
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
