"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LogoMark } from "@/components/brand/logo";
import { useI18n } from "@/lib/i18n/client";
import { AppNavLinks } from "./app-nav";

export function AppMobileNav({ isAdmin, unread, footer }: { isAdmin: boolean; unread: number; footer: React.ReactNode }) {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={m.common.openMenu}>
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent closeLabel={m.common.closeMenu} aria-describedby={undefined} className="overflow-y-auto">
        <SheetTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
          <LogoMark className="size-7" /> SettleMate
        </SheetTitle>
        <div className="mt-2">
          <AppNavLinks isAdmin={isAdmin} unread={unread} onNavigate={() => setOpen(false)} />
        </div>
        <div className="mt-auto border-t pt-4">{footer}</div>
      </SheetContent>
    </Sheet>
  );
}
