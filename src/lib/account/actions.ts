"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth/session";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n/config";
import { profileFormToObject, profileSchema } from "@/lib/validation/profile";
import type { TablesUpdate } from "@/lib/supabase/database.types";

export type ActionState = {
  status: "idle" | "success" | "error";
  error?: string;
  fieldErrors?: Record<string, string>;
};

async function setLocaleCookie(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

function fieldErrorsOf(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of error.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

async function saveProfile(formData: FormData, completeOnboarding: boolean): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(profileFormToObject(formData));
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error) };
  const d = parsed.data;

  const supabase = await createSupabaseServerClient();
  const update: TablesUpdate<"profiles"> = {
    city: d.city,
    nationality: d.nationality,
    current_situation: d.currentSituation,
    arrival_status: d.arrivalStatus,
    immigration_status: d.immigrationStatus,
    help_areas: d.helpAreas,
  };
  if (formData.has("fullName")) update.full_name = d.fullName;
  if (completeOnboarding) update.onboarding_completed_at = new Date().toISOString();

  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) {
    console.error("[profile] update failed", error.code);
    return { status: "error", error: "generic" };
  }

  if (d.language) {
    await supabase.from("user_preferences").update({ language: d.language }).eq("user_id", user.id);
    await setLocaleCookie(d.language);
  }
  revalidatePath("/", "layout");
  return { status: "success" };
}

export async function completeOnboardingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const result = await saveProfile(formData, true);
  if (result.status === "success") redirect("/dashboard");
  return result;
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return saveProfile(formData, false);
}

const settingsSchema = z.object({
  language: z.string().refine(isLocale),
  emailReminders: z.boolean(),
  productUpdates: z.boolean(),
  aiDocumentConsent: z.boolean(),
});

export async function updateSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/settings");
  const parsed = settingsSchema.safeParse({
    language: formData.get("language"),
    emailReminders: formData.get("emailReminders") === "on",
    productUpdates: formData.get("productUpdates") === "on",
    aiDocumentConsent: formData.get("aiDocumentConsent") === "on",
  });
  if (!parsed.success) return { status: "error", error: "generic" };

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from("user_preferences")
    .select("ai_document_consent")
    .eq("user_id", user.id)
    .maybeSingle();

  const consentChanged = current?.ai_document_consent !== parsed.data.aiDocumentConsent;
  const { error } = await supabase
    .from("user_preferences")
    .update({
      language: parsed.data.language,
      email_reminders: parsed.data.emailReminders,
      product_updates: parsed.data.productUpdates,
      ai_document_consent: parsed.data.aiDocumentConsent,
      // Record when consent was given; clear the timestamp when withdrawn.
      ...(consentChanged ? { ai_document_consent_at: parsed.data.aiDocumentConsent ? new Date().toISOString() : null } : {}),
    })
    .eq("user_id", user.id);
  if (error) return { status: "error", error: "generic" };

  await setLocaleCookie(parsed.data.language);
  revalidatePath("/", "layout");
  return { status: "success" };
}

/**
 * GDPR erasure. Deletes stored files, then the auth user; every table cascades from auth.users.
 * Requires the service role key (server only) because users cannot delete auth records themselves.
 */
export async function deleteAccountAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("/settings");
  if (formData.get("confirm") !== "DELETE") return { status: "error", error: "mismatch" };
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { status: "error", error: "unavailable" };

  const admin = createSupabaseAdminClient();

  // Remove every stored document object in the user's folder (paginated). Stop if a
  // removal fails, otherwise the same page would be listed again forever.
  for (let page = 0; page < 1000; page++) {
    const { data: objects, error } = await admin.storage.from("user-documents").list(user.id, { limit: 100 });
    if (error || !objects?.length) break;
    const { error: removeError } = await admin.storage.from("user-documents").remove(objects.map((o) => `${user.id}/${o.name}`));
    if (removeError) {
      console.error("[account] file removal failed", removeError.message);
      return { status: "error", error: "failed" };
    }
    if (objects.length < 100) break;
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[account] delete failed", error.message);
    return { status: "error", error: "failed" };
  }

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/?account=deleted");
}
