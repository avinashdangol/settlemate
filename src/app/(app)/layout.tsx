import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { AppNavLinks } from "@/components/app/app-nav";
import { AppMobileNav } from "@/components/app/app-mobile-nav";
import { UserMenu } from "@/components/app/user-menu";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Info } from "lucide-react";

// Private area: never indexed, always rendered per request.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [user, { m }] = await Promise.all([requireUser(), getMessages()]);
  const isAdmin = user.profile?.role === "admin";

  const supabase = await createSupabaseServerClient();
  const { count: unread } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .is("read_at", null);

  return (
    <div className="flex min-h-dvh flex-1 bg-navy-50">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-white px-4 py-5 lg:flex">
        <Logo href="/dashboard" className="px-2" />
        <div className="mt-8 flex-1 overflow-y-auto">
          <AppNavLinks isAdmin={isAdmin} unread={unread ?? 0} />
        </div>
        <Link href="/" className="px-3 text-xs text-muted-foreground hover:text-navy-900">
          ← {m.nav.home}
        </Link>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-white/90 px-4 backdrop-blur sm:px-6">
          <AppMobileNav isAdmin={isAdmin} unread={unread ?? 0} footer={<LanguageSwitcher className="justify-start" />} />
          <Logo href="/dashboard" className="lg:hidden" />
          <div className="ml-auto flex items-center gap-2">
            <LanguageSwitcher compact />
            <UserMenu name={user.profile?.full_name ?? null} email={user.email} />
          </div>
        </header>
        {user.profile?.is_demo && (
          <div className="flex items-center gap-2 border-b border-warning/30 bg-warning-bg px-4 py-2 text-sm text-warning sm:px-6">
            <Info className="size-4 shrink-0" aria-hidden /> {m.app.demoNotice}
          </div>
        )}
        <main id="main" className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
