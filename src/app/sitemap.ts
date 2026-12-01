import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

const PUBLIC_PATHS = ["/", "/immigration", "/about", "/pricing", "/contact", "/privacy", "/terms", "/disclaimer", "/login", "/register"];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return PUBLIC_PATHS.map((path) => ({
    url: siteUrl(path),
    lastModified: now,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));
}
