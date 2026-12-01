"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  CalendarClock,
  FileText,
  FolderLock,
  LayoutDashboard,
  ListChecks,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { APP_NAV } from "@/config/app-nav";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  FileText,
  Sparkles,
  ListChecks,
  FolderLock,
  BookOpen,
  CalendarClock,
  Bell,
  UserRound,
  Settings,
  ShieldCheck,
};

export function AppNavLinks({ isAdmin, onNavigate, unread = 0 }: { isAdmin: boolean; onNavigate?: () => void; unread?: number }) {
  const { m } = useI18n();
  const pathname = usePathname();
  const items = APP_NAV.filter((i) => !i.adminOnly || isAdmin);
  const groups = [
    { id: "main", items: items.filter((i) => i.group === "main") },
    { id: "account", label: m.app.account, items: items.filter((i) => i.group === "account") },
  ];

  return (
    <nav aria-label={m.app.navLabel} className="flex flex-col gap-6">
      {groups.map((g) => (
        <div key={g.id}>
          {g.label && <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{g.label}</p>}
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const Icon = ICONS[item.icon] ?? LayoutDashboard;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active ? "bg-navy-100 text-navy-900" : "text-muted-foreground hover:bg-secondary hover:text-navy-900",
                    )}
                  >
                    <Icon className={cn("size-4.5", active && "text-navy-800")} aria-hidden />
                    <span className="flex-1">{m.app[item.key]}</span>
                    {item.key === "notifications" && unread > 0 && (
                      <span className="rounded-full bg-brand-green px-1.5 text-xs font-semibold text-white">{unread > 9 ? "9+" : unread}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
