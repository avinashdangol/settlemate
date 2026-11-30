import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";

// Phase 2 replaces this with the onboarding flow.
export default async function OnboardingPage() {
  await requireUser("/onboarding");
  redirect("/dashboard");
}
