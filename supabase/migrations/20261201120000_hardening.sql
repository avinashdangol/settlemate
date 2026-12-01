-- =============================================================================
-- Harden the rate limiter. check_rate_limit() is callable by anyone (the app
-- calls it before sign-in), so reject unreasonable arguments: very long keys
-- would let a caller bloat the rate_limits table, and zero/negative limits or
-- windows make no sense. App keys are short ("login:<ip>", "write:<uuid>").
-- =============================================================================

create or replace function public.check_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_key is null or char_length(p_key) not between 1 and 200
     or p_limit is null or p_limit not between 1 and 10000
     or p_window_seconds is null or p_window_seconds not between 1 and 86400 then
    raise exception 'invalid rate limit arguments' using errcode = '22023';
  end if;

  insert into public.rate_limits as rl (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update
    set count = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rl.count + 1 end,
        window_start = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then now() else rl.window_start end
  returning count into v_count;
  return v_count <= p_limit;
end;
$$;

-- =============================================================================
-- One settlement plan per user. The app checks before creating one, but two
-- quick clicks or two open tabs could otherwise create a duplicate plan, which
-- would double the progress counts on the dashboard.
-- =============================================================================
create unique index if not exists immigration_checklists_one_plan_idx
  on public.immigration_checklists (user_id) where kind = 'settlement';
