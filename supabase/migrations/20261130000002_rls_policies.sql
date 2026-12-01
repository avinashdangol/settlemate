-- =============================================================================
-- Row Level Security
-- Principle: deny by default. Each user can only reach rows where user_id = auth.uid().
-- Admin-only writes go through is_admin(). Privileged columns are protected with
-- column-level grants, so RLS alone is never the only line of defence.
-- =============================================================================

-- Ownership helpers (SECURITY DEFINER so they work inside WITH CHECK without recursion).
create or replace function public.owns_case(p_case_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_case_id is null or exists (
    select 1 from public.immigration_cases c where c.id = p_case_id and c.user_id = auth.uid()
  );
$$;

create or replace function public.owns_checklist(p_checklist_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.immigration_checklists c where c.id = p_checklist_id and c.user_id = auth.uid()
  );
$$;

create or replace function public.owns_document(p_document_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_document_id is null or exists (
    select 1 from public.user_documents d where d.id = p_document_id and d.user_id = auth.uid()
  );
$$;

create or replace function public.owns_conversation(p_conversation_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.ai_conversations c where c.id = p_conversation_id and c.user_id = auth.uid()
  );
$$;

-- Enable RLS everywhere.
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.immigration_cases enable row level security;
alter table public.immigration_case_events enable row level security;
alter table public.immigration_checklists enable row level security;
alter table public.checklist_items enable row level security;
alter table public.user_documents enable row level security;
alter table public.reminders enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.knowledge_articles enable row level security;
alter table public.knowledge_article_sources enable row level security;
alter table public.saved_guides enable row level security;
alter table public.notifications enable row level security;
alter table public.announcements enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.feedback enable row level security;
alter table public.audit_logs enable row level security;
alter table public.rate_limits enable row level security;

-- -----------------------------------------------------------------------------
-- Table privileges. Supabase grants ALL to anon/authenticated by default;
-- we narrow that explicitly so a missing policy can never become a hole.
-- -----------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from anon, authenticated, public;

-- Public, read-only content
grant select on public.knowledge_articles, public.knowledge_sources, public.knowledge_article_sources,
  public.subscription_plans, public.announcements to anon, authenticated;

-- Anyone may send feedback / contact messages (rate limited in the app)
grant insert on public.feedback to anon, authenticated;

-- profiles: users can read their row and update only safe columns (never role / is_demo).
grant select on public.profiles to authenticated;
grant update (full_name, city, nationality, current_situation, arrival_status, immigration_status, help_areas, onboarding_completed_at)
  on public.profiles to authenticated;

grant select, insert, update on public.user_preferences to authenticated;
grant select, insert, update, delete on
  public.immigration_cases, public.immigration_checklists, public.checklist_items,
  public.user_documents, public.reminders, public.ai_conversations, public.saved_guides
  to authenticated;
grant select, insert, delete on public.immigration_case_events to authenticated;
-- AI messages are written by the server with the user's session; users can read and delete their own.
grant select, insert, delete on public.ai_messages to authenticated;
grant select, update on public.notifications to authenticated;
grant select on public.user_subscriptions to authenticated;
grant select on public.feedback to authenticated;   -- admins only, via policy
grant update on public.feedback to authenticated;   -- admins only, via policy
grant select on public.audit_logs to authenticated; -- admins only, via policy

-- Admin content management (policies restrict these to admins)
grant insert, update, delete on public.knowledge_articles, public.knowledge_sources,
  public.knowledge_article_sources, public.announcements to authenticated;
grant update on public.subscription_plans to authenticated;

grant execute on function public.is_admin() to authenticated, anon;
grant execute on function public.owns_case(uuid), public.owns_checklist(uuid), public.owns_document(uuid),
  public.owns_conversation(uuid) to authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to authenticated, anon;
grant execute on function public.log_admin_action(text, text, text, jsonb) to authenticated;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: admins read all" on public.profiles
  for select to authenticated using ((select public.is_admin()));
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- user_preferences
-- -----------------------------------------------------------------------------
create policy "preferences: read own" on public.user_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "preferences: insert own" on public.user_preferences
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "preferences: update own" on public.user_preferences
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- Owner-only tables (select / insert / update / delete own rows)
-- -----------------------------------------------------------------------------
create policy "cases: select own" on public.immigration_cases
  for select to authenticated using (user_id = (select auth.uid()));
create policy "cases: insert own" on public.immigration_cases
  for insert to authenticated with check (user_id = (select auth.uid()) and is_demo = false);
create policy "cases: update own" on public.immigration_cases
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cases: delete own" on public.immigration_cases
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "case events: select own" on public.immigration_case_events
  for select to authenticated using (user_id = (select auth.uid()));
create policy "case events: insert own" on public.immigration_case_events
  for insert to authenticated with check (user_id = (select auth.uid()) and public.owns_case(case_id));
create policy "case events: delete own" on public.immigration_case_events
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "checklists: select own" on public.immigration_checklists
  for select to authenticated using (user_id = (select auth.uid()));
create policy "checklists: insert own" on public.immigration_checklists
  for insert to authenticated with check (user_id = (select auth.uid()) and public.owns_case(case_id));
create policy "checklists: update own" on public.immigration_checklists
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_case(case_id));
create policy "checklists: delete own" on public.immigration_checklists
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "items: select own" on public.checklist_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "items: insert own" on public.checklist_items
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.owns_checklist(checklist_id) and public.owns_document(document_id));
create policy "items: update own" on public.checklist_items
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_checklist(checklist_id) and public.owns_document(document_id));
create policy "items: delete own" on public.checklist_items
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "documents: select own" on public.user_documents
  for select to authenticated using (user_id = (select auth.uid()));
