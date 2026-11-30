-- =============================================================================
-- Development seed data. Safe to re-run. NOT for production user data.
-- Demo rows are flagged with is_demo = true so they are never confused with real data.
-- =============================================================================

-- Subscription plans. Prices are intentionally NULL: pricing is not approved yet.
insert into public.subscription_plans (code, name, description, price_monthly_minor, features, limits, is_public, is_available, sort_order)
values
  ('free', 'Free', 'For getting started.', 0,
    '["Basic guides", "Limited AI questions", "Basic settlement checklist"]',
    '{"ai_messages_per_day": 10, "documents": 10, "active_cases": 1}', true, true, 1),
  ('plus', 'Plus', 'For people with an active application.', null,
    '["More AI questions", "Immigration case tracking", "Personalised settlement plan"]',
    '{"ai_messages_per_day": 50, "documents": 50, "active_cases": 3}', true, false, 2),
  ('premium', 'Premium', 'For managing everything in one place.', null,
    '["Higher AI limits", "Advanced reminders", "Document organisation", "Additional personalised features"]',
    '{"ai_messages_per_day": 200, "documents": 200, "active_cases": 10}', true, false, 3),
  ('business', 'Business', 'Future services for employers and relocation agencies.', null,
    '["For employers and relocation agencies"]', '{}', false, false, 4)
on conflict (code) do update set
  name = excluded.name, description = excluded.description, features = excluded.features,
  limits = excluded.limits, is_public = excluded.is_public, sort_order = excluded.sort_order;

-- Official sources. Root domains only; every source starts as pending_review and
-- is only shown to users after an admin has opened it and marked it verified.
insert into public.knowledge_sources (name, url, publisher, source_type, language)
values
  ('Serwis Rzeczypospolitej Polskiej (gov.pl)', 'https://www.gov.pl', 'Government of the Republic of Poland', 'official_government', 'pl'),
  ('Urząd do Spraw Cudzoziemców (UdSC)', 'https://www.gov.pl/web/udsc', 'Office for Foreigners', 'official_government', 'pl'),
  ('Zakład Ubezpieczeń Społecznych (ZUS)', 'https://www.zus.pl', 'Social Insurance Institution', 'official_government', 'pl'),
  ('Narodowy Fundusz Zdrowia (NFZ)', 'https://www.nfz.gov.pl', 'National Health Fund', 'official_government', 'pl')
on conflict (url) do nothing;
