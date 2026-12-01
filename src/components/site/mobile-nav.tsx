"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LogoMark } from "@/components/brand/logo";
import { useI18n } from "@/lib/i18n/client";
import { LanguageSwitcher } from "./language-switcher";

export type NavLink = { href: string; label: string };

export function MobileNav({ links, signedIn }: { links: NavLink[]; signedIn: boolean }) {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={m.common.openMenu}>
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent closeLabel={m.common.closeMenu} aria-describedby={undefined}>
        <SheetTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
          <LogoMark className="size-7" /> SettleMate
        </SheetTitle>
        <nav aria-label={m.nav.mainNavigation} className="mt-4 flex flex-col">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-3 text-base font-medium text-navy-900 hover:bg-secondary"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3 border-t pt-4">
          <LanguageSwitcher className="justify-start" />
          {signedIn ? (
            <Button asChild size="lg" onClick={() => setOpen(false)}>
              <Link href="/dashboard">{m.nav.dashboard}</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="outline" size="lg" onClick={() => setOpen(false)}>
                <Link href="/login">{m.nav.login}</Link>
              </Button>
              <Button asChild size="lg" onClick={() => setOpen(false)}>
                <Link href="/register">{m.nav.getStarted}</Link>
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
