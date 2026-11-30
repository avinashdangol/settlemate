import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { fallbackPlans, type PlanCode, type PlanConfig } from "@/config/plans";

const KNOWN: PlanCode[] = ["free", "plus", "premium"];

/** Public plans from the database when connected, otherwise the static fallback. */
export async function getPublicPlans(): Promise<PlanConfig[]> {
  if (!isSupabaseConfigured()) return fallbackPlans;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("subscription_plans")
      .select("code, price_monthly_minor, currency, is_available")
      .eq("is_public", true)
      .order("sort_order");
    if (error || !data?.length) return fallbackPlans;
    return data
      .filter((p): p is typeof p & { code: PlanCode } => (KNOWN as string[]).includes(p.code))
      .map((p) => ({
        code: p.code,
        priceMonthlyMinor: p.price_monthly_minor,
        currency: p.currency,
        isAvailable: p.is_available,
        highlighted: p.code === "plus",
      }));
  } catch {
    return fallbackPlans;
  }
}

export function formatPrice(minor: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: minor % 100 === 0 ? 0 : 2 }).format(minor / 100);
}
