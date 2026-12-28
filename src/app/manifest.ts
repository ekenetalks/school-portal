import type { MetadataRoute } from "next";

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function safeHex(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export default function manifest(): MetadataRoute.Manifest {
  const schoolName =
    (process.env.NEXT_PUBLIC_SCHOOL_NAME ?? "School Portal").trim() ||
    "School Portal";

  const shortName =
    schoolName.length > 12 ? schoolName.slice(0, 12).trim() : schoolName;

  const themeColor = safeHex(process.env.NEXT_PUBLIC_BRAND_950, "#03045E");
  const backgroundColor = safeHex(process.env.NEXT_PUBLIC_BRAND_100, "#CAF0F8");

  return {
    name: schoolName,
    short_name: shortName,
    description: `Student, parent, teacher, and administrator portal for ${schoolName}.`,
    start_url: "/portal",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: backgroundColor,
    theme_color: themeColor,
    categories: ["education"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
