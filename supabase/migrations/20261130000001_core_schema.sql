-- =============================================================================
-- SettleMate core schema
-- Conventions: UUID primary keys, created_at/updated_at on mutable tables,
-- text + CHECK constraints instead of Postgres enums (easier to evolve),
-- every user-owned table carries user_id for simple, index-backed RLS.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles — one row per auth user. Role changes are NOT possible from the
--    client: authenticated users only get column-level UPDATE on safe columns.
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  role text not null default 'user' check (role in ('user', 'admin')),
  city text check (char_length(city) <= 80),
  nationality text check (char_length(nationality) <= 80),
  current_situation text check (
    current_situation in ('student', 'employee', 'business_owner', 'family_member', 'job_seeker', 'other')
  ),
  arrival_status text check (arrival_status in ('in_poland', 'planning_to_move')),
  immigration_status text check (
    immigration_status in ('visa', 'temporary_residence', 'permanent_residence', 'eu_residence', 'other', 'not_sure')
  ),
  help_areas text[] not null default '{}' check (
    help_areas <@ array['immigration', 'jobs', 'housing', 'government', 'healthcare', 'banking', 'language', 'business', 'education', 'family']::text[]
  ),
  onboarding_completed_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role) where role = 'admin';
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Admin check used by RLS. SECURITY DEFINER so it can read profiles without recursion.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. user_preferences
-- -----------------------------------------------------------------------------
create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  language text not null default 'en' check (language in ('en', 'pl', 'ne', 'hi', 'uk')),
  timezone text not null default 'Europe/Warsaw',
  email_reminders boolean not null default true,
  product_updates boolean not null default false,
  -- Explicit, revocable consent before any document content is sent to an AI model.
  ai_document_consent boolean not null default false,
  ai_document_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger user_preferences_updated_at before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. immigration_cases — a user's own application, tracked manually.
-- -----------------------------------------------------------------------------
create table public.immigration_cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text check (char_length(title) <= 120),
  application_type text not null check (
    application_type in (
      'temporary_residence', 'permanent_residence', 'eu_long_term_resident', 'work_permit',
      'student_residence', 'family_reunification', 'visa', 'residence_renewal',
      'change_of_employer', 'appeal', 'other'
    )
  ),
  voivodeship text check (
    voivodeship in (
      'dolnoslaskie', 'kujawsko_pomorskie', 'lubelskie', 'lubuskie', 'lodzkie', 'malopolskie',
      'mazowieckie', 'opolskie', 'podkarpackie', 'podlaskie', 'pomorskie', 'slaskie',
      'swietokrzyskie', 'warminsko_mazurskie', 'wielkopolskie', 'zachodniopomorskie'
    )
  ),
  office_name text check (char_length(office_name) <= 200),
  submitted_on date,
  fingerprint_appointment_at timestamptz,
  current_stage text not null default 'preparing_documents' check (
    current_stage in (
      'preparing_documents', 'application_submitted', 'waiting_for_appointment', 'fingerprints_completed',
      'under_review', 'additional_documents_requested', 'decision_issued', 'card_collection',
      'completed', 'appeal_in_progress', 'other'
    )
  ),
  case_reference text check (char_length(case_reference) <= 80),
  notes text check (char_length(notes) <= 5000),
  next_follow_up_on date,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index immigration_cases_user_idx on public.immigration_cases (user_id, is_active, updated_at desc);
create trigger immigration_cases_updated_at before update on public.immigration_cases
  for each row execute function public.set_updated_at();

