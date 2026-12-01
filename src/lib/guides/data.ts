import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Slugs of the guides the user saved (RLS limits rows to their own). */
export async function savedGuideSlugs(userId: string): Promise<Set<string>> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("saved_guides").select("guide_slug").eq("user_id", userId);
  return new Set((data ?? []).map((r) => r.guide_slug));
}
