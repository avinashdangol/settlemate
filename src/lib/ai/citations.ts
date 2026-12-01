import { getGuide, OFFICIAL_URLS } from "@/content/guides";

/** The assistant cites guides with markers like [[guide:get-a-pesel-number]]. */
export const CITATION_RE = /\[\[guide:([a-z0-9-]+)\]\]/g;

export type StoredSource = { kind: "guide"; slug: string; title: string; url: string };

/** Sources cited in an answer, in order of first mention. Unknown slugs are dropped, never invented. */
export function extractCitations(text: string): StoredSource[] {
  const seen = new Set<string>();
  const out: StoredSource[] = [];
  for (const match of text.matchAll(CITATION_RE)) {
    const slug = match[1]!;
    const guide = getGuide(slug);
    if (!guide || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ kind: "guide", slug, title: guide.title, url: `/guides/${slug}` });
  }
  return out;
}

/** Links the assistant may show as clickable: SettleMate pages and the official sources our guides cite. */
export function isAllowedLink(url: string): boolean {
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  return OFFICIAL_URLS.has(url) || OFFICIAL_URLS.has(url.replace(/[).,;]+$/, ""));
}
