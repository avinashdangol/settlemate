import { expect, test } from "@playwright/test";

test.describe("Explore Poland guides (public)", () => {
  test("lists guides and filters by topic", async ({ page }) => {
    await page.goto("/guides");
    await expect(page.getByRole("heading", { level: 1, name: "Explore Poland Guides" })).toBeVisible();
    const cards = page.getByTestId("guide-card");
    expect(await cards.count()).toBeGreaterThanOrEqual(10);

    await page.getByRole("link", { name: "Health care", exact: true }).click();
    await expect(page).toHaveURL(/category=healthcare/);
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Health care basics");
  });

  test("a guide shows its steps, official sources with check dates, and a sign-in-to-save link", async ({ page }) => {
    await page.goto("/guides/register-your-address");
    await expect(page.getByTestId("guide-title")).toHaveText("Registering your address (zameldowanie)");
    await expect(page.getByText("4th day after you start living at the address", { exact: false })).toBeVisible();
    const sources = page.getByTestId("guide-sources");
    await expect(sources.getByRole("link", { name: /Register for permanent or temporary residence/ })).toHaveAttribute(
      "href",
      "https://gov.pl/web/gov/zamelduj-sie-na-pobyt-staly-dla-cudzoziemcow",
    );
    await expect(sources.getByText(/Link checked/).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in to save" })).toHaveAttribute("href", "/login?next=/guides/register-your-address");
    await expect(page.getByRole("link", { name: "Ask the assistant about this" })).toHaveAttribute("href", "/assistant?guide=register-your-address");
  });

  test("unknown guides are a 404", async ({ page }) => {
    const res = await page.goto("/guides/not-a-guide");
    expect(res?.status()).toBe(404);
  });

  test("other languages get a notice that guides are in English", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "sm_locale", value: "pl", url: baseURL! }]);
    await page.goto("/guides");
    await expect(page.getByRole("heading", { level: 1, name: "Przewodniki po Polsce" })).toBeVisible();
    await expect(page.getByTestId("guides-english-only")).toBeVisible();
  });

  test("guides are in the sitemap", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toContain("/guides/get-a-pesel-number");
  });

  test("the assistant requires sign-in", async ({ page }) => {
    await page.goto("/assistant");
    await expect(page).toHaveURL(/\/login\?next=%2Fassistant/);
  });
});
