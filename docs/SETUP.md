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

Create a key at <https://console.anthropic.com> → **API Keys** and set `ANTHROPIC_API_KEY` (server only).

## 7. Deploy to Vercel

1. Import the GitHub repository in Vercel (framework preset: Next.js).
2. **Settings → Environment Variables**: add every variable from `.env.example` for Production (and Preview if wanted). Set `NEXT_PUBLIC_SITE_URL` to the production URL.
3. Deploy. Then add the production URL to Supabase **Site URL** and **Redirect URLs** (step 3).

## 8. Before inviting real users

- [ ] Custom SMTP configured
- [ ] Privacy Policy / Terms reviewed by a lawyer (pages are marked as drafts)
- [ ] Official sources in `knowledge_sources` opened and marked `verified` by an admin
- [ ] Non-English translations reviewed by native speakers
- [ ] Supabase **Advisors → Security** shows no warnings
