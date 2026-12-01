/**
 * Database permission tests. Runs the real migrations against PostgreSQL with a
 * Supabase shim (tests/db/supabase-shim.sql) and checks RLS + grants as the
 * `anon` and `authenticated` roles, exactly as PostgREST would.
 *
 * Requires: TEST_DATABASE_URL (set up by `npm run test:db`).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "pg";
import { randomUUID } from "node:crypto";

const url = process.env.TEST_DATABASE_URL;
const d = url ? describe : describe.skip;

let db: Client;
const alice = randomUUID();
const bob = randomUUID();
const admin = randomUUID();

/** Run `fn` inside a transaction as the given role/user, always rolled back. */
async function as<T>(role: "anon" | "authenticated", userId: string | null, fn: (c: Client) => Promise<T>): Promise<T> {
  await db.query("begin");
  try {
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? ""]);
    await db.query(`set local role ${role}`);
    return await fn(db);
  } finally {
    await db.query("rollback");
  }
}

/** Like `as`, but expects the statement to fail and returns the error message. */
async function expectDenied(role: "anon" | "authenticated", userId: string | null, sql: string, params: unknown[] = []) {
  let message = "";
  try {
    await as(role, userId, (c) => c.query(sql, params));
  } catch (e) {
    message = (e as Error).message;
  }
  expect(message, `expected failure for: ${sql}`).toMatch(/permission denied|row-level security|violates|not authorized/);
}

