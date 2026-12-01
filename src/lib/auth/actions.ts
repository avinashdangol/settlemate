"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getLocale } from "@/lib/i18n/server";
import { safeNextPath } from "@/config/routes";
import { siteUrl } from "@/lib/utils";
import {
  forgotPasswordSchema,
  loginSchema,
  mapAuthError,
  registerSchema,
  resetPasswordSchema,
  toFieldErrors,
  type AuthErrorKey,
  type FieldErrors,
} from "@/lib/validation/auth";
import { checkRateLimit } from "@/lib/security/rate-limit";

export type AuthFormState = {
  status: "idle" | "error" | "success" | "not_configured";
  error?: AuthErrorKey;
  fieldErrors?: FieldErrors;
  /** Echo non-sensitive input back so the form keeps it after a failed submit. */
  values?: Record<string, string>;
};

const notConfigured: AuthFormState = { status: "not_configured" };

async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = loginSchema.safeParse(raw);
  const values = { email: raw.email ?? "" };
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  if (!isSupabaseConfigured()) return { ...notConfigured, values };

  if (!(await checkRateLimit(`login:${await clientIp()}`, 10, 60))) return { status: "error", error: "rateLimited", values };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error) return { status: "error", error: mapAuthError(error), values };

  redirect(safeNextPath(parsed.data.next));
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = registerSchema.safeParse(raw);
  const values = { email: raw.email ?? "", fullName: raw.fullName ?? "" };
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  if (!isSupabaseConfigured()) return { ...notConfigured, values };

  if (!(await checkRateLimit(`register:${await clientIp()}`, 5, 600))) return { status: "error", error: "rateLimited", values };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: siteUrl("/auth/confirm?next=/onboarding"),
      data: { full_name: parsed.data.fullName, language: await getLocale() },
    },
  });
  if (error) return { status: "error", error: mapAuthError(error), values };

  // With email confirmation on (recommended), there is no session yet.
  if (data.session) redirect("/onboarding");
  redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`);
}

export async function forgotPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = forgotPasswordSchema.safeParse(raw);
  const values = { email: raw.email ?? "" };
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  if (!isSupabaseConfigured()) return { ...notConfigured, values };

  if (!(await checkRateLimit(`forgot:${await clientIp()}`, 5, 600))) return { status: "error", error: "rateLimited", values };

  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: siteUrl("/auth/confirm?next=/reset-password"),
  });
  // Always report success so the form can't be used to discover which emails have accounts.
  return { status: "success", values };
}

export async function resetPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  if (!isSupabaseConfigured()) return notConfigured;

  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { status: "error", error: "generic" };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { status: "error", error: mapAuthError(error) };
  return { status: "success" };
}

export async function resendVerificationAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = forgotPasswordSchema.safeParse(raw);
  const values = { email: raw.email ?? "" };
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  if (!isSupabaseConfigured()) return { ...notConfigured, values };

  if (!(await checkRateLimit(`resend:${await clientIp()}`, 3, 600))) return { status: "error", error: "rateLimited", values };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: siteUrl("/auth/confirm?next=/onboarding") },
  });
  if (error) return { status: "error", error: mapAuthError(error), values };
  return { status: "success", values };
}

export async function signInWithGoogleAction(formData: FormData): Promise<void> {
  if (!isSupabaseConfigured()) redirect("/login?error=not_configured");
  const next = safeNextPath(formData.get("next")?.toString());
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: siteUrl(`/auth/callback?next=${encodeURIComponent(next)}`) },
  });
  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
