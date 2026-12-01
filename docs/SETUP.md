# Setup: credentials, database and deployment

Everything below needs to be done once by the project owner. Nothing in the code is "connected" until these steps are complete.

## 1. Create the Supabase project

1. Go to <https://supabase.com/dashboard> → **New project**.
2. Region: **Central EU (Frankfurt)** (keeps personal data in the EU).
3. Save the database password somewhere safe.
4. **Project Settings → API**: copy
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` / secret key → `SUPABASE_SERVICE_ROLE_KEY` (**server only, never expose**)
5. Put them in `.env.local` (copy from `.env.example`).

## 2. Apply the database migrations

**Option A — Supabase CLI (recommended)**

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push          # applies supabase/migrations/*
psql "<connection string>" -f supabase/seed.sql   # plans + source stubs
```

**Option B — SQL editor**: open each file in `supabase/migrations/` in order and run it, then run `supabase/seed.sql`.

Verify: **Table Editor** shows 21 tables, each with "RLS enabled". **Storage** shows a private `user-documents` bucket.

## 3. Configure authentication

**Authentication → URL Configuration**
- Site URL: `https://<your-domain>` (or `http://localhost:3000` for local)
- Redirect URLs: add `http://localhost:3000/auth/**` and `https://<your-domain>/auth/**`

**Authentication → Providers → Email**: keep **Confirm email** ON.

**Authentication → Email Templates** (recommended, works even if the link is opened on another device):
- *Confirm signup*: link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
- *Reset password*: link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`

(The default templates also work: `/auth/confirm` handles both `?code=` and `?token_hash=` links.)

**SMTP**: Supabase's built-in email is rate-limited and meant for testing. Before real users, set a custom SMTP provider under **Project Settings → Auth → SMTP**.

## 4. Google sign-in (optional)

1. Google Cloud Console → APIs & Services → Credentials → **Create OAuth client ID** (Web application).
2. Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
3. Supabase → Authentication → Providers → **Google**: paste the client ID and secret, enable.
4. Set `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true`. The "Continue with Google" button only appears when this is true.

## 5. Make yourself an administrator

Admins cannot be created from the app (users can't promote themselves). After registering, run in the SQL editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

## 6. Anthropic (AI assistant, Phase 4)

The assistant works without any AI provider. With no `ANTHROPIC_API_KEY` (or with `ASSISTANT_MODE=guides`) it runs in **free guide mode**: each answer is the best matching sections of the SettleMate guides, quoted word for word with a link to the guide. Nothing is generated, so nothing is invented. If a key is set but the provider refuses a request (for example no API credit), that question is answered in guide mode too.

To switch on AI-written answers instead (paid per question):

1. Sign in at <https://platform.claude.com> (console.anthropic.com redirects there) with the account that will pay for usage.
2. **Billing**: add a payment method or credits, and set a monthly spend limit you are comfortable with.
3. **API keys → Create key**. Name it e.g. `settlemate-production`. Copy it once; it is shown only at creation.
4. In Vercel: project **settlemate → Settings → Environment Variables → Add**:
   - Key `ANTHROPIC_API_KEY`, value: the key, environment **Production** (and Preview if you want previews to answer too). Mark it **Sensitive**. Never prefix it with `NEXT_PUBLIC_`.
   - Optional: `AI_MODEL` to override the model (default `claude-opus-5-5`).
5. **Deployments → latest production deployment → ⋯ → Redeploy**, so the new variable is picked up.
6. Open <https://www.settlemate.pl/assistant>, sign in and ask a question. The answer should stream in and cite SettleMate guides.

How it works and what it costs:
- Each question sends the SettleMate guide library (about 7k tokens, cached by the API after the first request) plus the last 20 messages of the conversation. Answers are capped at 4,000 tokens and use `effort: low` to keep chat fast and inexpensive.
- Server-side refusal fallback is on (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`): if the model's safety classifier declines a request, the API retries it on its recommended fallback model in the same call.
- Limits: the plan's `ai_messages_per_day` (free: 10 per day, reset at midnight Warsaw time) and at most 6 questions per minute per user. Messages that look like a PESEL are refused before anything is sent or stored.
- The assistant never receives uploaded documents.

Local testing without a real key: `node tests/e2e/mock-anthropic.mjs 4010`, then start the app with `ANTHROPIC_API_KEY=test ANTHROPIC_BASE_URL=http://localhost:4010` and run Playwright with `E2E_AI_MOCK=1`.

## 7. Deploy to Vercel

1. Import the GitHub repository in Vercel (framework preset: Next.js).
2. **Settings → Environment Variables**: add every variable from `.env.example` for Production (and Preview if wanted). Set `NEXT_PUBLIC_SITE_URL` to the production URL.
3. Deploy. Then add the production URL to Supabase **Site URL** and **Redirect URLs** (step 3).

## 8. Before inviting real users

- [ ] Custom SMTP configured
- [ ] Privacy Policy / Terms reviewed by a lawyer (pages are marked as drafts)
- [ ] Official sources in `knowledge_sources` opened and marked `verified` by an admin
- [ ] Guide content (`src/content/guides/`) re-checked against its official sources; `reviewedOn`/`checkedOn` updated
- [ ] Non-English translations reviewed by native speakers
- [ ] Supabase **Advisors → Security** shows no warnings