d("database permissions (RLS)", () => {
  let aliceCase: string;
  let bobCase: string;
  let bobConversation: string;

  beforeAll(async () => {
    db = new Client({ connectionString: url });
    await db.connect();
    for (const [id, email, name] of [
      [alice, `alice-${alice}@test.local`, "Alice"],
      [bob, `bob-${bob}@test.local`, "Bob"],
      [admin, `admin-${admin}@test.local`, "Admin"],
    ]) {
      await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [
        id,
        email,
        { full_name: name, language: id === bob ? "uk" : "xx" },
      ]);
    }
    await db.query(`update public.profiles set role = 'admin' where id = $1`, [admin]);
    aliceCase = (await db.query(`insert into public.immigration_cases (user_id, application_type) values ($1, 'temporary_residence') returning id`, [alice])).rows[0].id;
    bobCase = (await db.query(`insert into public.immigration_cases (user_id, application_type) values ($1, 'work_permit') returning id`, [bob])).rows[0].id;
    bobConversation = (await db.query(`insert into public.ai_conversations (user_id) values ($1) returning id`, [bob])).rows[0].id;
    await db.query(
      `insert into public.knowledge_articles (slug, category, title, body, status) values
       ('published-guide', 'immigration', 'Published', 'x', 'published'),
       ('draft-guide', 'immigration', 'Draft', 'x', 'draft')
       on conflict do nothing`,
    );
  });

  afterAll(async () => {
    await db.query(`delete from auth.users where id = any($1)`, [[alice, bob, admin]]);
    await db.query(`delete from public.knowledge_articles where slug in ('published-guide', 'draft-guide')`);
    await db.end();
  });

  it("bootstraps profile, preferences and free plan for a new user", async () => {
    const { rows } = await db.query(
      `select p.full_name, up.language, sp.code from public.profiles p
       join public.user_preferences up on up.user_id = p.id
       join public.user_subscriptions us on us.user_id = p.id
       join public.subscription_plans sp on sp.id = us.plan_id where p.id = $1`,
      [bob],
    );
    expect(rows[0]).toEqual({ full_name: "Bob", language: "uk", code: "free" });
    // invalid language metadata falls back to English
    const a = await db.query(`select language from public.user_preferences where user_id = $1`, [alice]);
    expect(a.rows[0].language).toBe("en");
  });

  it("users only see their own immigration cases", async () => {
    const rows = await as("authenticated", alice, async (c) => (await c.query(`select id from public.immigration_cases`)).rows);
    expect(rows.map((r) => r.id)).toEqual([aliceCase]);
  });

  it("users cannot update or delete another user's case", async () => {
    const updated = await as("authenticated", alice, async (c) =>
      (await c.query(`update public.immigration_cases set notes = 'hacked' where id = $1`, [bobCase])).rowCount,
    );
    expect(updated).toBe(0);
    const deleted = await as("authenticated", alice, async (c) =>
      (await c.query(`delete from public.immigration_cases where id = $1`, [bobCase])).rowCount,
    );
    expect(deleted).toBe(0);
  });

  it("users can create, update and delete their own case", async () => {
    await as("authenticated", alice, async (c) => {
      const { rows } = await c.query(
        `insert into public.immigration_cases (user_id, application_type, current_stage) values ($1, 'permanent_residence', 'application_submitted') returning id`,
        [alice],
      );
      const id = rows[0].id;
      await c.query(`update public.immigration_cases set current_stage = 'under_review' where id = $1`, [id]);
      const events = await c.query(`select stage from public.immigration_case_events where case_id = $1 order by created_at`, [id]);
      expect(events.rows.map((r) => r.stage)).toEqual(["application_submitted", "under_review"]);
      expect((await c.query(`delete from public.immigration_cases where id = $1`, [id])).rowCount).toBe(1);
    });
  });

  it("users can add a note and date to their own stage history, and nothing else", async () => {
    await as("authenticated", alice, async (c) => {
      const ev = (await c.query(`select id from public.immigration_case_events where case_id = $1 limit 1`, [aliceCase])).rows[0].id;
      const res = await c.query(`update public.immigration_case_events set note = 'Letter received', occurred_on = '2026-11-20' where id = $1`, [ev]);
      expect(res.rowCount).toBe(1);
    });
    // The stage itself and the owner can't be rewritten.
    await expectDenied("authenticated", alice, `update public.immigration_case_events set stage = 'completed' where case_id = $1`, [aliceCase]);
    await expectDenied("authenticated", alice, `update public.immigration_case_events set user_id = $1 where case_id = $2`, [bob, aliceCase]);
    // Another user's history is invisible to updates.
    const touched = await as("authenticated", alice, async (c) =>
      (await c.query(`update public.immigration_case_events set note = 'x' where case_id = $1`, [bobCase])).rowCount,
    );
    expect(touched).toBe(0);
  });

  it("case history only accepts known stages", async () => {
    await expectDenied(
      "authenticated",
      alice,
      `insert into public.immigration_case_events (case_id, user_id, stage) values ($1, $2, 'approved_by_magic')`,
      [aliceCase, alice],
    );
  });

  it("users cannot add history entries to another user's case", async () => {
    await expectDenied(
      "authenticated",
      alice,
      `insert into public.immigration_case_events (case_id, user_id, stage) values ($1, $2, 'under_review')`,
      [bobCase, alice],
    );
  });

  it("users cannot create rows on behalf of someone else", async () => {
    await expectDenied("authenticated", alice, `insert into public.immigration_cases (user_id, application_type) values ($1, 'visa')`, [bob]);
    await expectDenied("authenticated", alice, `insert into public.reminders (user_id, type, title, due_at) values ($1, 'other', 'x', now())`, [bob]);
  });

  it("users cannot attach their records to another user's case", async () => {
    await expectDenied(
      "authenticated",
      alice,
      `insert into public.immigration_checklists (user_id, case_id, title) values ($1, $2, 'sneaky')`,
      [alice, bobCase],
    );
    await expectDenied(
      "authenticated",
      alice,
      `insert into public.reminders (user_id, case_id, type, title, due_at) values ($1, $2, 'follow_up', 'x', now())`,
      [alice, bobCase],
    );
  });

  it("checklist items must belong to the user's own checklist", async () => {
    const bobList = (await db.query(`insert into public.immigration_checklists (user_id, title) values ($1, 'Bob list') returning id`, [bob])).rows[0].id;
    await expectDenied(
      "authenticated",
      alice,
      `insert into public.checklist_items (checklist_id, user_id, title) values ($1, $2, 'x')`,
      [bobList, alice],
    );
    // and the owner can toggle completion
    await as("authenticated", bob, async (c) => {
      const item = (await c.query(`insert into public.checklist_items (checklist_id, user_id, title) values ($1, $2, 'Passport copy') returning id`, [bobList, bob])).rows[0].id;
      const res = await c.query(`update public.checklist_items set completed_at = now() where id = $1`, [item]);
      expect(res.rowCount).toBe(1);
    });
    await db.query(`delete from public.immigration_checklists where id = $1`, [bobList]);
  });

  it("users cannot promote themselves to admin", async () => {
    await expectDenied("authenticated", alice, `update public.profiles set role = 'admin' where id = $1`, [alice]);
    const ok = await as("authenticated", alice, async (c) =>
      (await c.query(`update public.profiles set city = 'Warsaw' where id = $1`, [alice])).rowCount,
    );
    expect(ok).toBe(1);
  });

  it("users cannot read other profiles; admins can", async () => {
    const own = await as("authenticated", alice, async (c) => (await c.query(`select id from public.profiles`)).rows);
    expect(own).toHaveLength(1);
    const all = await as("authenticated", admin, async (c) => (await c.query(`select id from public.profiles where id = any($1)`, [[alice, bob, admin]])).rows);
    expect(all).toHaveLength(3);
  });

  it("anonymous visitors cannot read any private table", async () => {
    for (const table of ["profiles", "immigration_cases", "user_documents", "reminders", "ai_messages", "feedback", "audit_logs"]) {
      await expectDenied("anon", null, `select * from public.${table} limit 1`);
    }
  });

  it("published knowledge is public, drafts are not", async () => {
    const slugs = await as("anon", null, async (c) => (await c.query(`select slug from public.knowledge_articles where slug like '%-guide'`)).rows.map((r) => r.slug));
    expect(slugs).toEqual(["published-guide"]);
    const adminSlugs = await as("authenticated", admin, async (c) =>
      (await c.query(`select slug from public.knowledge_articles where slug like '%-guide' order by slug`)).rows.map((r) => r.slug),
    );
    expect(adminSlugs).toEqual(["draft-guide", "published-guide"]);
  });

  it("only admins can manage knowledge articles", async () => {
    await expectDenied("authenticated", alice, `insert into public.knowledge_articles (slug, category, title) values ('x-guide', 'jobs', 'X')`);
    await as("authenticated", admin, async (c) => {
      const r = await c.query(`insert into public.knowledge_articles (slug, category, title) values ('admin-guide', 'jobs', 'Admin') returning id`);
      expect(r.rowCount).toBe(1);
    });
  });

  it("unverified sources are hidden from the public", async () => {
    const rows = await as("anon", null, async (c) => (await c.query(`select url from public.knowledge_sources`)).rows);
    expect(rows).toEqual([]);
  });

  it("users cannot post AI messages into someone else's conversation", async () => {
    await expectDenied(
      "authenticated",
      alice,
      `insert into public.ai_messages (conversation_id, user_id, role, content) values ($1, $2, 'user', 'hi')`,
      [bobConversation, alice],
    );
  });

  it("users can only mark notifications read, not rewrite them", async () => {
    const n = (await db.query(`insert into public.notifications (user_id, title) values ($1, 'Hello') returning id`, [alice])).rows[0].id;
    await expectDenied("authenticated", alice, `update public.notifications set title = 'changed' where id = $1`, [n]);
    const ok = await as("authenticated", alice, async (c) => (await c.query(`update public.notifications set read_at = now() where id = $1`, [n])).rowCount);
    expect(ok).toBe(1);
  });

  it("users cannot change their own subscription", async () => {
    await expectDenied("authenticated", alice, `update public.user_subscriptions set status = 'canceled' where user_id = $1`, [alice]);
  });

  it("anyone can send feedback but only admins can read it", async () => {
    await as("anon", null, (c) => c.query(`insert into public.feedback (category, message) values ('contact', 'Hello there')`));
    await expectDenied("anon", null, `insert into public.feedback (user_id, message) values ($1, 'spoofed user')`, [bob]);
    const seen = await as("authenticated", alice, async (c) => (await c.query(`select id from public.feedback`)).rows);
    expect(seen).toEqual([]);
  });

  it("document storage is restricted to the owner's folder", async () => {
    await as("authenticated", alice, async (c) => {
      await c.query(`insert into storage.objects (bucket_id, name) values ('user-documents', $1)`, [`${alice}/passport.pdf`]);
    });
    await expectDenied("authenticated", alice, `insert into storage.objects (bucket_id, name) values ('user-documents', $1)`, [`${bob}/evil.pdf`]);
    await db.query(`insert into storage.objects (bucket_id, name) values ('user-documents', $1)`, [`${bob}/bob.pdf`]);
    const visible = await as("authenticated", alice, async (c) => (await c.query(`select name from storage.objects where bucket_id = 'user-documents'`)).rows);
    expect(visible).toEqual([]);
    await db.query(`delete from storage.objects where name = $1`, [`${bob}/bob.pdf`]);
  });

  it("document metadata path must sit in the owner's folder", async () => {
    await expectDenied(
      "authenticated",
      alice,
      `insert into public.user_documents (user_id, title, storage_path, mime_type, size_bytes) values ($1, 'x', $2, 'application/pdf', 10)`,
      [alice, `${bob}/x.pdf`],
    );
  });

  it("users cannot call the audit logger unless admin", async () => {
    await expectDenied("authenticated", alice, `select public.log_admin_action('x', 'y', 'z')`);
    await as("authenticated", admin, (c) => c.query(`select public.log_admin_action('test', 'profiles', 'id')`));
  });

  it("rate limiter allows up to the limit per window", async () => {
    const key = `test:${randomUUID()}`;
    const results: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      results.push((await db.query(`select public.check_rate_limit($1, 3, 60) as ok`, [key])).rows[0].ok);
    }
    expect(results).toEqual([true, true, true, false]);
  });

  it("a user can only have one settlement plan", async () => {
    const insertPlan = `insert into public.immigration_checklists (user_id, kind, title) values ($1, 'settlement', 'Plan')`;
    await expect(
      as("authenticated", alice, async (c) => {
        await c.query(insertPlan, [alice]);
        await c.query(insertPlan, [alice]);
      }),
    ).rejects.toThrow(/duplicate key/);
  });

  it("rate limiter rejects oversized keys and nonsense limits", async () => {
    await expect(db.query(`select public.check_rate_limit($1, 3, 60)`, ["x".repeat(201)])).rejects.toThrow(/invalid rate limit/);
    await expect(db.query(`select public.check_rate_limit('k', 0, 60)`)).rejects.toThrow(/invalid rate limit/);
    await expect(db.query(`select public.check_rate_limit('k', 3, -1)`)).rejects.toThrow(/invalid rate limit/);
  });
});
