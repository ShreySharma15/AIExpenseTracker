import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stash", short_name: "Stash", start_url: "/", scope: "/",
    display: "standalone", background_color: "#f5f7fb", theme_color: "#08336f",
    icons: [...[192, 512].map(size => ({ src: `/stash-icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose: "any" as const })),
      ...[192, 512].map(size => ({ src: `/stash-maskable-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose: "maskable" as const })),
      { src: "/stash-monochrome.svg", sizes: "any", type: "image/svg+xml", purpose: "monochrome" }],
  };
}
