/**
 * Phase 3 journeys (immigration tracker, checklists, reminders, documents, plan)
 * against a running Supabase with Auth, PostgREST and Storage.
 * Skipped unless NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.
 */
import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const admin = url && serviceKey ? createClient(url, serviceKey, { auth: { persistSession: false } }) : null;
const PASSWORD = "Warsaw2026!";

/** A verified, onboarded user created directly through the Auth admin API. */
async function createUser(tag: string) {
  const email = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  const { data, error } = await admin!.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: "Ola Test" } });
  if (error || !data.user) throw error ?? new Error("no user");
  await admin!.from("profiles").update({ onboarding_completed_at: new Date().toISOString(), city: "Warsaw" }).eq("id", data.user.id);
  return { email, id: data.user.id };
}

async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

test.describe("immigration module (live)", () => {
  test.skip(!admin, "Supabase not configured");

  test.beforeEach(async () => {
    await admin!.from("rate_limits").delete().or("key.like.login:%,key.like.write:%,key.like.upload:%,key.like.doc-open:%");
  });

  test("signed-out visitors see the public hub but not the tracker", async ({ page }) => {
    await page.goto("/immigration");
    await expect(page.getByRole("heading", { name: "Immigration in Poland" })).toBeVisible();
    await expect(page.getByTestId("articles-empty")).toBeVisible();
    await page.goto("/immigration/tracker");
    await expect(page).toHaveURL(/\/login\?next=%2Fimmigration%2Ftracker/);
  });

  test("track an application: create, update stage with a note, edit, archive, delete", async ({ page }) => {
    const u = await createUser("tracker");
    await login(page, u.email);
    await page.goto("/immigration/tracker");
    await expect(page.getByText("No applications yet")).toBeVisible();

    await page.getByTestId("new-case").click();
    // Validation: application type is required, and input is kept after the error.
    await page.getByLabel("Office name").fill("Foreigners department");
    await page.getByTestId("case-save").click();
    await expect(page.getByText("This field is required.")).toBeVisible();
    await expect(page.getByLabel("Office name")).toHaveValue("Foreigners department");

    await page.getByLabel("Application type").selectOption("temporary_residence");
    await page.getByLabel("Name (optional)").fill("My TRC 2026");
    await page.getByLabel("Date submitted").fill("2026-10-15");
    await page.getByLabel("Current stage").selectOption("application_submitted");
    await page.getByTestId("case-save").click();

    await expect(page).toHaveURL(/\/immigration\/tracker\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId("case-title")).toHaveText("My TRC 2026");
    await expect(page.getByTestId("case-current-stage")).toHaveText("Application submitted");
    await expect(page.getByText("Mazowieckie")).toBeVisible();

    // Stage update with a note goes into the history.
    await page.getByTestId("stage-select").selectOption("additional_documents_requested");
    await page.getByLabel("Note (optional)").fill("Asked for proof of insurance");
    await page.getByTestId("stage-save").click();
    await expect(page.getByText("Update saved.")).toBeVisible();
    await expect(page.getByTestId("case-current-stage")).toHaveText("Additional documents requested");
    const history = page.getByTestId("case-history");
    await expect(history).toContainText("Asked for proof of insurance");
    await expect(history.locator("li")).toHaveCount(2);

    // Edit
    await page.getByTestId("case-edit").click();
    await page.getByLabel("Case reference").fill("WSC-II-S.6151.12345.2026");
    await page.getByTestId("case-save").click();
    await expect(page.getByText("WSC-II-S.6151.12345.2026")).toBeVisible();

    // Dashboard shows the translated stage, not the raw key.
    await page.goto("/dashboard");
    await expect(page.getByTestId("case-stage")).toHaveText("Additional documents requested");

    // Archive, then delete.
    await page.goto("/immigration/tracker");
    await page.getByTestId("case-card").first().click();
    await page.getByRole("button", { name: "Archive" }).click();
    await expect(page.getByText("Archived")).toBeVisible();
    await page.getByTestId("case-delete").click();
    await page.getByTestId("case-delete-confirm").click();
    await expect(page).toHaveURL(/\/immigration\/tracker$/);
    await expect(page.getByText("No applications yet")).toBeVisible();
  });

  test("checklist from a suggested template: toggle, add, attach notes, delete", async ({ page }) => {
    const u = await createUser("checklist");
    await login(page, u.email);
    await page.goto("/immigration/tracker");
    await page.getByLabel("Checklist name").fill("TRC documents");
    await page.getByLabel("Start from").selectOption("residence_application");
    await page.getByTestId("checklist-create").click();

    await expect(page).toHaveURL(/\/checklists\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId("checklist-item")).toHaveCount(8);
    await expect(page.getByText("0 of 8 done")).toBeVisible();
    // Suggestions are labelled as such, never as legal requirements.
    await expect(page.getByText("Suggestion", { exact: true })).toHaveCount(8);
    await expect(page.getByText("Legal requirement", { exact: true })).toHaveCount(0);

    await page.getByRole("checkbox", { name: /Valid passport/ }).click();
    await expect(page.getByText("1 of 8 done")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Mark as not done: Valid passport/ })).toHaveAttribute("aria-checked", "true");

    await page.getByPlaceholder("e.g. Translated birth certificate").fill("Sworn translation of birth certificate");
    await page.getByRole("button", { name: "Add item" }).click();
    await expect(page.getByTestId("checklist-item")).toHaveCount(9);

    const row = page.getByTestId("checklist-item").filter({ hasText: "Sworn translation" });
    await row.getByRole("button", { name: "Details" }).click();
    await row.getByLabel("Notes").fill("Ask the translator on Marszałkowska");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByText("Ask the translator on Marszałkowska")).toBeVisible();

    await row.getByRole("button", { name: "Details" }).click();
    await row.getByRole("button", { name: "Delete item" }).click();
    await row.getByRole("button", { name: "Delete item" }).click();
    await expect(page.getByTestId("checklist-item")).toHaveCount(8);
  });

  test("reminders: add, see on the dashboard, complete", async ({ page }) => {
    const u = await createUser("reminder");
    await login(page, u.email);
    await page.goto("/reminders");
    await expect(page.getByText("No reminders yet")).toBeVisible();
    await page.getByLabel("Title", { exact: true }).fill("Fingerprint appointment");
    await page.getByLabel("Date and time").fill("2027-01-15T10:30");
    await page.getByTestId("reminder-save").click();
    await expect(page.getByText("Reminder saved.")).toBeVisible();
    const reminder = page.getByTestId("reminder").filter({ hasText: "Fingerprint appointment" });
    await expect(reminder).toContainText("10:30");

    const { data } = await admin!.from("reminders").select("due_at").eq("user_id", u.id).single();
    expect(data!.due_at).toMatch(/^2027-01-15T09:30:00/); // stored as UTC, entered as Warsaw time

    await page.goto("/dashboard");
    await expect(page.getByTestId("card-deadlines")).toContainText("Fingerprint appointment");

    await page.goto("/reminders");
    await reminder.getByTestId("reminder-toggle").click();
    await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
    await expect(page.getByText("No reminders yet")).toBeVisible();
  });

  test("documents: private upload, real type check, owner-only signed links, delete", async ({ page, browser }) => {
    const u = await createUser("docs");
    await login(page, u.email);
    await page.goto("/documents");
    await expect(page.getByText("No documents yet")).toBeVisible();

    // A renamed executable is rejected by its content.
    await page.getByTestId("file-input").setInputFiles({ name: "contract.pdf", mimeType: "application/pdf", buffer: Buffer.from("MZ\x90\x00not really a pdf") });
    await page.getByLabel("Title").fill("Fake");
    await page.getByTestId("upload-submit").click();
    await expect(page.getByText("This file type isn't supported.", { exact: false })).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("Fake");

    await page.getByTestId("file-input").setInputFiles({ name: "umowa.pdf", mimeType: "application/pdf", buffer: PDF });
    await page.getByLabel("Title").fill("Employment contract 2026");
    await page.getByLabel("Category", { exact: true }).selectOption("employment_contract");
    await page.getByTestId("upload-submit").click();
    await expect(page.getByText("Document uploaded.")).toBeVisible();
    await expect(page.getByTestId("document")).toHaveCount(1);
    await expect(page.getByTestId("document")).toContainText("Employment contract");

    const { data: doc } = await admin!.from("user_documents").select("id, storage_path, mime_type").eq("user_id", u.id).single();
    expect(doc!.storage_path.startsWith(`${u.id}/`)).toBe(true);
    expect(doc!.mime_type).toBe("application/pdf");

    // The owner gets a short-lived signed URL that serves the file.
    const res = await page.request.get(`/documents/${doc!.id}/open`, { maxRedirects: 0 });
    expect(res.status()).toBe(303);
    const signed = res.headers()["location"]!;
    expect(signed).toContain("/storage/v1/object/sign/user-documents/");
    const file = await page.request.get(signed);
    expect(file.ok()).toBe(true);
    expect((await file.body()).subarray(0, 5).toString()).toBe("%PDF-");

    // Another user cannot open it, and anonymous visitors are refused.
    const other = await createUser("intruder");
    const ctx = await browser.newContext();
    const page2 = await ctx.newPage();
    await login(page2, other.email);
    expect((await page2.request.get(`/documents/${doc!.id}/open`, { maxRedirects: 0 })).status()).toBe(404);
    await ctx.close();
    const anon = await browser.newContext();
    expect((await anon.request.get(`http://localhost:${process.env.E2E_PORT ?? 3100}/documents/${doc!.id}/open`, { maxRedirects: 0 })).status()).not.toBe(303);
    await anon.close();

    // Delete removes both the record and the stored file.
    await page.getByTestId("document-delete").click();
    await page.getByTestId("document-delete-confirm").click();
    await expect(page.getByText("No documents yet")).toBeVisible();
    const { data: left } = await admin!.storage.from("user-documents").list(u.id);
    expect(left ?? []).toHaveLength(0);
  });

  test("documents: a 6 MB scan uploads straight to storage, not through the app server", async ({ page }) => {
    const u = await createUser("bigdoc");
    await login(page, u.email);
    await page.goto("/documents");

    // Hosting platforms cap function request bodies at ~4.5 MB (Vercel), so the
    // file must never be part of a request to the app itself.
    const appOrigin = new URL(page.url()).origin;
    let largestAppBody = 0;
    page.on("request", (r) => {
      if (r.url().startsWith(appOrigin)) largestAppBody = Math.max(largestAppBody, r.postDataBuffer()?.byteLength ?? 0);
    });

    const big = Buffer.concat([PDF, Buffer.alloc(6 * 1024 * 1024, 0x20)]);
    await page.getByTestId("file-input").setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: big });
    await page.getByLabel("Title").fill("Passport scan");
    await page.getByTestId("upload-submit").click();
    await expect(page.getByText("Document uploaded.")).toBeVisible();
    await expect(page.getByTestId("document")).toHaveCount(1);
    expect(largestAppBody).toBeLessThan(100 * 1024);

    const { data: doc } = await admin!.from("user_documents").select("size_bytes, mime_type").eq("user_id", u.id).single();
    expect(doc!.size_bytes).toBe(big.byteLength);
    expect(doc!.mime_type).toBe("application/pdf");
  });

  test("documents: a file uploaded straight to storage is still checked by its content", async ({ page }) => {
    const u = await createUser("sneaky");
    await login(page, u.email);
    // Bypass the browser checks: put an executable in the user's own folder with a .pdf key...
    const key = `${u.id}/${crypto.randomUUID()}.pdf`;
    await admin!.storage.from("user-documents").upload(key, Buffer.from("MZ\x90\x00evil"), { contentType: "application/pdf" });
    // ...then try to register it through the form action by swapping the hidden path.
    await page.goto("/documents");
    await page.route("**/documents", async (route) => {
      const req = route.request();
      const body = req.postData();
      if (req.method() === "POST" && body?.includes("storagePath")) {
        await route.continue({ postData: body.replace(/(name="[^"]*storagePath"\r\n\r\n)[^\r]+/, `$1${key}`) });
      } else await route.continue();
    });
    await page.getByTestId("file-input").setInputFiles({ name: "ok.pdf", mimeType: "application/pdf", buffer: PDF });
    await page.getByLabel("Title").fill("Not really a PDF");
    await page.getByTestId("upload-submit").click();
    await expect(page.getByText("This file type isn't supported.", { exact: false })).toBeVisible();
    const { count } = await admin!.from("user_documents").select("id", { count: "exact", head: true }).eq("user_id", u.id);
    expect(count).toBe(0);
    // The rejected object was removed again.
    const { data: left } = await admin!.storage.from("user-documents").list(u.id);
    expect((left ?? []).map((o) => `${u.id}/${o.name}`)).not.toContain(key);
  });

  test("settlement plan: create from suggestions, tick, add own step", async ({ page }) => {
    const u = await createUser("plan");
    await login(page, u.email);
    await page.goto("/my-plan");
    await page.getByTestId("plan-start").click();
    await expect(page.getByTestId("plan-progress")).toHaveText("0 of 15 done");
    await expect(page.getByTestId("plan-before_arrival").getByTestId("checklist-item")).toHaveCount(4);

    await page.getByRole("checkbox", { name: /Open a bank account/ }).click();
    await expect(page.getByTestId("plan-progress")).toHaveText("1 of 15 done");

    await page.getByTestId("plan-add-form").getByRole("textbox").fill("Join a Polish conversation club");
    await page.getByTestId("plan-add-form").getByRole("button", { name: "Add your own step" }).click();
    await expect(page.getByTestId("plan-custom").getByTestId("checklist-item")).toHaveCount(1);
    await expect(page.getByTestId("plan-progress")).toHaveText("1 of 16 done");

    await page.goto("/dashboard");
    await expect(page.getByTestId("card-checklist")).toContainText("1 of 16 done");
  });

  test("the tracker speaks Polish", async ({ page, context }) => {
    const u = await createUser("polski");
    await login(page, u.email);
    await context.addCookies([{ name: "sm_locale", value: "pl", url: "http://localhost:3100" }]);
    await page.goto("/immigration/tracker/new");
    await expect(page.getByRole("heading", { name: "Dodaj wniosek" })).toBeVisible();
    await page.getByLabel("Rodzaj wniosku").selectOption("work_permit");
    await page.getByTestId("case-save").click();
    await expect(page.getByTestId("case-current-stage")).toHaveText("Przygotowanie dokumentów");
  });
});
