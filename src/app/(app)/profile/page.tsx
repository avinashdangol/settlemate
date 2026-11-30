import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/profile/profile-form";
import { PageHeader } from "@/components/app/page-header";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.profilePage.title };
}

export default async function ProfilePage() {
  const [user, { m }] = await Promise.all([requireUser("/profile"), getMessages()]);
  const supabase = await createSupabaseServerClient();
  const { data: p } = await supabase
    .from("profiles")
    .select("full_name, city, nationality, current_situation, arrival_status, immigration_status, help_areas")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title={m.profilePage.title} subtitle={m.profilePage.subtitle} />
      <ProfileForm
        initial={{
          fullName: p?.full_name ?? "",
          email: user.email ?? "",
          city: p?.city ?? "",
          nationality: p?.nationality ?? "",
          currentSituation: p?.current_situation ?? "",
          arrivalStatus: p?.arrival_status ?? "",
          immigrationStatus: p?.immigration_status ?? "",
          helpAreas: p?.help_areas ?? [],
        }}
      />
    </div>
  );
}
