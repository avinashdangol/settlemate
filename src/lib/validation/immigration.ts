import { z } from "zod";
import {
  APPLICATION_TYPES,
  CASE_STAGES,
  CHECKLIST_TEMPLATE_KEYS,
  DOCUMENT_CATEGORIES,
  PLAN_CATEGORIES,
  REMINDER_TYPES,
  VOIVODESHIP_KEYS,
} from "@/config/immigration";
import { zonedLocalToIso } from "@/lib/dates";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { message: "tooLong" })
    .optional()
    .transform((v) => (v ? v : null));

const requiredText = (max: number) => z.string().trim().min(1, { message: "required" }).max(max, { message: "tooLong" });

/** "" or a valid YYYY-MM-DD date. */
const optionalDate = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && zonedLocalToIso(`${v}T00:00`) !== null), { message: "invalidDate" })
  .transform((v) => (v ? v : null));

/** "" or a datetime-local value (YYYY-MM-DDTHH:mm, Warsaw time), stored as an ISO instant. */
const optionalDateTime = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || zonedLocalToIso(v) !== null, { message: "invalidDate" })
  .transform((v) => (v ? zonedLocalToIso(v) : null));

const optionalUuid = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || z.uuid().safeParse(v).success, { message: "invalid" })
  .transform((v) => (v ? v : null));

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.enum(values, { message: "invalid" }), z.literal("")])
    .optional()
    .transform((v) => (v ? (v as T[number]) : null));

/**
 * Case tracker form. Deliberately has no field for passport or PESEL numbers;
 * case_reference is the office's own case number, which users may leave blank.
 */
export const caseSchema = z.object({
  title: optionalText(120),
  applicationType: z.enum(APPLICATION_TYPES, { message: "required" }),
  voivodeship: optionalEnum(VOIVODESHIP_KEYS),
  officeName: optionalText(200),
  submittedOn: optionalDate,
  fingerprintAppointmentAt: optionalDateTime,
  currentStage: z.enum(CASE_STAGES, { message: "required" }),
  caseReference: optionalText(80),
  notes: optionalText(5000),
  nextFollowUpOn: optionalDate,
});
export type CaseInput = z.output<typeof caseSchema>;

export const caseEventSchema = z.object({
  caseId: z.uuid({ message: "invalid" }),
  stage: z.enum(CASE_STAGES, { message: "required" }),
  note: optionalText(1000),
  occurredOn: optionalDate,
});

export const checklistSchema = z.object({
  title: requiredText(160),
  template: z.enum(CHECKLIST_TEMPLATE_KEYS, { message: "invalid" }).default("blank"),
  caseId: optionalUuid,
});

export const checklistItemSchema = z.object({
  checklistId: z.uuid({ message: "invalid" }),
  title: requiredText(200),
  description: optionalText(2000),
  category: optionalEnum(PLAN_CATEGORIES),
  isRequired: z.boolean().default(false),
});

export const itemUpdateSchema = z.object({
  itemId: z.uuid({ message: "invalid" }),
  notes: optionalText(2000),
  documentId: optionalUuid,
});

export const reminderSchema = z.object({
  type: z.enum(REMINDER_TYPES, { message: "required" }),
  title: requiredText(160),
  notes: optionalText(2000),
  dueAt: z
    .string()
    .trim()
    .min(1, { message: "required" })
    // A bare date means "that day": stored as 09:00 Warsaw time.
    .transform((v) => zonedLocalToIso(v.length === 10 ? `${v}T09:00` : v))
    .refine((v): v is string => v !== null, { message: "invalidDate" }),
  notifyDaysBefore: z.coerce.number().int().min(0, { message: "invalid" }).max(90, { message: "invalid" }).default(3),
  caseId: optionalUuid,
});

export const documentMetaSchema = z.object({
  title: requiredText(160),
  category: z.enum(DOCUMENT_CATEGORIES, { message: "required" }),
  description: optionalText(1000),
  expiresOn: optionalDate,
  caseId: optionalUuid,
});

/** Read FormData into a plain object of strings (checkboxes become booleans by name). */
export function formToObject(formData: FormData, booleans: string[] = []) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string" && !k.startsWith("$")) out[k] = v;
  for (const b of booleans) out[b] = formData.get(b) === "on" || formData.get(b) === "true";
  return out;
}

export function fieldErrorsOf(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of error.issues) out[String(i.path[0])] ??= i.message;
  return out;
}
