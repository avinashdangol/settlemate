/**
 * Allowed values for the immigration module. Each list must match the CHECK
 * constraints in supabase/migrations/20261130000001_core_schema.sql.
 */
export const APPLICATION_TYPES = [
  "temporary_residence",
  "permanent_residence",
  "eu_long_term_resident",
  "work_permit",
  "student_residence",
  "family_reunification",
  "visa",
  "residence_renewal",
  "change_of_employer",
  "appeal",
  "other",
] as const;

export const CASE_STAGES = [
  "preparing_documents",
  "application_submitted",
  "waiting_for_appointment",
  "fingerprints_completed",
  "under_review",
  "additional_documents_requested",
  "decision_issued",
  "card_collection",
  "completed",
  "appeal_in_progress",
  "other",
] as const;

/** Voivodeship keys with their official Polish names (not translated: they are proper names). */
export const VOIVODESHIPS = {
  dolnoslaskie: "Dolnośląskie",
  kujawsko_pomorskie: "Kujawsko-Pomorskie",
  lubelskie: "Lubelskie",
  lubuskie: "Lubuskie",
  lodzkie: "Łódzkie",
  malopolskie: "Małopolskie",
  mazowieckie: "Mazowieckie",
  opolskie: "Opolskie",
  podkarpackie: "Podkarpackie",
  podlaskie: "Podlaskie",
  pomorskie: "Pomorskie",
  slaskie: "Śląskie",
  swietokrzyskie: "Świętokrzyskie",
  warminsko_mazurskie: "Warmińsko-Mazurskie",
  wielkopolskie: "Wielkopolskie",
  zachodniopomorskie: "Zachodniopomorskie",
} as const;
export const VOIVODESHIP_KEYS = Object.keys(VOIVODESHIPS) as [keyof typeof VOIVODESHIPS, ...(keyof typeof VOIVODESHIPS)[]];

export const DOCUMENT_CATEGORIES = [
  "passport",
  "residence_permit",
  "employment_contract",
  "work_permit",
  "university_diploma",
  "insurance",
  "rental_agreement",
  "other",
] as const;

export const REMINDER_TYPES = ["appointment", "document_deadline", "passport_expiry", "permit_expiry", "follow_up", "other"] as const;

export const PLAN_CATEGORIES = ["before_arrival", "first_week", "first_month", "long_term", "custom"] as const;

/** Upload limits. Mirrors the storage bucket and user_documents CHECK constraints. */
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const ALLOWED_DOCUMENT_TYPES = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
} as const;
export type AllowedMime = keyof typeof ALLOWED_DOCUMENT_TYPES;

export type ApplicationType = (typeof APPLICATION_TYPES)[number];
export type CaseStage = (typeof CASE_STAGES)[number];
export type Voivodeship = keyof typeof VOIVODESHIPS;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];
export type ReminderType = (typeof REMINDER_TYPES)[number];
export type PlanCategory = (typeof PLAN_CATEGORIES)[number];

/**
 * Starter checklists. These are SettleMate suggestions to help users organise
 * their paperwork, not official requirement lists: every item is created with
 * is_legal_requirement = false and the UI tells users to confirm the exact list
 * with the office handling their case. Item text lives in the i18n messages
 * (checklists.templates.<key>.items.<itemKey>) so it is translated.
 */
export const CHECKLIST_TEMPLATES = {
  residence_application: ["passport", "photos", "form", "accommodation", "insurance", "income", "purpose", "fee"],
  study: ["passport", "photos", "form", "enrolment", "insurance", "funds", "accommodation"],
  work: ["passport", "photos", "form", "contract", "employer_docs", "insurance", "accommodation"],
  blank: [],
} as const;
export type ChecklistTemplate = keyof typeof CHECKLIST_TEMPLATES;
export const CHECKLIST_TEMPLATE_KEYS = Object.keys(CHECKLIST_TEMPLATES) as [ChecklistTemplate, ...ChecklistTemplate[]];

/** Suggested settlement plan items, grouped by category. Suggestions only. */
export const PLAN_TEMPLATE: { category: Exclude<PlanCategory, "custom">; items: readonly string[] }[] = [
  { category: "before_arrival", items: ["documents_copies", "insurance", "accommodation", "funds"] },
  { category: "first_week", items: ["sim", "address_registration", "transport", "bank"] },
  { category: "first_month", items: ["pesel", "doctor", "tax_office", "language"] },
  { category: "long_term", items: ["permit_renewal", "community", "driving"] },
];
