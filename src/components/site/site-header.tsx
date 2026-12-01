import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { LanguageSwitcher } from "./language-switcher";
import { MobileNav, type NavLink } from "./mobile-nav";

export async function SiteHeader() {
  const [{ m }, user] = await Promise.all([getMessages(), getCurrentUser()]);
  const links: NavLink[] = [
    { href: "/", label: m.nav.home },
    { href: "/#how-it-works", label: m.nav.howItWorks },
    { href: "/#services", label: m.nav.services },
    { href: "/immigration", label: m.app.immigration },
    { href: "/guides", label: m.app.guides },
    { href: "/about", label: m.nav.about },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav aria-label={m.nav.mainNavigation} className="ml-8 hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-navy-900">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <LanguageSwitcher compact />
          {user ? (
            <Button asChild size="sm" className="hidden lg:inline-flex">
              <Link href="/dashboard">{m.nav.dashboard}</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden lg:inline-flex">
                <Link href="/login">{m.nav.login}</Link>
              </Button>
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link href="/register">{m.nav.getStarted}</Link>
              </Button>
            </>
          )}
          <MobileNav links={links} signedIn={Boolean(user)} />
        </div>
      </div>
    </header>
  );
}
