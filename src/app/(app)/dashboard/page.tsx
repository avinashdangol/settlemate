import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { format } from "@/lib/i18n/config";
import { signOutAction } from "@/lib/auth/actions";
import { SubmitButton } from "@/components/auth/submit-button";

export default async function DashboardPage() {
  const [user, { m }] = await Promise.all([requireUser("/dashboard"), getMessages()]);
  const name = user.profile?.full_name;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold">{name ? format(m.dashboard.welcome, { name }) : m.dashboard.welcomeNoName}</h1>
      <p className="mt-2 text-muted-foreground">{m.dashboard.phaseNote}</p>
      <form action={signOutAction} className="mt-8">
        <SubmitButton variant="outline">{m.nav.signOut}</SubmitButton>
      </form>
    </div>
  );
}
