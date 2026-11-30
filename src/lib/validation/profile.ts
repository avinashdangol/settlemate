import { z } from "zod";
import { ARRIVAL_STATUSES, HELP_AREAS, IMMIGRATION_STATUSES, SITUATIONS } from "@/config/options";
import { locales } from "@/lib/i18n/config";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { message: "tooLong" })
    .optional()
    .transform((v) => (v ? v : null));

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.enum(values, { message: "invalid" }), z.literal("")])
    .optional()
    .transform((v) => (v ? (v as T[number]) : null));

/** Profile fields collected in onboarding and editable on /profile. All optional (data minimisation). */
export const profileSchema = z.object({
  fullName: optionalText(120),
  city: optionalText(80),
  nationality: optionalText(80),
  currentSituation: optionalEnum(SITUATIONS),
  arrivalStatus: optionalEnum(ARRIVAL_STATUSES),
  immigrationStatus: optionalEnum(IMMIGRATION_STATUSES),
  helpAreas: z.array(z.enum(HELP_AREAS, { message: "invalid" })).max(HELP_AREAS.length).default([]),
  language: z.enum(locales).optional(),
});

export type ProfileInput = z.output<typeof profileSchema>;

/** Read a multi-step form's FormData into the shape profileSchema expects. */
export function profileFormToObject(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : undefined;
  };
  return {
    fullName: get("fullName"),
    city: get("city"),
    nationality: get("nationality"),
    currentSituation: get("currentSituation"),
    arrivalStatus: get("arrivalStatus"),
    immigrationStatus: get("immigrationStatus"),
    helpAreas: formData.getAll("helpAreas").filter((v): v is string => typeof v === "string"),
    language: get("language") || undefined,
  };
}

/** Share of the useful profile fields that are filled in (0–100). */
export function profileCompletion(p: {
  full_name?: string | null;
  city?: string | null;
  nationality?: string | null;
  current_situation?: string | null;
  arrival_status?: string | null;
  immigration_status?: string | null;
  help_areas?: string[] | null;
}): number {
  const checks = [
    p.full_name,
    p.city,
    p.nationality,
    p.current_situation,
    p.arrival_status,
    p.immigration_status,
    p.help_areas && p.help_areas.length > 0 ? "x" : null,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
