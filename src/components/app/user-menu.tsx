"use client";

import Link from "next/link";
import { useRef } from "react";
import { LogOut, Settings, UserRound } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n/client";
import { signOutAction } from "@/lib/auth/actions";

export function UserMenu({ name, email }: { name: string | null; email: string | null }) {
  const { m } = useI18n();
  const signOutForm = useRef<HTMLFormElement>(null);
  const initials = (name ?? email ?? "?")
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  return (
    <>
    {/* Kept outside the menu so closing the menu doesn't unmount it mid-submit. */}
    <form ref={signOutForm} action={signOutAction} className="hidden" />
    <DropdownMenu>
      <DropdownMenuTrigger
        className="grid size-9 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
        aria-label={m.app.account}
        data-testid="user-menu"
      >
        {initials}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="truncate">
          <span className="block truncate text-sm font-semibold text-navy-900">{name ?? m.app.account}</span>
          {email && <span className="block truncate font-normal">{email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserRound className="size-4" /> {m.app.profile}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings className="size-4" /> {m.app.settings}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => signOutForm.current?.requestSubmit()} data-testid="sign-out">
          <LogOut className="size-4" /> {m.nav.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    </>
  );
}
