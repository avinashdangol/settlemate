import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { safeNextPath } from "@/config/routes";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";

const OTP_TYPES: EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

/**
 * Completes an auth redirect from Supabase. Handles both
 *  - PKCE links / OAuth (`?code=…`), and
 *  - token-hash email links (`?token_hash=…&type=…`).
 * Then restores the user's saved language and sends them on to `next`.
 */
export async function completeAuthRedirect(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const isRecovery = type === "recovery" || next === "/reset-password";

  const fail = () =>
    NextResponse.redirect(new URL(isRecovery ? "/reset-password?error=invalid_link" : "/verify-email?status=failed", origin));

  if (!isSupabaseConfigured()) return fail();
  const supabase = await createSupabaseServerClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return fail();
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) return fail();
  } else {
    return fail();
  }

  const response = NextResponse.redirect(new URL(next, origin));

  // Restore the language the user chose in their account.
  const { data } = await supabase.auth.getUser();
  if (data.user) {
    const { data: prefs } = await supabase.from("user_preferences").select("language").eq("user_id", data.user.id).maybeSingle();
    if (prefs && isLocale(prefs.language)) {
      response.cookies.set(LOCALE_COOKIE, prefs.language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    }
  }
  return response;
}
