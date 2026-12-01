"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "./config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** Persist the chosen language in a cookie and, for signed-in users, in their preferences. */
export async function setLocaleAction(locale: string): Promise<{ ok: boolean }> {
  if (!isLocale(locale)) return { ok: false };

  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await supabase.from("user_preferences").update({ language: locale }).eq("user_id", data.user.id);
    }
  }
  return { ok: true };
}
