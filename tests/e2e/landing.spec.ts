import { expect, test } from "@playwright/test";

test.describe("public landing page", () => {
  test("renders every section with working calls to action", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Starting a life in Poland? We've got you covered.");
    await expect(page.getByText("Your AI-powered guide to immigration, work, housing and everyday life in Poland.")).toBeVisible();

    const services = page.locator("#services li");
    await expect(services).toHaveCount(9);
    await expect(page.locator("#how-it-works ol > li")).toHaveCount(4);
    await expect(page.locator("#languages li")).toHaveCount(5);
    await expect(page.getByTestId("plan-free")).toBeVisible();
    await expect(page.getByTestId("plan-plus")).toContainText("Not available yet");

    await page.getByRole("link", { name: "Get Started — It's Free" }).click();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("FAQ answers expand", async ({ page }) => {
    await page.goto("/");
    const q = page.getByRole("button", { name: "Is SettleMate legal advice?" });
    await q.click();
    await expect(page.getByText(/It is not a law firm and not a government service/)).toBeVisible();
  });

  test("footer links all resolve", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page.locator("footer a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
    expect(hrefs.length).toBeGreaterThanOrEqual(8);
    for (const href of new Set(hrefs.map((h) => h.split("#")[0] || "/"))) {
      const res = await request.get(href);
      expect(res.status(), href).toBe(200);
    }
  });

  test("has no horizontal scroll", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("exposes SEO metadata, robots and sitemap", async ({ page, request }) => {
    await page.goto("/");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /SettleMate/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /foreigners in Poland/);
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /dashboard");
    expect(robots).toContain("Disallow: /admin");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/privacy");
    expect(sitemap).not.toContain("/dashboard");
  });
});
