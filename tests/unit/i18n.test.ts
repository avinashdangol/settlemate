import { describe, expect, it } from "vitest";
import { messages } from "@/lib/i18n/messages";
import { format, isLocale, locales } from "@/lib/i18n/config";

type Tree = { [k: string]: string | string[] | Tree };

function flatten(obj: Tree, prefix = ""): Record<string, string | string[]> {
  return Object.entries(obj).reduce<Record<string, string | string[]>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string" || Array.isArray(v)) acc[key] = v;
    else Object.assign(acc, flatten(v, key));
    return acc;
  }, {});
}

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe("i18n", () => {
  const en = flatten(messages.en as unknown as Tree);

  it.each(locales)("%s has exactly the same keys as English", (locale) => {
    const other = flatten(messages[locale] as unknown as Tree);
    expect(Object.keys(other).sort()).toEqual(Object.keys(en).sort());
  });

  it.each(locales)("%s has no empty strings and keeps placeholders", (locale) => {
    const other = flatten(messages[locale] as unknown as Tree);
    for (const [key, value] of Object.entries(en)) {
      const v = other[key];
      if (Array.isArray(value)) {
        expect(Array.isArray(v) && v.length, `${locale}:${key} list length`).toBe(value.length);
      } else {
        expect(typeof v === "string" && v.trim().length > 0, `${locale}:${key} empty`).toBe(true);
        expect(placeholders(v as string), `${locale}:${key} placeholders`).toEqual(placeholders(value));
      }
    }
  });

  it("formats placeholders and leaves unknown ones visible", () => {
    expect(format("Hi {name}", { name: "Ana" })).toBe("Hi Ana");
    expect(format("Hi {name}")).toBe("Hi {name}");
  });

  it("recognises supported locales only", () => {
    expect(isLocale("uk")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
