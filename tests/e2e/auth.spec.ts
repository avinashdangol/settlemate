import { expect, test } from "@playwright/test";

const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

test.describe("protected routes", () => {
  for (const path of ["/dashboard", "/onboarding", "/documents", "/assistant", "/admin", "/settings"]) {
    test(`${path} redirects anonymous visitors to login`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/\//g, "%2F")}`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome back");
    });
  }

  test("auth pages are not indexed", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

test.describe("registration form", () => {
  test("shows field errors for invalid input", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Asha");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password").fill("short");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await expect(page.getByText("Password must be at least 8 characters.")).toBeVisible();
    await expect(page.getByText("You need to accept the terms to continue.")).toBeVisible();
    // keeps what the user typed
    await expect(page.getByLabel("Full name")).toHaveValue("Asha");
  });

  test("weak password is rejected", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Asha");
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByLabel("Password").fill("onlyletters");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Password must contain at least one letter and one number.")).toBeVisible();
  });

});

test.describe("without Supabase credentials", () => {
  test.skip(supabaseConfigured, "only meaningful without credentials");
  test("explains clearly when auth is not connected", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByTestId("auth-setup-notice")).toBeVisible();
  });
});

test.describe("login and password reset forms", () => {
  test("login requires a valid email", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("nope");
    await page.getByLabel("Password").fill("whatever1");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  });

  test("forgot password validates and links back to login", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill("bad");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await page.getByRole("link", { name: "Back to log in" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("reset password without a valid link shows a helpful error", async ({ page }) => {
    await page.goto("/reset-password");
    await expect(page.getByText("This reset link is invalid or has expired. Please request a new one.")).toBeVisible();
  });

  test("verify email page shows the address and a resend form", async ({ page }) => {
    await page.goto("/verify-email?email=asha%40example.com");
    await expect(page.getByText("We've sent a verification link to asha@example.com.", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveValue("asha@example.com");
  });
});
