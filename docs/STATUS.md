# SettleMate status and to-do (handoff)

Last updated: 2 December 2026. Read this first when picking the project up again.

SettleMate is a settlement helper for foreigners moving to Poland (Warsaw first): immigration case tracker, checklists, reminders, private documents, settlement plan, Explore Poland guides and an Ask AI assistant.

## Where everything lives

| What | Where |
|---|---|
| Live site | https://www.settlemate.pl (settlemate.pl redirects to www) |
| Code | This repo. `main` is what's live |
| Hosting | Vercel, team `settlemate`, project `settlemate`. Every merge to `main` deploys automatically. Hobby plan. Editing env vars or redeploying asks for the owner's authenticator code |
| Domain | settlemate.pl, bought at Hostinger. Registrant "Universal Empire". Expires **1 Dec 2027**, auto-renew **off**. DNS is at Hostinger (Vercel A/CNAME records + Resend email records) |
| Database, login, file storage | Supabase project `uoggkjjqntjcfjfjjqfs`, Frankfurt (eu-west-1), free plan, organisation "Kam Ko Khoji" |
| Sign-up / password emails | Resend (SMTP), sent as `SettleMate <hello@settlemate.pl>`. Send-only: there is no inbox for hello@ yet |
| App admin | The owner's main Gmail account has `role = admin` in `profiles` |
| Setup steps | [`docs/SETUP.md`](SETUP.md) |
| How the code is built | [`docs/ARCHITECTURE.md`](ARCHITECTURE.md), [`docs/PHASES.md`](PHASES.md) |
| Logos, Facebook images, client presentation | [`assets/`](../assets/README.md) |
| Screenshots | [`docs/screenshots/`](screenshots/) |

Passwords and keys are **never** stored in this repo. They live only in Vercel (Environment Variables), Supabase, Resend and the owner's own password manager.

Production environment variables set in Vercel: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=false`. Not set: `ANTHROPIC_API_KEY`.

## What is done

- Phases 1 to 4 are merged and live (PRs #1, #2, #3, #4):
  - Public site, sign-up/login with email confirmation, onboarding, dashboard, profile, settings, data export, account deletion. 5 languages (English, Polish, Nepali, Hindi, Ukrainian).
  - Immigration tracker, checklists, reminders, private document storage, settlement plan.
  - Bug fixes from code review (large uploads, login redirect, account deletion).
  - Ask AI page and 13 Explore Poland guides.
- Sign-up on the live site was tested and works. Branded confirmation and reset-password emails are delivered.
- Facebook logos/cover and a 15-slide client presentation are made (see `assets/`).

## Open pull requests

- **#5 Ask AI: free guide mode** (branch `claude/project-thread-46mk93`). Makes Ask AI work without a paid AI key by answering from the guides. Fixes the "Something went wrong" message on the live Ask AI page. **Next step: owner reviews and merges.**

## To-do, in priority order

Owner's stated priority: Ask AI and the guides.

1. **Merge PR #5** so Ask AI works on the live site for free.
2. **Check the database update from PR #3 is applied in Supabase.** The file `supabase/migrations/20261201120000_hardening.sql` has to be run once in the Supabase SQL editor if it hasn't been. (Earlier notes only list the first four migration files as applied.)
3. **Optional: switch on the full AI answers** by adding `ANTHROPIC_API_KEY` in Vercel and redeploying (SETUP.md §6). Needs a paid Anthropic account with credit. Not yet tested against the real API, only a local mock.
4. **Turn on auto-renew for settlemate.pl at Hostinger** so the domain doesn't lapse on 1 Dec 2027.
5. **Get an inbox for hello@settlemate.pl** (or forward it), so replies to sign-up emails and the contact address reach someone.
6. **Content reviews before real users:**
   - Guides: expert and native-speaker review.
   - Non-English interface text is machine-drafted; needs native review.
   - Official sources in `knowledge_sources` must be opened and marked `verified` by an admin.
   - Privacy Policy and Terms are drafts; a lawyer should review them.
7. **Supabase → Advisors → Security** should show no warnings.
8. **Optional: Google sign-in** (needs a Google OAuth client; SETUP.md §4).
9. **Remaining build phases:** Phase 5 (additional modules), Phase 6 (admin tools and security), Phase 7 (final testing and deployment). See `docs/PHASES.md`.
10. Add a contact email to the client presentation once there is one.

## Not saved here on purpose

- Old code backups (`settlemate-latest.zip`, `settlemate.bundle`): the full history is already in this repo.
- `settlemate-facebook-logos.zip`: the same files are in `assets/brand/facebook/`.
- Screenshots the owner pasted into chat while setting up Vercel, Supabase, Resend and Hostinger: they may show account details or keys, so they stay out of the repo.
