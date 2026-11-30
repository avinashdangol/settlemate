# Architecture notes

## Request flow
1. `src/proxy.ts` runs on every page request: refreshes the Supabase session cookie and redirects anonymous users away from protected prefixes (`src/config/routes.ts`).
2. Pages call `requireUser()` / `requireAdmin()` from `src/lib/auth/session.ts` (verified with `auth.getUser()`), so protection never depends on the proxy alone.
3. Data access uses the per-request server client acting as the user, so **Postgres RLS is the final authority**. The service-role client is only for trusted server code after an explicit check.

## Authorisation layers
- Table grants: anon/authenticated get only what they need (e.g. profiles: column-level UPDATE excluding `role`).
- RLS: `user_id = auth.uid()` on every private table; cross-references checked with `owns_case()`, `owns_checklist()`, etc.
- Admin: `is_admin()` reads `profiles.role`, which only the service role / SQL can change.
- Storage: objects must live under `<user_id>/…` in the private `user-documents` bucket.

## i18n
`src/lib/i18n/messages/en.ts` is the source; other locales are typed against it, so a missing key fails the build. A unit test also checks placeholders and list lengths. The active locale is the `sm_locale` cookie.

## Rate limiting
`public.check_rate_limit(key, limit, window)` — a fixed window in Postgres, shared across serverless instances. Used for login, registration, password reset, contact form, and (Phase 4) AI requests.

## Demo data
Rows created for demos carry `is_demo = true` (profiles, cases, checklists, reminders). RLS prevents users from inserting demo rows themselves.
