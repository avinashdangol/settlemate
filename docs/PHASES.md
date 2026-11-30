# Build phases

## Phase 1 — Foundation ✅

- Next.js 16 + TypeScript + Tailwind 4 + shadcn/ui-style design system (navy / white / grey / green)
- Text-based brand identity and logo mark
- i18n: English (default), Polish, Nepali, Hindi, Ukrainian; cookie-based, switchable from the header; synced to the user's saved preference after login
- Supabase: browser/server/admin clients, session refresh + route protection in `proxy.ts`
- Database: 21 tables (16 required + case history, article↔source links, announcements, audit log, rate limits), indexes, constraints, triggers, RLS on everything, column-level grants, private storage bucket, seed data
- Auth: register (with consent), login, email verification + resend, forgot/reset password, Google (when enabled), sign out, open-redirect protection, rate limiting
- Public site: landing page (all 9 sections), About, Pricing (DB-driven, no payments), Contact (stores to `feedback`), Privacy, Terms, Disclaimer, 404, error page
- SEO: metadata, Open Graph, sitemap, robots (private routes disallowed + `noindex`), FAQ structured data
- Tests: 25 unit, 21 database permission, 48 E2E (desktop + mobile)

**Needs credentials:** Supabase (auth, DB, storage), Google OAuth, custom SMTP.

## Phase 2 — User platform (next)
Onboarding, profile, dashboard, app navigation, settings with language preference.

## Phase 3 — Immigration MVP
Immigration info pages, case tracker, checklists, reminders, document upload.

## Phase 4 — AI assistant
Claude integration, chat UI, history, multilingual, citations, RAG-ready knowledge base.

## Phase 5 — Additional modules · Phase 6 — Admin & security · Phase 7 — Testing & deployment
