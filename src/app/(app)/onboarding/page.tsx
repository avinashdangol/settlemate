import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OnboardingForm } from "@/components/profile/onboarding-form";

export const metadata: Metadata = { title: "Onboarding" };

export default async function OnboardingPage() {
  const [user, { m }] = await Promise.all([requireUser("/onboarding"), getMessages()]);
  const supabase = await createSupabaseServerClient();
  const { data: p } = await supabase
    .from("profiles")
    .select("city, nationality, current_situation, arrival_status, immigration_status, help_areas")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-bold">{m.onboarding.title}</h1>
      <p className="mt-2 text-muted-foreground">{m.onboarding.subtitle}</p>
      <div className="mt-8">
        <OnboardingForm
          initial={{
            city: p?.city ?? "",
            nationality: p?.nationality ?? "",
            currentSituation: p?.current_situation ?? "",
            arrivalStatus: p?.arrival_status ?? "",
            immigrationStatus: p?.immigration_status ?? "",
            helpAreas: p?.help_areas ?? [],
          }}
        />
      </div>
    </div>
  );
}
