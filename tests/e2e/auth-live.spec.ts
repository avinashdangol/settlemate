/**
 * Full sign-in flow against a real Supabase project. Skipped unless credentials are set:
 * NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
 * Creates a confirmed throwaway user with the admin API and deletes it afterwards.
 */
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

test.describe("live auth flow", () => {
  test.skip(!url || !serviceKey, "Supabase credentials not configured");

  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  const password = "Settle2026!";
  let userId: string | undefined;

  test.beforeAll(async () => {
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } });
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "E2E Tester" } });
    if (error) throw error;
    userId = data.user.id;
    // Skip onboarding for this flow; onboarding has its own journey test.
    await admin.from("profiles").update({ onboarding_completed_at: new Date().toISOString() }).eq("id", userId);
  });

  // Login is rate limited per IP and every test shares one IP; reset between tests.
  test.beforeEach(async () => {
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } });
    await admin.from("rate_limits").delete().like("key", "login:%");
  });

  test.afterAll(async () => {
    if (!userId) return;
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } });
    await admin.auth.admin.deleteUser(userId);
  });

  test("logs in, reaches the dashboard, and signs out", async ({ page }) => {
    await page.goto("/login?next=/dashboard");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome, E2E");

    await page.goto("/login");
    await expect(page).toHaveURL(/\/dashboard/); // signed-in users skip the login page

    await page.getByTestId("user-menu").click();
    await page.getByTestId("sign-out").click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("rejects a wrong password", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("wrong-password-1");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  });
});
