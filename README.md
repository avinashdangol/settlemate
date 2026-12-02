# SettleMate

**Your life in Poland, made easier.** An AI-powered settlement platform that helps foreigners in Poland understand and manage residence permits, work, housing, PESEL/ZUS/NFZ and everyday administration — in English, Polish, Nepali, Hindi and Ukrainian.

> Status: **Phases 1–4 live** at https://www.settlemate.pl. Start with [docs/STATUS.md](docs/STATUS.md) for where everything lives and the to-do list.

## Stack

| Layer | Choice |
| --- | --- |
| Web | Next.js 16 (App Router, Server Actions, `proxy.ts`), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui-style components on Radix, Lucide icons |
| Data / Auth / Files | Supabase (Postgres + RLS, Auth, private Storage) |
| AI | Anthropic Claude API, server-side only (Phase 4) |
| Tests | Vitest (unit + database RLS), Playwright (desktop + mobile E2E) |
| Hosting | Vercel + Supabase (EU region) |

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in Supabase keys — see docs/SETUP.md
npm run dev                  # http://localhost:3000
```

Without Supabase credentials the public site works fully; auth forms validate input and clearly explain that authentication isn't connected yet, and private pages redirect to login.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Unit tests (validation, i18n completeness, route guards) |
| `npm run test:db` | Applies all migrations to a throwaway local Postgres and tests RLS + grants as `anon` / `authenticated` |
| `npm run test:e2e` | Playwright at desktop (1440×900) and mobile (Pixel 7); needs `npm run build` first |

Live journey tests (`tests/e2e/*-live.spec.ts`) run when a Supabase instance is available: start one with `npx supabase start`, put its URL/keys in `.env.local`, build, then run with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `MAILPIT_URL=http://127.0.0.1:54324` exported. They are skipped otherwise.
| `npm run db:types` | Regenerates `src/lib/supabase/database.types.ts` from the migrated test DB |

## Project structure

```
src/
  app/
    (marketing)/     public pages: landing, about, pricing, contact, legal
    (auth)/          login, register, forgot/reset password, verify email
    (app)/           signed-in area (dashboard, onboarding, …)
    auth/            Supabase redirect handlers (email links, OAuth)
  components/        ui/ (design system), site/, landing/, auth/, brand/
  config/            routes (protection rules), plans, site config
  lib/
    i18n/            locale config, messages for 5 languages, server + client helpers
    supabase/        browser/server/admin clients, session proxy, generated DB types
    auth/            server actions, session (Data Access Layer), redirect exchange
    security/        Postgres-backed rate limiting
    validation/      zod schemas shared by client and server
  proxy.ts           session refresh + route protection
supabase/
  migrations/        schema, RLS policies, storage bucket + policies
  seed.sql           plans + official source stubs (pending review)
tests/
  unit/  db/  e2e/
docs/                STATUS.md (start here), SETUP.md (credentials & deployment), PHASES.md, ARCHITECTURE.md, screenshots/
assets/              logos, Facebook images, client presentation
```

## Principles

- **No invented government information.** Official sources are stored as `pending_review` and only shown once an admin verifies them.
- **Security first.** RLS on every table, column-level grants (users cannot change their role), server-side checks on every protected page, private storage, rate limiting.
- **Honest UI.** Nothing pretends to work when it doesn't: paid plans say "not available yet", unconnected auth says so.
