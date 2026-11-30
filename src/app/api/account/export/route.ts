import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { checkRateLimit } from "@/lib/security/rate-limit";

/**
 * GDPR data export: everything we store about the signed-in user, as JSON.
 * Reads go through the user's own session, so RLS guarantees only their rows are returned.
 */
const USER_TABLES = [
  ["user_preferences", "user_id"],
  ["immigration_cases", "user_id"],
  ["immigration_case_events", "user_id"],
  ["immigration_checklists", "user_id"],
  ["checklist_items", "user_id"],
  ["user_documents", "user_id"],
  ["reminders", "user_id"],
  ["ai_conversations", "user_id"],
  ["ai_messages", "user_id"],
  ["saved_guides", "user_id"],
  ["notifications", "user_id"],
  ["user_subscriptions", "user_id"],
] as const;

export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (!(await checkRateLimit(`export:${auth.user.id}`, 5, 3600))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle();
  const out: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    account: { id: auth.user.id, email: auth.user.email, created_at: auth.user.created_at },
    profile,
  };
  for (const [table, column] of USER_TABLES) {
    const { data } = await supabase.from(table).select("*").eq(column, auth.user.id);
    out[table] = data ?? [];
  }

  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="settlemate-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
