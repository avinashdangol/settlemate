/** Shared assistant limits (used by the API route, the UI and tests). */
export const MAX_MESSAGE_CHARS = 4000;
/** Free plan default when the plan's limits can't be read. Mirrors subscription_plans.limits. */
export const DEFAULT_DAILY_MESSAGES = 10;
/** How many earlier messages are sent back to the model as context. */
export const HISTORY_MESSAGES = 20;
/** Short bursts: at most this many questions per minute per user. */
export const PER_MINUTE = 6;
