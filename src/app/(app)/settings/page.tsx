import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import { DataSection, DeleteAccountSection, SettingsForm } from "@/components/profile/settings-form";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.settings.title };
}

export default async function SettingsPage() {
  const [user, { m, locale }] = await Promise.all([requireUser("/settings"), getMessages()]);
  const supabase = await createSupabaseServerClient();
  const { data: prefs } = await supabase
    .from("user_preferences")
    .select("language, email_reminders, product_updates, ai_document_consent")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title={m.settings.title} subtitle={m.settings.subtitle} />
      <SettingsForm
        initial={{
          language: prefs?.language ?? locale,
          emailReminders: prefs?.email_reminders ?? true,
          productUpdates: prefs?.product_updates ?? false,
          aiDocumentConsent: prefs?.ai_document_consent ?? false,
        }}
      />
      <DataSection />
      <DeleteAccountSection />
    </div>
  );
}
