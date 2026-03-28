import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FairShare",
    short_name: "FairShare",
    description: "Split expenses, track balances, and stay in sync.",
    start_url: "/",
    display: "standalone",
    background_color: "#141117",
    theme_color: "#ec8bb0",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