create policy "documents: insert own" on public.user_documents
  for insert to authenticated with check (user_id = (select auth.uid()) and public.owns_case(case_id));
create policy "documents: update own" on public.user_documents
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_case(case_id));
create policy "documents: delete own" on public.user_documents
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "reminders: select own" on public.reminders
  for select to authenticated using (user_id = (select auth.uid()));
create policy "reminders: insert own" on public.reminders
  for insert to authenticated with check (user_id = (select auth.uid()) and public.owns_case(case_id) and is_demo = false);
create policy "reminders: update own" on public.reminders
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_case(case_id));
create policy "reminders: delete own" on public.reminders
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "conversations: select own" on public.ai_conversations
  for select to authenticated using (user_id = (select auth.uid()));
create policy "conversations: insert own" on public.ai_conversations
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "conversations: update own" on public.ai_conversations
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "conversations: delete own" on public.ai_conversations
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "ai messages: select own" on public.ai_messages
  for select to authenticated using (user_id = (select auth.uid()));
create policy "ai messages: insert own" on public.ai_messages
  for insert to authenticated with check (user_id = (select auth.uid()) and public.owns_conversation(conversation_id));
create policy "ai messages: delete own" on public.ai_messages
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "saved guides: select own" on public.saved_guides
  for select to authenticated using (user_id = (select auth.uid()));
create policy "saved guides: insert own" on public.saved_guides
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "saved guides: delete own" on public.saved_guides
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "notifications: select own" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications: mark own read" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- Notifications may only change their read state from the client.
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "subscriptions: select own" on public.user_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "subscriptions: admins read" on public.user_subscriptions
  for select to authenticated using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- Public content. Everyone reads published content; admins manage it.
-- -----------------------------------------------------------------------------
create policy "articles: read published" on public.knowledge_articles
  for select to anon, authenticated using (status = 'published');
create policy "articles: admins read all" on public.knowledge_articles
  for select to authenticated using ((select public.is_admin()));
create policy "articles: admins insert" on public.knowledge_articles
  for insert to authenticated with check ((select public.is_admin()));
create policy "articles: admins update" on public.knowledge_articles
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "articles: admins delete" on public.knowledge_articles
  for delete to authenticated using ((select public.is_admin()));

create policy "sources: read verified" on public.knowledge_sources
  for select to anon, authenticated using (verification_status = 'verified');
create policy "sources: admins read all" on public.knowledge_sources
  for select to authenticated using ((select public.is_admin()));
create policy "sources: admins insert" on public.knowledge_sources
  for insert to authenticated with check ((select public.is_admin()));
create policy "sources: admins update" on public.knowledge_sources
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "sources: admins delete" on public.knowledge_sources
  for delete to authenticated using ((select public.is_admin()));

create policy "article sources: read" on public.knowledge_article_sources
  for select to anon, authenticated using (true);
create policy "article sources: admins write" on public.knowledge_article_sources
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "announcements: read live" on public.announcements
  for select to anon, authenticated
  using (is_published and starts_at <= now() and (ends_at is null or ends_at > now()));
create policy "announcements: admins read all" on public.announcements
  for select to authenticated using ((select public.is_admin()));
create policy "announcements: admins insert" on public.announcements
  for insert to authenticated with check ((select public.is_admin()));
create policy "announcements: admins update" on public.announcements
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "announcements: admins delete" on public.announcements
  for delete to authenticated using ((select public.is_admin()));

create policy "plans: read public" on public.subscription_plans
  for select to anon, authenticated using (is_public);
create policy "plans: admins read all" on public.subscription_plans
  for select to authenticated using ((select public.is_admin()));
create policy "plans: admins update" on public.subscription_plans
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- Feedback: anyone can submit (as themselves or anonymously); only admins read/triage.
-- -----------------------------------------------------------------------------
create policy "feedback: anon insert" on public.feedback
  for insert to anon with check (user_id is null and status = 'new');
create policy "feedback: user insert" on public.feedback
  for insert to authenticated with check ((user_id is null or user_id = (select auth.uid())) and status = 'new');
create policy "feedback: admins read" on public.feedback
  for select to authenticated using ((select public.is_admin()));
create policy "feedback: admins update" on public.feedback
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Audit log: admins can read; inserts only via log_admin_action() or the service role.
create policy "audit: admins read" on public.audit_logs
  for select to authenticated using ((select public.is_admin()));

-- rate_limits: no policies → no direct access; only check_rate_limit() (security definer).
