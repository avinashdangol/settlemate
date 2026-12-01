/** Allowed values for profile fields. Must match CHECK constraints in the migrations. */
export const SITUATIONS = ["student", "employee", "business_owner", "family_member", "job_seeker", "other"] as const;
export const ARRIVAL_STATUSES = ["in_poland", "planning_to_move"] as const;
export const IMMIGRATION_STATUSES = ["visa", "temporary_residence", "permanent_residence", "eu_residence", "other", "not_sure"] as const;
export const HELP_AREAS = [
  "immigration",
  "jobs",
  "housing",
  "government",
  "healthcare",
  "banking",
  "language",
  "business",
  "education",
  "family",
] as const;

export type Situation = (typeof SITUATIONS)[number];
export type ArrivalStatus = (typeof ARRIVAL_STATUSES)[number];
export type ImmigrationStatus = (typeof IMMIGRATION_STATUSES)[number];
export type HelpArea = (typeof HELP_AREAS)[number];
