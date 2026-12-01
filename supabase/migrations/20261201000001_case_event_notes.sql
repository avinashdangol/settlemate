-- =============================================================================
-- Phase 3: case stage updates with notes.
-- A stage change is recorded by the record_case_stage trigger; the app then adds
-- the user's note and date to that event. Users may only edit those two columns,
-- and only on their own events.
-- =============================================================================

alter table public.immigration_case_events
  add constraint immigration_case_events_stage_check check (
    stage in (
      'preparing_documents', 'application_submitted', 'waiting_for_appointment', 'fingerprints_completed',
      'under_review', 'additional_documents_requested', 'decision_issued', 'card_collection',
      'completed', 'appeal_in_progress', 'other'
    )
  );

grant update (note, occurred_on) on public.immigration_case_events to authenticated;

create policy "case events: update own" on public.immigration_case_events
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.owns_case(case_id));
