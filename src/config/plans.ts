/**
 * Fallback plan configuration, used when the database is not connected.
 * The source of truth in production is `public.subscription_plans`.
 * priceMonthlyMinor: null = price not announced. Payments are NOT implemented.
 */
export type PlanCode = "free" | "plus" | "premium";

export type PlanConfig = {
  code: PlanCode;
  priceMonthlyMinor: number | null;
  currency: string;
  isAvailable: boolean;
  highlighted?: boolean;
};

export const fallbackPlans: PlanConfig[] = [
  { code: "free", priceMonthlyMinor: 0, currency: "PLN", isAvailable: true },
  { code: "plus", priceMonthlyMinor: null, currency: "PLN", isAvailable: false, highlighted: true },
  { code: "premium", priceMonthlyMinor: null, currency: "PLN", isAvailable: false },
];
