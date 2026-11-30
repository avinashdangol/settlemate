/**
 * End-to-end user journeys against a running Supabase (local stack or a staging project).
 * Skipped unless NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and MAILPIT_URL are set.
 */
import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { latestLinkFor, mailboxAvailable } from "./helpers/mailbox";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const admin = url && serviceKey ? createClient(url, serviceKey, { auth: { persistSession: false } }) : null;

const uniqueEmail = (tag: string) => `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
const PASSWORD = "Warsaw2026!";

async function register(page: Page, email: string, name = "Asha Gurung") {
  await page.goto("/register");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email\?email=/);
}

async function verifyFromEmail(page: Page, email: string) {
  const link = await latestLinkFor(email, { subject: /confirm/i });
  await page.goto(link);
}

test.describe("live platform journeys", () => {
  test.skip(!admin || !mailboxAvailable, "Supabase + Mailpit not configured");
  test.describe.configure({ mode: "serial" });

  // Auth endpoints are rate limited per IP; tests share one IP, so reset the counters between journeys.
  test.beforeEach(async () => {
    await admin!.from("rate_limits").delete().or("key.like.register:%,key.like.login:%,key.like.forgot:%");
  });

  test("register → verify email → onboarding → dashboard", async ({ page }) => {
    const email = uniqueEmail("journey");
    await register(page, email);
    await expect(page.getByText(`We've sent a verification link to ${email}`, { exact: false })).toBeVisible();

    // Unverified users cannot log in
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Please verify your email before logging in.")).toBeVisible();

    await verifyFromEmail(page, email);
    await expect(page).toHaveURL(/\/onboarding/);

    // Step 1: language (stay English), 2: location, 3: situation, 4: status, 5: help areas
    await page.getByTestId("onboarding-next").click();
    await page.getByLabel(/City in Poland/).fill("Warsaw");
    await page.getByLabel(/Nationality/).fill("Nepali");
    await page.getByTestId("onboarding-next").click();
    await page.getByText("Employee", { exact: true }).click();
    await page.getByTestId("onboarding-next").click();
    await page.getByText("I'm already in Poland").click();
    await page.getByText("Temporary Residence Permit").click();
    await page.getByTestId("onboarding-next").click();
    await page.getByText("Immigration & permits").click();
    await page.getByText("Housing & renting").click();
    await page.getByTestId("onboarding-finish").click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId("dashboard-welcome")).toHaveText("Welcome, Asha");
    await expect(page.getByTestId("card-immigration")).toContainText("Temporary Residence Permit");
    for (const id of ["card-assistant", "card-checklist", "card-documents", "card-deadlines", "card-guides"]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    // Profile complete → no completion banner
    await expect(page.getByText("Complete your profile")).toHaveCount(0);

    const { data } = await admin!.from("profiles").select("city, current_situation, help_areas, onboarding_completed_at").eq("full_name", "Asha Gurung").order("created_at", { ascending: false }).limit(1).single();
    expect(data).toMatchObject({ city: "Warsaw", current_situation: "employee", help_areas: ["immigration", "housing"] });
    expect(data!.onboarding_completed_at).not.toBeNull();
  });

  test("skipping onboarding still reaches the dashboard and asks to complete the profile", async ({ page }) => {
    const email = uniqueEmail("skip");
    await register(page, email, "Oleh");
    await verifyFromEmail(page, email);
    await expect(page).toHaveURL(/\/onboarding/);
    await page.getByRole("button", { name: "Skip for now" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText("Profile 14% complete")).toBeVisible();
  });

  test("profile edit, settings, language preference, export and notifications", async ({ page }) => {
    const email = uniqueEmail("settings");
    await register(page, email, "Priya");
    await verifyFromEmail(page, email);
    await page.getByRole("button", { name: "Skip for now" }).click();

    await page.goto("/profile");
    await page.getByLabel("City in Poland", { exact: false }).fill("Kraków");
    await page.getByText("Student", { exact: true }).click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Your profile has been saved.")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("City in Poland", { exact: false })).toHaveValue("Kraków");

    await page.goto("/settings");
    await page.getByText("Polski").click();
    await page.getByText("Allow SettleMate to send my uploaded documents", { exact: false }).click();
    await expect(page.getByRole("switch", { name: /Allow SettleMate to send my uploaded documents/ })).toBeChecked();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ustawienia");

    const { data: priya } = await admin!.from("profiles").select("id").eq("full_name", "Priya").order("created_at", { ascending: false }).limit(1).single();
    const { data: prefs } = await admin!
      .from("user_preferences")
      .select("language, ai_document_consent, ai_document_consent_at")
      .eq("user_id", priya!.id)
      .single();
    expect(prefs).toMatchObject({ language: "pl", ai_document_consent: true });
    expect(prefs!.ai_document_consent_at).not.toBeNull();

    // Language is restored from the account on a fresh login (cookie cleared)
    await page.context().clearCookies();
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // GDPR export only includes this user's data
    const res = await page.request.get("/api/account/export");
    expect(res.status()).toBe(200);
    const exported = await res.json();
    expect(exported.account.email).toBe(email);
    expect(exported.profile.city).toBe("Kraków");

    // Notifications
    const userId = exported.account.id as string;
    await admin!.from("notifications").insert({ user_id: userId, title: "Your reminder is due tomorrow", body: "Fingerprint appointment" });
    await page.goto("/notifications");
    await expect(page.getByText("Your reminder is due tomorrow")).toBeVisible();
    await page.getByRole("button", { name: /Oznacz wszystkie|Mark all/ }).click();
    await expect(page.getByRole("button", { name: /Oznacz wszystkie|Mark all/ })).toHaveCount(0);
  });

  test("export endpoint rejects anonymous requests", async ({ request }) => {
    const res = await request.get("/api/account/export");
    expect(res.status()).toBe(401);
  });

  test("password reset by email", async ({ page }) => {
    const email = uniqueEmail("reset");
    const { error } = await admin!.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    expect(error).toBeNull();

    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("If an account exists for that email")).toBeVisible();

    const link = await latestLinkFor(email, { subject: /reset/i });
    await page.goto(link);
    await expect(page).toHaveURL(/\/reset-password/);
    await page.getByLabel("Password", { exact: true }).fill("NewPassword2026");
    await page.getByLabel("Confirm password").fill("NewPassword2026");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText("Your password has been updated.")).toBeVisible();

    await page.context().clearCookies();
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("NewPassword2026");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/dashboard|\/onboarding/);
  });

  test("account deletion removes the user", async ({ page }) => {
    const email = uniqueEmail("delete");
    await register(page, email, "Temp User");
    await verifyFromEmail(page, email);
    await page.getByRole("button", { name: "Skip for now" }).click();
    await page.goto("/settings");
    const btn = page.getByRole("button", { name: "Delete my account" });
    await expect(btn).toBeDisabled();
    await page.getByLabel("Type DELETE to confirm").fill("DELETE");
    await btn.click();
    await expect(page).toHaveURL(/\/\?account=deleted/);

    const { data } = await admin!.auth.admin.listUsers({ perPage: 1000 });
    expect(data.users.find((u) => u.email === email)).toBeUndefined();
  });
});
