import "server-only";
import { requireUser } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Common preamble for every write in the immigration module: a verified user,
 * a per-user write budget, and a Supabase client that acts as that user so RLS
 * applies to every query.
 */
export async function writeContext(bucket: "write" | "upload" = "write") {
  const user = await requireUser();
  const allowed =
    bucket === "upload"
      ? await checkRateLimit(`upload:${user.id}`, 20, 600)
      : await checkRateLimit(`write:${user.id}`, 120, 60);
  const supabase = await createSupabaseServerClient();
  return { user, supabase, allowed };
}
