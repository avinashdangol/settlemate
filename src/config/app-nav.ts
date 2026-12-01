import type { Messages } from "@/lib/i18n/messages";

export type AppNavKey = keyof Pick<
  Messages["app"],
  "dashboard" | "immigration" | "assistant" | "myPlan" | "documents" | "reminders" | "guides" | "notifications" | "profile" | "settings" | "admin"
>;

export type AppNavItem = { key: AppNavKey; href: string; icon: string; adminOnly?: boolean; group: "main" | "account" };

/**
 * Signed-in navigation. Only routes that exist are listed — later phases add entries
 * here as their pages ship, so the nav never links to a page that isn't there.
 */
export const APP_NAV: AppNavItem[] = [
  { key: "dashboard", href: "/dashboard", icon: "LayoutDashboard", group: "main" },
  { key: "assistant", href: "/assistant", icon: "Sparkles", group: "main" },
  { key: "immigration", href: "/immigration/tracker", icon: "FileText", group: "main" },
  { key: "myPlan", href: "/my-plan", icon: "ListChecks", group: "main" },
  { key: "documents", href: "/documents", icon: "FolderLock", group: "main" },
  { key: "reminders", href: "/reminders", icon: "CalendarClock", group: "main" },
  { key: "guides", href: "/guides", icon: "BookOpen", group: "main" },
  { key: "notifications", href: "/notifications", icon: "Bell", group: "account" },
  { key: "profile", href: "/profile", icon: "UserRound", group: "account" },
  { key: "settings", href: "/settings", icon: "Settings", group: "account" },
];

/** Feature routes that exist. Dashboard cards only link to these; others show "coming soon". */
export const READY_ROUTES = new Set<string>([
  "/dashboard",
  "/notifications",
  "/profile",
  "/settings",
  "/immigration",
  "/immigration/tracker",
  "/my-plan",
  "/documents",
  "/reminders",
  "/assistant",
  "/guides",
]);
export const isReady = (href: string) => READY_ROUTES.has(href.split("?")[0]!.split("#")[0]!);
