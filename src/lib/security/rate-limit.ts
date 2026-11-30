import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * Fixed-window rate limit backed by Postgres (`public.check_rate_limit`), so it holds
 * across serverless instances. Fails open only if the database is unreachable,
 * because Supabase Auth applies its own limits as a second layer.
 */
export async function checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("check_rate_limit", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.error("[rate-limit] check failed", error.message);
      return true;
    }
    return data === true;
  } catch (e) {
    console.error("[rate-limit] unavailable", e);
    return true;
  }
}
