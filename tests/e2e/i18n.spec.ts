import { expect, test } from "@playwright/test";

const cases = [
  { locale: "pl", name: "Polski", h1: "Zaczynasz życie w Polsce? Pomożemy Ci." },
  { locale: "uk", name: "Українська", h1: "Починаєте життя в Польщі? Ми вам допоможемо." },
  { locale: "hi", name: "हिन्दी", h1: "पोलैंड में नई ज़िंदगी शुरू कर रहे हैं? हम आपके साथ हैं।" },
  { locale: "ne", name: "नेपाली", h1: "पोल्यान्डमा नयाँ जीवन सुरु गर्दै हुनुहुन्छ? हामी तपाईंसँग छौं।" },
];

test.describe("language selection", () => {
  test("defaults to English", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  for (const c of cases) {
    test(`switches to ${c.locale} from the navigation and remembers it`, async ({ page }) => {
      await page.goto("/");
      await page.getByTestId("language-switcher").first().click();
      await page.getByTestId(`locale-${c.locale}`).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(c.h1);
      await expect(page.locator("html")).toHaveAttribute("lang", c.locale);

      await page.goto("/login");
      await expect(page.locator("html")).toHaveAttribute("lang", c.locale);
    });
  }
});
