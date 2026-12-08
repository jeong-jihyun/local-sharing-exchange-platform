import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "초록이웃 — 우리 동네 나눔·교환", short_name: "초록이웃", start_url: "/", display: "standalone",
    background_color: "#F7F8F5", theme_color: "#236B58", lang: "ko",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
