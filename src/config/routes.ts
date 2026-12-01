/** Paths that require a signed-in user. Prefix match. */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/onboarding",
  "/immigration/tracker",
  "/assistant",
  "/documents",
  "/my-plan",
  "/reminders",
  "/notifications",
  "/settings",
  "/profile",
  "/admin",
] as const;

/** Pages only useful when signed out. Signed-in users are sent to the dashboard. */
export const AUTH_ONLY_PATHS = ["/login", "/register"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function isAuthOnlyPath(pathname: string): boolean {
  return (AUTH_ONLY_PATHS as readonly string[]).includes(pathname);
}

/** Only allow same-site relative redirects after login (prevents open redirects). */
export function safeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || typeof next !== "string") return fallback;
  // Browsers and the URL parser silently drop tabs and newlines, so "/\t/evil.com"
  // would become "//evil.com". Reject control characters and backslashes outright.
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
