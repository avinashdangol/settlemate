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

## Phase 3 — Immigration MVP ✅

- Public `/immigration` hub: how we handle information, verified guides (published articles only, with "last reviewed" date and verified official sources; shows an honest "being prepared" state until an admin publishes one), the tools, and application types. `/immigration/[slug]` renders plain-text article bodies (no HTML) with sources
- Application tracker `/immigration/tracker`: create, edit, archive, delete applications with type, voivodeship, office, dates (fingerprint appointment read as Warsaw time), stage, case reference, notes and follow-up date. No passport or PESEL fields, and a visible reminder not to enter them
- Stage history: every stage change is recorded by a database trigger; users add a dated note to each update (new migration lets them edit only `note` and `occurred_on` on their own events, and restricts stages to known values)
- Checklists: start from a suggested template (residence, study, work) or blank, link to an application, tick items, add items, notes, attach an uploaded document, delete. Every template item is labelled "Suggestion", never "Legal requirement"
- Reminders `/reminders`: user-entered dates only, with type, notes, days-before, optional link to an application; upcoming / done / overdue. Email delivery waits for SMTP
- Documents `/documents`: private storage under `<user_id>/<random>.<ext>`, real file type detected from the bytes (renamed executables are rejected), 10 MB limit, categories, expiry date, link to an application, category filter. Files open through `/documents/[id]/open`, which checks ownership and redirects to a 60-second signed URL. Deleting removes the file and the record
- My plan `/my-plan`: settlement checklist created on request from 15 suggested steps in four groups, plus the user's own steps
- Dashboard: translated stage labels, links to the new pages; sidebar navigation for Immigration, My Plan, Documents, Reminders
- All strings in English, Polish, Nepali, Hindi and Ukrainian (non-English machine-drafted, need native review)
- Tests: 45 unit (Warsaw time, file sniffing, validation, template translations), 24 database permission, 76 E2E passed / 2 skipped on desktop and mobile, including live upload, signed download, cross-user denial and deletion against real Supabase Storage

**Needs credentials:** Supabase (storage bucket is created by the migration), SMTP for reminder emails. **Needs content:** verified immigration articles and sources (admin tools arrive in Phase 6).

## Phase 4 — AI assistant and guides ✅

**AI assistant (`/assistant`, signed in)**
- Streaming chat (`POST /api/assistant`, newline-delimited JSON) using the Anthropic TypeScript SDK; key read on the server only.
- Conversations and messages stored in `ai_conversations` / `ai_messages` (RLS: own rows only). Conversation list, reopen, delete; included in the GDPR export.
- Answers in the user's interface language (or the language they write in).
- Grounding: the full guide library is in a cached system prompt; published `knowledge_articles` are retrieved with Postgres full-text search and added per request (RAG-ready for admin-written articles in Phase 6).
- Citations: the model cites guides as `[[guide:slug]]`; only real guides are kept, stored in `ai_messages.sources` and shown as links. Only SettleMate pages and the official URLs our guides cite are clickable; any other URL is shown as plain text.
- Safety: no legal advice, never invents rules or links, never asks for ID numbers; messages containing a PESEL-like number are refused before being stored or sent; the assistant cannot see documents.
- Limits: daily allowance from the plan (free 10/day, Warsaw midnight reset) and 6/min rate limit. A failed or refused answer stores nothing and doesn't count.
- States: not configured (no key), empty with suggested questions, streaming, error (with the question restored), daily limit reached.

**Explore Poland guides (`/guides`, public)**
- 13 editorial guides in `src/content/guides/` (address registration, PESEL, trusted profile/mObywatel, residence applications via MOS, health care, work, PIT, renting, banking, driving licence, business, Polish, first weeks checklist).
- Every official source link was opened and checked on 2026-12-01 and shows its check date; guides with no official source say so.
- Topic filter, "on this page" navigation, related guides, save/unsave (`saved_guides`), saved guides on the dashboard, "ask the assistant about this".
- Guides are English for now with a notice in other languages; the assistant can explain them in any supported language.

**Needs from the owner:** `ANTHROPIC_API_KEY` in Vercel (see SETUP §6). Guide text should get a native-speaker and expert review; non-English UI strings are machine-drafted.

**Tests:** unit (guide integrity, citations, link allowlist, PESEL filter, prompt), e2e for public guides, live e2e for saving guides, the not-configured state, and, against a local mock of the Messages API, the full chat flow (streaming, citations, follow-up, persistence, refusal, daily limit, cross-user access).

## Phase 5 — Additional modules · Phase 6 — Admin & security · Phase 7 — Testing & deployment
