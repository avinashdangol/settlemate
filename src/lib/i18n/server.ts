import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { messages, type Messages } from "./messages";

/**
 * The active locale comes from the `sm_locale` cookie, which the language switcher
 * sets (and which is synced from the user's saved preference after login).
 * English is the default — we deliberately don't guess from Accept-Language.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : defaultLocale;
});

export const getMessages = cache(async (): Promise<{ locale: Locale; m: Messages }> => {
  const locale = await getLocale();
  return { locale, m: messages[locale] };
});
