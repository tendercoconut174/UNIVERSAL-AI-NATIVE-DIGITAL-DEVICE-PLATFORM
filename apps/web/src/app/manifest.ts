import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nudge",
    short_name: "Nudge",
    description: "Learn how technology works by moving the parts.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#10231f",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
