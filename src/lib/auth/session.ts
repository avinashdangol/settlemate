import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Tables } from "@/lib/supabase/database.types";

export type SessionUser = {
  id: string;
  email: string | null;
  emailVerified: boolean;
  profile: Pick<Tables<"profiles">, "full_name" | "role" | "onboarding_completed_at" | "city" | "is_demo"> | null;
};

/**
 * Data Access Layer: the single place that resolves the current user on the server.
 * Uses getUser() (verified with the Auth server), never the unverified cookie session.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, onboarding_completed_at, city, is_demo")
    .eq("id", data.user.id)
    .maybeSingle();

  return {
    id: data.user.id,
    email: data.user.email ?? null,
    emailVerified: Boolean(data.user.email_confirmed_at),
    profile: profile ?? null,
  };
});

/** For protected pages: returns the user or redirects to login. */
export async function requireUser(nextPath = "/dashboard"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** For admin pages and actions. Role comes from the database, never from the client. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin");
  if (user.profile?.role !== "admin") redirect("/dashboard");
  return user;
}
