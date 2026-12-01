import { describe, expect, it } from "vitest";
import { GUIDES, GUIDE_CATEGORIES, OFFICIAL_URLS, getGuide } from "@/content/guides";
import { extractCitations, isAllowedLink } from "@/lib/ai/citations";
import { buildRequestContext, buildStablePrompt, titleFromMessage } from "@/lib/ai/prompt";
import { containsPeselLikeNumber } from "@/lib/ai/sensitive";
import { messages } from "@/lib/i18n/messages";
import { locales } from "@/lib/i18n/config";

describe("guides content", () => {
  it("has unique slugs in the saved_guides format", () => {
    const slugs = GUIDES.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  it("only links related guides that exist, and uses known categories", () => {
    for (const g of GUIDES) {
      expect(GUIDE_CATEGORIES).toContain(g.category);
      for (const r of g.related ?? []) expect(getGuide(r), `${g.slug} → ${r}`).toBeDefined();
      expect(g.sections.length).toBeGreaterThan(0);
      expect(g.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it("cites only official https sources with a check date", () => {
    for (const g of GUIDES) {
      for (const s of g.sources) {
        expect(s.url).toMatch(/^https:\/\/(www\.)?([a-z0-9-]+\.)*gov\.pl(\/|$)|^https:\/\/(www\.)?(zus|nfz\.gov|biznes\.gov|mobywatel\.gov)\.pl/);
        expect(s.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });
  it("is translated: every category and assistant string exists in every language", () => {
    for (const locale of locales) {
      const m = messages[locale];
      for (const c of GUIDE_CATEGORIES) expect(m.guides.categories[c], `${locale} ${c}`).toBeTruthy();
      expect(m.assistant.suggestions.length).toBe(4);
      for (const [k, v] of Object.entries(m.assistant.errors)) expect(v, `${locale} ${k}`).toBeTruthy();
    }
  });
});

describe("assistant safety", () => {
  it("rejects messages with a PESEL-like number", () => {
    expect(containsPeselLikeNumber("my pesel is 90010112345")).toBe(true);
    expect(containsPeselLikeNumber("900 101 123 45")).toBe(true); // grouped with spaces
    expect(containsPeselLikeNumber("9-0-0-1-0-1-1-2-3-4-5")).toBe(true);
    expect(containsPeselLikeNumber("It costs 17 zł and takes 4 days")).toBe(false);
    expect(containsPeselLikeNumber("call 112")).toBe(false);
    expect(containsPeselLikeNumber("office phone +48 22 123 45 67")).toBe(false);
    expect(containsPeselLikeNumber("order 123456789012")).toBe(false); // 12 digits
  });
  it("keeps only citations of real guides, once each", () => {
    const sources = extractCitations("A [[guide:get-a-pesel-number]] b [[guide:made-up]] c [[guide:get-a-pesel-number]] [[guide:register-your-address]]");
    expect(sources.map((s) => s.slug)).toEqual(["get-a-pesel-number", "register-your-address"]);
    expect(sources[0]).toMatchObject({ kind: "guide", url: "/guides/get-a-pesel-number" });
  });
  it("only allows links to SettleMate pages and the official sources the guides cite", () => {
    const official = [...OFFICIAL_URLS][0]!;
    expect(isAllowedLink(official)).toBe(true);
    expect(isAllowedLink("/guides/get-a-pesel-number")).toBe(true);
    expect(isAllowedLink("https://example.com/fake-office")).toBe(false);
    expect(isAllowedLink("https://www.gov.pl/web/made-up-page")).toBe(false);
    expect(isAllowedLink("//evil.example")).toBe(false);
  });
});

describe("assistant prompt", () => {
  it("contains every guide and its official sources, and is stable between requests (cacheable)", () => {
    const a = buildStablePrompt();
    expect(a).toBe(buildStablePrompt());
    for (const g of GUIDES) expect(a).toContain(`<guide slug="${g.slug}"`);
    for (const url of OFFICIAL_URLS) expect(a).toContain(url);
    expect(a).toMatch(/Never make up or guess a URL/);
    expect(a).toMatch(/passport numbers, PESEL numbers/);
  });
  it("asks for the user's language and includes retrieved articles", () => {
    expect(buildRequestContext("uk")).toContain("Reply in Ukrainian");
    expect(buildRequestContext("ne")).toContain("Reply in Nepali");
    const ctx = buildRequestContext("pl", [{ title: 'A "quoted" title', body: "Body text", url: "/immigration/x" }]);
    expect(ctx).toContain("Reply in Polish");
    expect(ctx).toContain(`<article title="A 'quoted' title" url="/immigration/x">`);
  });
  it("makes short conversation titles", () => {
    expect(titleFromMessage("  How do   I get PESEL? ")).toBe("How do I get PESEL?");
    const long = titleFromMessage("x".repeat(200));
    expect(long.length).toBeLessThanOrEqual(80);
    expect(long.endsWith("…")).toBe(true);
  });
});