-- Stage history: every stage change is recorded so users can see their own timeline.
create table public.immigration_case_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.immigration_cases (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  stage text not null,
  note text check (char_length(note) <= 1000),
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index immigration_case_events_case_idx on public.immigration_case_events (case_id, occurred_on desc);

-- -----------------------------------------------------------------------------
-- 4/5. Checklists. kind = 'immigration' (documents for an application) or
--      'settlement' (the personal /my-plan checklist).
-- -----------------------------------------------------------------------------
create table public.immigration_checklists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  case_id uuid references public.immigration_cases (id) on delete cascade,
  kind text not null default 'immigration' check (kind in ('immigration', 'settlement')),
  title text not null check (char_length(title) between 1 and 160),
  template_key text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index immigration_checklists_user_idx on public.immigration_checklists (user_id, kind);
create index immigration_checklists_case_idx on public.immigration_checklists (case_id);
create trigger immigration_checklists_updated_at before update on public.immigration_checklists
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. user_documents — metadata only; files live in the private storage bucket.
-- -----------------------------------------------------------------------------
create table public.user_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  case_id uuid references public.immigration_cases (id) on delete set null,
  category text not null default 'other' check (
    category in (
      'passport', 'residence_permit', 'employment_contract', 'work_permit',
      'university_diploma', 'insurance', 'rental_agreement', 'other'
    )
  ),
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 1000),
  storage_path text not null unique,
  mime_type text not null check (
    mime_type in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic')
  ),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  expires_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The object key must live in the owner's folder: <user_id>/<uuid>.<ext>
  constraint user_documents_path_owner check (split_part(storage_path, '/', 1) = user_id::text)
);
create index user_documents_user_idx on public.user_documents (user_id, created_at desc);
create index user_documents_case_idx on public.user_documents (case_id);
create trigger user_documents_updated_at before update on public.user_documents
  for each row execute function public.set_updated_at();

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  checklist_id uuid not null references public.immigration_checklists (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text check (char_length(description) <= 2000),
  -- Settlement checklist grouping: before_arrival, first_week, first_month, long_term, custom
  category text check (char_length(category) <= 40),
  is_required boolean not null default false,
  -- true only for items backed by a verified legal requirement; everything else is a suggestion.
  is_legal_requirement boolean not null default false,
  document_id uuid references public.user_documents (id) on delete set null,
  is_uploaded boolean not null default false,
  notes text check (char_length(notes) <= 2000),
  position integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index checklist_items_checklist_idx on public.checklist_items (checklist_id, position);
create index checklist_items_user_idx on public.checklist_items (user_id);
create trigger checklist_items_updated_at before update on public.checklist_items
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. reminders — user-entered dates. We never compute legal deadlines.
-- -----------------------------------------------------------------------------
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  case_id uuid references public.immigration_cases (id) on delete set null,
  type text not null check (
    type in ('appointment', 'document_deadline', 'passport_expiry', 'permit_expiry', 'follow_up', 'other')
  ),
  title text not null check (char_length(title) between 1 and 160),
  notes text check (char_length(notes) <= 2000),
  due_at timestamptz not null,
  notify_days_before smallint not null default 3 check (notify_days_before between 0 and 90),
  completed_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reminders_user_due_idx on public.reminders (user_id, due_at) where completed_at is null;
create trigger reminders_updated_at before update on public.reminders
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8/9. AI conversations and messages
-- -----------------------------------------------------------------------------
create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'New conversation' check (char_length(title) <= 160),
  language text not null default 'en' check (language in ('en', 'pl', 'ne', 'hi', 'uk')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ai_conversations_user_idx on public.ai_conversations (user_id, updated_at desc);
create trigger ai_conversations_updated_at before update on public.ai_conversations
  for each row execute function public.set_updated_at();

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 20000),
  -- [{ title, url, retrieved_at, source_id }]
  sources jsonb not null default '[]'::jsonb,
  model text,
  input_tokens integer check (input_tokens >= 0),
  output_tokens integer check (output_tokens >= 0),
  created_at timestamptz not null default now()
);
create index ai_messages_conversation_idx on public.ai_messages (conversation_id, created_at);
create index ai_messages_user_created_idx on public.ai_messages (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 10/11. Knowledge base (RAG-ready): sources and articles.
-- -----------------------------------------------------------------------------
create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 200),
  url text not null unique check (url ~ '^https://'),
  publisher text check (char_length(publisher) <= 200),
  source_type text not null default 'official_government' check (
    source_type in ('official_government', 'official_eu', 'public_institution', 'other_verified')
  ),
  language text not null default 'pl',
  -- A source is only cited to users once an admin has verified it.
  verification_status text not null default 'pending_review' check (
    verification_status in ('pending_review', 'verified', 'broken', 'retired')
  ),
  last_checked_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger knowledge_sources_updated_at before update on public.knowledge_sources
  for each row execute function public.set_updated_at();

create table public.knowledge_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  locale text not null default 'en' check (locale in ('en', 'pl', 'ne', 'hi', 'uk')),
  category text not null check (
    category in ('immigration', 'jobs', 'housing', 'government', 'healthcare', 'banking', 'language', 'business', 'everyday')
  ),
  title text not null check (char_length(title) between 1 and 200),
  summary text check (char_length(summary) <= 500),
  body text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  last_reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  search_vector tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(body, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (slug, locale)
);
create index knowledge_articles_published_idx on public.knowledge_articles (status, category, locale);
create index knowledge_articles_search_idx on public.knowledge_articles using gin (search_vector);
create trigger knowledge_articles_updated_at before update on public.knowledge_articles
  for each row execute function public.set_updated_at();

create table public.knowledge_article_sources (
  article_id uuid not null references public.knowledge_articles (id) on delete cascade,
  source_id uuid not null references public.knowledge_sources (id) on delete cascade,
  primary key (article_id, source_id)
);
create index knowledge_article_sources_source_idx on public.knowledge_article_sources (source_id);

