import { GUIDES, type Guide, type GuideSection } from "@/content/guides";

/**
 * Free answer mode: no AI provider. The question is matched against the
 * SettleMate guides and the best matching sections are returned word for word,
 * with a citation to the full guide. Nothing is invented, so every answer is
 * as accurate as the guides themselves.
 */

const STOPWORDS = new Set(
  "a an and are as at be been but by can could do does did for from get got have has how i if in into is it its me my need needs of on or our should so that the their them then there these they this to up us was we what when where which who why will with would you your about after before any also just like want one some more most much many very than too own same over under again only other such here".split(
    " ",
  ),
);

/** Everyday words people use, mapped to the words the guides use. */
const SYNONYMS: Record<string, string[]> = {
  doctor: ["gp", "poz", "health", "clinic"],
  gp: ["doctor", "poz", "clinic"],
  hospital: ["health", "emergency"],
  sick: ["health", "doctor", "gp"],
  insurance: ["nfz", "zus", "health"],
  address: ["zameldowanie", "registration", "register", "meldunek"],
  zameldowanie: ["address", "register", "registration"],
  meldunek: ["address", "register", "zameldowanie"],
  register: ["registration", "zameldowanie"],
  flat: ["housing", "rent", "apartment", "landlord"],
  apartment: ["housing", "rent", "flat", "landlord"],
  rent: ["housing", "rental", "landlord", "flat"],
  job: ["work", "employer", "employment", "contract"],
  work: ["job", "employer", "employment", "permit"],
  contract: ["umowa", "employment", "work"],
  visa: ["residence", "permit", "stay"],
  permit: ["residence", "karta", "pobytu", "work"],
  residence: ["permit", "karta", "pobytu", "temporary"],
  card: ["karta", "permit"],
  tax: ["pit", "taxes", "urząd", "skarbowy"],
  taxes: ["tax", "pit"],
  bank: ["banking", "account"],
  account: ["bank", "banking"],
  money: ["bank", "account", "payment"],
  company: ["business", "firm", "ceidg"],
  business: ["company", "ceidg", "self-employed"],
  polish: ["language", "learn"],
  language: ["polish", "course", "learn"],
  online: ["profil", "zaufany", "mobywatel", "trusted"],
  pesel: ["number", "pesel"],
};

function stem(word: string): string {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith("es") && !word.endsWith("ses")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/[\s-]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

/** The query's terms, each with a weight: words typed count fully, synonyms count half. */
export function queryTerms(question: string): Map<string, number> {
  const terms = new Map<string, number>();
  for (const w of words(question)) {
    terms.set(stem(w), 1);
    for (const s of SYNONYMS[w] ?? SYNONYMS[stem(w)] ?? []) {
      const k = stem(s);
      if (!terms.has(k)) terms.set(k, 0.5);
    }
  }
  return terms;
}

function sectionText(s: GuideSection): string {
  return [...(s.body ?? []), ...(s.steps ?? []), ...(s.bullets ?? []), s.note ?? ""].join(" ");
}

function countHits(text: string, terms: Map<string, number>): number {
  const bag = new Set(words(text).map(stem));
  let score = 0;
  for (const [t, w] of terms) if (bag.has(t)) score += w;
  return score;
}

export type SectionMatch = { guide: Guide; section: GuideSection; score: number };

/** Guide sections ranked by how well they match the question. */
export function searchGuides(question: string, limit = 3): SectionMatch[] {
  const terms = queryTerms(question);
  if (!terms.size) return [];
  const matches: SectionMatch[] = [];
  for (const guide of GUIDES) {
    const guideScore = countHits(`${guide.title} ${guide.summary}`, terms) * 2;
    for (const section of guide.sections) {
      const sectionScore = countHits(section.heading, terms) * 2 + countHits(sectionText(section), terms);
      if (sectionScore <= 0 && guideScore <= 0) continue;
      matches.push({ guide, section, score: guideScore + sectionScore });
    }
  }
  matches.sort((a, b) => b.score - a.score);
  const best = matches[0]?.score ?? 0;
  // Need at least one real word match, and drop weak results far below the best one.
  if (best < 1) return [];
  return matches.filter((m) => m.score >= best * 0.5).slice(0, limit);
}

function sectionMarkdown(s: GuideSection): string {
  const out: string[] = [];
  for (const p of s.body ?? []) out.push(p);
  if (s.steps?.length) out.push(s.steps.map((x, i) => `${i + 1}. ${x}`).join("\n"));
  if (s.bullets?.length) out.push(s.bullets.map((x) => `- ${x}`).join("\n"));
  if (s.note) out.push(`**Note:** ${s.note}`);
  return out.join("\n\n");
}

/** A complete answer built only from guide text, with citations to the guides used. */
export function answerFromGuides(question: string): string {
  const matches = searchGuides(question);
  if (!matches.length) {
    const starters = ["first-weeks-in-warsaw", "register-your-address", "get-a-pesel-number"].filter((slug) => GUIDES.some((g) => g.slug === slug));
    return [
      "I couldn't find that in the SettleMate guides yet. Try asking with different words, for example \"PESEL\", \"register address\", \"residence permit\" or \"find a doctor\".",
      "You can also browse every guide at [Explore Poland Guides](/guides). These are a good place to start:",
      starters.map((slug) => `- [[guide:${slug}]]`).join("\n"),
    ].join("\n\n");
  }

  const parts: string[] = ["Here's what the SettleMate guides say:"];
  const used: string[] = [];
  matches.forEach((m, i) => {
    parts.push(`### ${m.section.heading}`, sectionMarkdown(m.section));
    // Cite the guide once, after the last of its sections in a row.
    if (matches[i + 1]?.guide.slug !== m.guide.slug) parts.push(`From the guide [[guide:${m.guide.slug}]]`);
    if (!used.includes(m.guide.slug)) used.push(m.guide.slug);
  });
  const related = [...new Set(matches.flatMap((m) => m.guide.related ?? []))].filter((slug) => !used.includes(slug) && GUIDES.some((g) => g.slug === slug)).slice(0, 3);
  if (related.length) parts.push("Related guides:", related.map((slug) => `- [[guide:${slug}]]`).join("\n"));
  parts.push("Rules change and every case is different, so check the official source linked in the guide or ask the office handling your case.");
  return parts.join("\n\n");
}
