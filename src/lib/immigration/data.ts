import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Read helpers for the immigration module. Every query runs as the signed-in
 * user, so RLS limits results to their own rows; the explicit user_id filters
 * are for index use and clarity, not security.
 */

export async function listCases(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("immigration_cases")
    .select("id, title, application_type, current_stage, voivodeship, next_follow_up_on, is_active, is_demo, updated_at")
    .eq("user_id", userId)
    .order("is_active", { ascending: false })
    .order("updated_at", { ascending: false });
  return data ?? [];
}

export async function getCase(caseId: string) {
  const supabase = await createSupabaseServerClient();
  const [c, events] = await Promise.all([
    supabase.from("immigration_cases").select("*").eq("id", caseId).maybeSingle(),
    supabase
      .from("immigration_case_events")
      .select("id, stage, note, occurred_on, created_at")
      .eq("case_id", caseId)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  if (!c.data) return null;
  return { ...c.data, events: events.data ?? [] };
}

export type ChecklistSummary = Awaited<ReturnType<typeof listChecklists>>[number];

export async function listChecklists(userId: string, opts: { caseId?: string } = {}) {
  const supabase = await createSupabaseServerClient();
  let q = supabase
    .from("immigration_checklists")
    .select("id, title, case_id, template_key, created_at")
    .eq("user_id", userId)
    .eq("kind", "immigration")
    .order("created_at", { ascending: false });
  if (opts.caseId) q = q.eq("case_id", opts.caseId);
  const { data: lists } = await q;
  if (!lists?.length) return [];
  const { data: items } = await supabase
    .from("checklist_items")
    .select("checklist_id, completed_at")
    .in(
      "checklist_id",
      lists.map((l) => l.id),
    );
  return lists.map((l) => {
    const mine = (items ?? []).filter((i) => i.checklist_id === l.id);
    return { ...l, total: mine.length, done: mine.filter((i) => i.completed_at).length };
  });
}

export async function getChecklist(checklistId: string) {
  const supabase = await createSupabaseServerClient();
  const [list, items] = await Promise.all([
    supabase.from("immigration_checklists").select("id, title, kind, case_id, template_key").eq("id", checklistId).maybeSingle(),
    supabase
      .from("checklist_items")
      .select("id, title, description, category, is_required, is_legal_requirement, document_id, is_uploaded, notes, position, completed_at")
      .eq("checklist_id", checklistId)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);
  if (!list.data) return null;
  return { ...list.data, items: items.data ?? [] };
}

export type ChecklistItem = NonNullable<Awaited<ReturnType<typeof getChecklist>>>["items"][number];

export async function getPlan(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("immigration_checklists")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "settlement")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return data ? getChecklist(data.id) : null;
}

export async function listReminders(userId: string, opts: { caseId?: string } = {}) {
  const supabase = await createSupabaseServerClient();
  let q = supabase
    .from("reminders")
    .select("id, type, title, notes, due_at, notify_days_before, completed_at, case_id, is_demo")
    .eq("user_id", userId)
    .order("due_at", { ascending: true });
  if (opts.caseId) q = q.eq("case_id", opts.caseId);
  const { data } = await q;
  const now = Date.now();
  return (data ?? []).map((r) => ({ ...r, overdue: !r.completed_at && new Date(r.due_at).getTime() < now }));
}
export type ReminderRow = Awaited<ReturnType<typeof listReminders>>[number];

export async function listDocuments(userId: string, opts: { caseId?: string; category?: string } = {}) {
  const supabase = await createSupabaseServerClient();
  let q = supabase
    .from("user_documents")
    .select("id, title, category, description, mime_type, size_bytes, expires_on, case_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (opts.caseId) q = q.eq("case_id", opts.caseId);
  if (opts.category) q = q.eq("category", opts.category);
  const { data } = await q;
  return data ?? [];
}
export type DocumentRow = Awaited<ReturnType<typeof listDocuments>>[number];

/** Minimal case list for "link to application" selects. */
export async function caseOptions(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("immigration_cases")
    .select("id, title, application_type")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("updated_at", { ascending: false });
  return data ?? [];
}
export type CaseOption = Awaited<ReturnType<typeof caseOptions>>[number];
