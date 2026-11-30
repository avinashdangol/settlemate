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

## Phase 2 — User platform ✅

- App shell: sidebar on desktop, slide-in menu on mobile, user menu, unread notification badge
- Onboarding (5 steps, every field optional, "skip for now"): language, city, nationality, situation, arrival + immigration status, help areas. Choosing a language switches the UI immediately
- Dashboard: welcome, profile completion, announcements, quick actions, and the six cards (My Immigration, Ask AI Assistant, Settlement Checklist, Saved Documents, Important Deadlines, Explore Guides) with empty states. Cards only link to pages that exist; others say "being built"
- Profile editing; Settings: language (saved to account and restored on login), email preferences, explicit AI-document consent (timestamped), GDPR data export (JSON), account deletion (removes files + auth user, cascades all data)
- Notifications page with mark-as-read / mark-all-read
- Demo accounts: `profiles.is_demo` shows a banner and badge so sample data is never mistaken for real data
- Tests: live journeys against Supabase (register → email link → onboarding → dashboard, skip onboarding, profile/settings/export/notifications, password reset by email, account deletion)

## Phase 3 — Immigration MVP
Immigration info pages, case tracker, checklists, reminders, document upload.

## Phase 4 — AI assistant
Claude integration, chat UI, history, multilingual, citations, RAG-ready knowledge base.

## Phase 5 — Additional modules · Phase 6 — Admin & security · Phase 7 — Testing & deployment
