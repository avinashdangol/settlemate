import { GUIDES } from "./guides";
import { GUIDE_CATEGORIES, type Guide, type GuideCategory } from "./types";

export { GUIDES, GUIDE_CATEGORIES };
export type { Guide, GuideCategory };
export type { GuideSection, GuideSource } from "./types";

const BY_SLUG = new Map(GUIDES.map((g) => [g.slug, g]));

export const getGuide = (slug: string): Guide | undefined => BY_SLUG.get(slug);

export const guidesInCategory = (category: GuideCategory) => GUIDES.filter((g) => g.category === category);

export const isGuideCategory = (v: unknown): v is GuideCategory => typeof v === "string" && (GUIDE_CATEGORIES as readonly string[]).includes(v);

/** Every external URL the guides cite. The assistant may only link to these. */
export const OFFICIAL_URLS: ReadonlySet<string> = new Set(GUIDES.flatMap((g) => g.sources.map((s) => s.url)));

/** A guide as plain text: used for the assistant's reference library. */
export function guideToText(g: Guide): string {
  const lines = [`# ${g.title}`, g.summary];
  for (const s of g.sections) {
    lines.push(`## ${s.heading}`);
    for (const p of s.body ?? []) lines.push(p);
    (s.steps ?? []).forEach((step, i) => lines.push(`${i + 1}. ${step}`));
    for (const b of s.bullets ?? []) lines.push(`- ${b}`);
    if (s.note) lines.push(`Note: ${s.note}`);
  }
  if (g.sources.length) {
    lines.push("Official sources:");
    for (const src of g.sources) lines.push(`- ${src.name} (${src.publisher}): ${src.url}`);
  }
  return lines.join("\n");
}
