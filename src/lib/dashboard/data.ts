import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Locale } from "@/lib/i18n/config";

/** Everything the dashboard needs, fetched in parallel. RLS limits each query to the user's rows. */
export async function getDashboardData(userId: string, locale: Locale) {
  const supabase = await createSupabaseServerClient();
  const nowIso = new Date().toISOString();

  const [profile, activeCase, checklistItems, documents, reminders, savedGuides, conversations, announcements] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, city, nationality, current_situation, arrival_status, immigration_status, help_areas, onboarding_completed_at, is_demo")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("immigration_cases")
      .select("id, title, application_type, current_stage, next_follow_up_on, voivodeship, updated_at")
      .eq("user_id", userId)
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("checklist_items")
      .select("id, completed_at, immigration_checklists!inner(kind)")
      .eq("user_id", userId)
      .eq("immigration_checklists.kind", "settlement"),
    supabase.from("user_documents").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase
      .from("reminders")
      .select("id, title, type, due_at")
      .eq("user_id", userId)
      .is("completed_at", null)
      .order("due_at", { ascending: true })
      .limit(5),
    supabase.from("saved_guides").select("guide_slug, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(5),
    supabase.from("ai_conversations").select("id, title, updated_at").eq("user_id", userId).order("updated_at", { ascending: false }).limit(3),
    supabase
      .from("announcements")
      .select("id, title, body, severity, link, locale")
      .lte("starts_at", nowIso)
      .or(`locale.is.null,locale.eq.${locale}`)
      .order("starts_at", { ascending: false })
      .limit(3),
  ]);

  const items = checklistItems.data ?? [];
  return {
    profile: profile.data,
    activeCase: activeCase.data,
    checklist: { total: items.length, done: items.filter((i) => i.completed_at).length },
    documentCount: documents.count ?? 0,
    reminders: (reminders.data ?? []).map((r) => ({ ...r, overdue: new Date(r.due_at).getTime() < Date.now() })),
    savedGuides: savedGuides.data ?? [],
    conversations: conversations.data ?? [],
    announcements: announcements.data ?? [],
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
