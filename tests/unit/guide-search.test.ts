import { describe, expect, it } from "vitest";
import { answerFromGuides, searchGuides } from "@/lib/ai/guide-search";
import { extractCitations } from "@/lib/ai/citations";

describe("guide search (free assistant mode)", () => {
  it("finds the PESEL guide for a PESEL question", () => {
    const top = searchGuides("How do I get a PESEL number?")[0];
    expect(top?.guide.slug).toBe("get-a-pesel-number");
  });

  it("finds address registration from everyday words", () => {
    const slugs = searchGuides("What do I need to register my address in Warsaw?").map((m) => m.guide.slug);
    expect(slugs).toContain("register-your-address");
  });

  it("maps 'doctor' to the health care guide", () => {
    const slugs = searchGuides("How do I find a family doctor?").map((m) => m.guide.slug);
    expect(slugs.some((s) => s.includes("health"))).toBe(true);
  });

  it("answers with guide text and real citations only", () => {
    const answer = answerFromGuides("How do I get a PESEL number?");
    const cited = extractCitations(answer).map((c) => c.slug);
    expect(cited).toContain("get-a-pesel-number");
    expect(answer).toContain("### ");
  });

  it("says so honestly when nothing matches", () => {
    const answer = answerFromGuides("xyzzy plugh");
    expect(answer).toMatch(/couldn't find/);
    expect(searchGuides("xyzzy plugh")).toEqual([]);
  });
});
