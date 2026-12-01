export const locales = ["en", "pl", "ne", "hi", "uk"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "sm_locale";

/** Native names are shown in the language switcher so people recognise their own language. */
export const localeMeta: Record<Locale, { nativeName: string; englishName: string; htmlLang: string; flag: string }> = {
  en: { nativeName: "English", englishName: "English", htmlLang: "en", flag: "GB" },
  pl: { nativeName: "Polski", englishName: "Polish", htmlLang: "pl", flag: "PL" },
  ne: { nativeName: "नेपाली", englishName: "Nepali", htmlLang: "ne", flag: "NP" },
  hi: { nativeName: "हिन्दी", englishName: "Hindi", htmlLang: "hi", flag: "IN" },
  uk: { nativeName: "Українська", englishName: "Ukrainian", htmlLang: "uk", flag: "UA" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** Replace {name} placeholders. Unknown placeholders are left as-is so missing data is visible, not silent. */
export function format(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}