-- -----------------------------------------------------------------------------
-- 12. saved_guides — guides are addressed by slug (they may be DB or file based).
-- -----------------------------------------------------------------------------
create table public.saved_guides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  guide_slug text not null check (guide_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now(),
  unique (user_id, guide_slug)
);

-- -----------------------------------------------------------------------------
-- 13. notifications (per user) + announcements (global, admin-managed)
-- -----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null default 'info' check (type in ('info', 'reminder', 'case_update', 'system')),
  title text not null check (char_length(title) <= 200),
  body text check (char_length(body) <= 2000),
  link text check (link is null or link ~ '^/'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 200),
  body text not null check (char_length(body) <= 4000),
  locale text check (locale in ('en', 'pl', 'ne', 'hi', 'uk')),
  severity text not null default 'info' check (severity in ('info', 'important')),
  link text,
  is_published boolean not null default false,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index announcements_live_idx on public.announcements (is_published, starts_at);
create trigger announcements_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 14/15. Subscriptions (no payment provider yet — structure only)
-- -----------------------------------------------------------------------------
create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z_]+$'),
  name text not null,
  description text,
  -- Minor units (grosze). NULL = price not announced yet.
  price_monthly_minor integer check (price_monthly_minor >= 0),
  currency text not null default 'PLN',
  features jsonb not null default '[]'::jsonb,
  -- e.g. {"ai_messages_per_day": 10, "documents": 10}
  limits jsonb not null default '{}'::jsonb,
  is_public boolean not null default true,
  is_available boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger subscription_plans_updated_at before update on public.subscription_plans
  for each row execute function public.set_updated_at();

create table public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid not null references public.subscription_plans (id),
  status text not null default 'active' check (status in ('active', 'trialing', 'past_due', 'canceled')),
  current_period_end timestamptz,
  provider text,
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- At most one non-canceled subscription per user.
create unique index user_subscriptions_one_live_idx on public.user_subscriptions (user_id) where status <> 'canceled';
create trigger user_subscriptions_updated_at before update on public.user_subscriptions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 16. feedback (also used by the contact form; anonymous submissions allowed)
-- -----------------------------------------------------------------------------
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text check (char_length(name) <= 120),
  email text check (email is null or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  category text not null default 'general' check (category in ('general', 'bug', 'content', 'feature', 'contact', 'ai_answer')),
  message text not null check (char_length(message) between 5 and 5000),
  page_path text check (char_length(page_path) <= 300),
  status text not null default 'new' check (status in ('new', 'reviewed', 'closed')),
  created_at timestamptz not null default now()
);
create index feedback_status_idx on public.feedback (status, created_at desc);

-- -----------------------------------------------------------------------------
-- Security infrastructure: audit log + rate limiting
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_table text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);

-- Fixed-window rate limiter that works across serverless instances.
-- Returns true when the call is allowed. Keys are namespaced by the caller (e.g. "ai:<user_id>").
create or replace function public.check_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.rate_limits as rl (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update
    set count = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rl.count + 1 end,
        window_start = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then now() else rl.window_start end
  returning count into v_count;
  return v_count <= p_limit;
end;
$$;

-- Audit helper callable by trusted server code / admin flows.
create or replace function public.log_admin_action(p_action text, p_target_table text, p_target_id text, p_metadata jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  insert into public.audit_logs (actor_id, action, target_table, target_id, metadata)
  values (auth.uid(), p_action, p_target_table, p_target_id, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

-- -----------------------------------------------------------------------------
-- New user bootstrap: profile, preferences, free plan.
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lang text := coalesce(new.raw_user_meta_data ->> 'language', 'en');
  v_free uuid;
begin
  if v_lang not in ('en', 'pl', 'ne', 'hi', 'uk') then
    v_lang := 'en';
  end if;

  insert into public.profiles (id, full_name)
  values (new.id, left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120))
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id, language)
  values (new.id, v_lang)
  on conflict (user_id) do nothing;

  select id into v_free from public.subscription_plans where code = 'free';
  if v_free is not null then
    insert into public.user_subscriptions (user_id, plan_id, status) values (new.id, v_free, 'active');
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep stage history automatically.
create or replace function public.record_case_stage()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.current_stage is distinct from old.current_stage then
    insert into public.immigration_case_events (case_id, user_id, stage)
    values (new.id, new.user_id, new.current_stage);
  end if;
  return new;
end;
$$;

create trigger immigration_cases_stage_history
  after insert or update of current_stage on public.immigration_cases
  for each row execute function public.record_case_stage();
