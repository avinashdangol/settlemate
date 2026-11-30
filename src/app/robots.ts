import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";
import { PROTECTED_PREFIXES } from "@/config/routes";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...PROTECTED_PREFIXES, "/api/", "/auth/", "/reset-password", "/verify-email"] }],
    sitemap: siteUrl("/sitemap.xml"),
  };
}
