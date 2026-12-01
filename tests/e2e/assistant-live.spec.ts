/**
 * Phase 4 journeys: AI assistant and saved guides, against a running Supabase.
 * Skipped unless NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.
 *
 * With E2E_AI_MOCK=1 the app must be started with ANTHROPIC_API_KEY=<anything> and
 * ANTHROPIC_BASE_URL pointing at tests/e2e/mock-anthropic.mjs, and the full chat
 * flow is tested. Without it, the "not switched on yet" state is tested.
 */
import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const admin = url && serviceKey ? createClient(url, serviceKey, { auth: { persistSession: false } }) : null;
const mocked = process.env.E2E_AI_MOCK === "1";
const PASSWORD = "Warsaw2026!";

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

test.describe("assistant and guides (live)", () => {
  test.skip(!admin, "Supabase not configured");

  test.beforeEach(async () => {
    await admin!.from("rate_limits").delete().or("key.like.login:%,key.like.write:%,key.like.ai:%");
  });

  test("save a guide, see it on the dashboard and in the guide list, then unsave it", async ({ page }) => {
    const u = await createUser("guides");
    await login(page, u.email);
    await page.goto("/guides/get-a-pesel-number");
    await page.getByTestId("guide-save").click();
    await expect(page.getByTestId("guide-save")).toContainText("Saved");

    await page.goto("/dashboard");
    await expect(page.getByTestId("card-guides").getByRole("link", { name: "Getting a PESEL number" })).toBeVisible();
    await page.goto("/guides");
    await expect(page.getByRole("heading", { name: "Your saved guides" })).toBeVisible();

    await page.goto("/guides/get-a-pesel-number");
    await page.getByTestId("guide-save").click();
    await expect(page.getByTestId("guide-save")).toContainText("Save guide");
    const { count } = await admin!.from("saved_guides").select("id", { count: "exact", head: true }).eq("user_id", u.id);
    expect(count).toBe(0);
  });

  test("the assistant and guides are in the app navigation", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop sidebar");
    const u = await createUser("nav");
    await login(page, u.email);
    const nav = page.getByRole("navigation").filter({ has: page.getByRole("link", { name: "Dashboard" }) }).first();
    await expect(nav.getByRole("link", { name: "AI Assistant" })).toHaveAttribute("href", "/assistant");
    await expect(nav.getByRole("link", { name: "Guides" })).toHaveAttribute("href", "/guides");
  });

  test.describe("without an AI key", () => {
    test.skip(mocked, "AI is configured in this run");

    test("shows an honest not-configured state and the API refuses", async ({ page }) => {
      const u = await createUser("noai");
      await login(page, u.email);
      await page.goto("/assistant");
      await expect(page.getByTestId("assistant-not-configured")).toBeVisible();
      await expect(page.getByTestId("chat-input")).toHaveCount(0);
      const res = await page.request.post("/api/assistant", { data: { message: "Hello" } });
      expect(res.status()).toBe(503);
      expect(await res.json()).toEqual({ error: "ai_not_configured" });
    });
  });

  test.describe("with the AI configured (mock provider)", () => {
    test.skip(!mocked, "set E2E_AI_MOCK=1 and start the app against the mock provider");

    test("ask, stream, cite, follow up, reload, delete", async ({ page }) => {
      const u = await createUser("chat");
      await login(page, u.email);
      await page.goto("/assistant");
      await expect(page.getByTestId("chat-remaining")).toHaveText("10 of 10 questions left today");

      // PESEL numbers are refused before anything is sent.
      await page.getByTestId("chat-input").fill("My PESEL is 90010112345, what now?");
      await page.getByTestId("chat-send").click();
      await expect(page.getByTestId("chat-error")).toContainText("PESEL");
      await expect(page.getByTestId("chat-user-message")).toHaveCount(0);

      await page.getByTestId("chat-input").fill("");
      await page.getByRole("button", { name: "What do I need to register my address in Warsaw?" }).click();
      const answer = page.getByTestId("chat-assistant-message").last();
      await expect(answer).toContainText("Non-EU citizens must register within 4 days");
      await expect(page).toHaveURL(/\/assistant\/[0-9a-f-]{36}$/);
      // Real guide citations become links; unknown ones are dropped.
      await expect(answer.getByTestId("citation")).toHaveCount(1);
      await expect(answer.getByTestId("chat-source")).toHaveText("Registering your address (zameldowanie)");
      // Official links from the guides are clickable; made-up ones are not.
      await expect(answer.getByRole("link", { name: "https://gov.pl/web/gov/zamelduj-sie-na-pobyt-staly-dla-cudzoziemcow" })).toBeVisible();
      await expect(answer.getByRole("link", { name: /example\.com/ })).toHaveCount(0);
      await expect(answer).toContainText("https://example.com/fake-office");
      await expect(page.getByTestId("chat-remaining")).toHaveText("9 of 10 questions left today");
      await expect(page.getByTestId("conversation-list").getByRole("link")).toHaveCount(1);

      // Follow-up sends the history.
      await page.getByTestId("chat-input").fill("And what if my landlord refuses?");
      await page.keyboard.press("Enter");
      await expect(page.getByTestId("chat-assistant-message").last()).toContainText("follow-up");
      await expect(page.getByTestId("chat-remaining")).toHaveText("8 of 10 questions left today");

      // Everything is stored and comes back after a reload.
      await page.reload();
      await expect(page.getByTestId("chat-user-message")).toHaveCount(2);
      await expect(page.getByTestId("chat-assistant-message")).toHaveCount(2);
      const { data: rows } = await admin!.from("ai_messages").select("role, sources, model").eq("user_id", u.id).order("created_at");
      expect(rows?.map((r) => r.role)).toEqual(["user", "assistant", "user", "assistant"]);
      expect(rows?.[1]?.sources).toEqual([{ kind: "guide", slug: "register-your-address", title: "Registering your address (zameldowanie)", url: "/guides/register-your-address" }]);

      await page.getByTestId("conversation-delete").click();
      await page.getByTestId("conversation-delete-confirm").click();
      await expect(page).toHaveURL(/\/assistant$/);
      await expect(page.getByText("No conversations yet.")).toBeVisible();
      const { count } = await admin!.from("ai_messages").select("id", { count: "exact", head: true }).eq("user_id", u.id);
      expect(count).toBe(0);
    });

    test("a refusal shows a message, keeps the question and stores nothing", async ({ page }) => {
      const u = await createUser("refusal");
      await login(page, u.email);
      await page.goto("/assistant");
      await page.getByTestId("chat-input").fill("please refuse-me");
      await page.getByTestId("chat-send").click();
      await expect(page.getByTestId("chat-error")).toContainText("couldn't answer");
      await expect(page.getByTestId("chat-input")).toHaveValue("please refuse-me");
      await expect(page.getByTestId("chat-remaining")).toHaveText("10 of 10 questions left today");
      const { count } = await admin!.from("ai_conversations").select("id", { count: "exact", head: true }).eq("user_id", u.id);
      expect(count).toBe(0);
    });

    test("a guide's 'ask the assistant' link pre-fills the question", async ({ page }) => {
      const u = await createUser("prefill");
      await login(page, u.email);
      await page.goto("/guides/get-a-pesel-number");
      await page.getByRole("link", { name: "Ask the assistant about this" }).click();
      await expect(page.getByTestId("chat-input")).toHaveValue(/Explain the guide “Getting a PESEL number”/);
    });

    test("the daily limit is enforced in the page and the API", async ({ page }) => {
      const u = await createUser("limit");
      const { data: conv } = await admin!.from("ai_conversations").insert({ user_id: u.id, title: "Old" }).select("id").single();
      await admin!.from("ai_messages").insert(Array.from({ length: 10 }, (_, i) => ({ conversation_id: conv!.id, user_id: u.id, role: "user", content: `q${i}` })));
      await login(page, u.email);
      await page.goto("/assistant");
      await expect(page.getByTestId("chat-remaining")).toContainText("You've used today's 10 questions");
      await expect(page.getByTestId("chat-input")).toBeDisabled();
      const res = await page.request.post("/api/assistant", { data: { message: "One more?" } });
      expect(res.status()).toBe(429);
      expect((await res.json()).error).toBe("daily_limit");
    });

    test("people can't read or continue someone else's conversation", async ({ page }) => {
      const owner = await createUser("owner");
      const { data: conv } = await admin!.from("ai_conversations").insert({ user_id: owner.id, title: "Private" }).select("id").single();
      const other = await createUser("other");
      await login(page, other.email);
      const res = await page.goto(`/assistant/${conv!.id}`);
      expect(res?.status()).toBe(404);
      const api = await page.request.post("/api/assistant", { data: { conversationId: conv!.id, message: "Hi" } });
      expect(api.status()).toBe(404);
    });
  });
});
