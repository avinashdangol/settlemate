import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";
import { GUIDES } from "@/content/guides";

const PUBLIC_PATHS = ["/", "/immigration", "/guides", "/about", "/pricing", "/contact", "/privacy", "/terms", "/disclaimer", "/login", "/register"];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    ...PUBLIC_PATHS.map((path) => ({
      url: siteUrl(path),
      lastModified: now,
      changeFrequency: path === "/" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "/" ? 1 : 0.6,
    })),
    ...GUIDES.map((g) => ({ url: siteUrl(`/guides/${g.slug}`), lastModified: new Date(`${g.reviewedOn}T00:00:00Z`), changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
