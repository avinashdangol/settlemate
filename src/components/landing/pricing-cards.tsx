import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Messages } from "@/lib/i18n/messages";
import type { PlanConfig } from "@/config/plans";
import { formatPrice } from "@/lib/plans";
import { cn } from "@/lib/utils";

export function PricingCards({ m, plans, locale }: { m: Messages; plans: PlanConfig[]; locale: string }) {
  return (
    <ul className="mx-auto grid max-w-5xl gap-5 md:grid-cols-3">
      {plans.map((plan) => {
        const copy = m.pricing.plans[plan.code];
        const price =
          plan.priceMonthlyMinor === 0
            ? m.pricing.free
            : plan.priceMonthlyMinor != null
              ? formatPrice(plan.priceMonthlyMinor, plan.currency, locale)
              : m.common.comingSoon;
        return (
          <li
            key={plan.code}
            data-testid={`plan-${plan.code}`}
            className={cn(
              "flex flex-col rounded-2xl border bg-white p-7 shadow-soft",
              plan.highlighted ? "border-navy-700 ring-1 ring-navy-700" : "border-border",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xl font-semibold">{copy.name}</h3>
              {!plan.isAvailable && <Badge variant="outline">{m.pricing.notAvailable}</Badge>}
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">{copy.description}</p>
            <p className="mt-6 flex items-baseline gap-1">
              <span className="text-3xl font-bold text-navy-900">{price}</span>
              {plan.priceMonthlyMinor != null && plan.priceMonthlyMinor > 0 && (
                <span className="text-sm text-muted-foreground">{m.pricing.perMonth}</span>
              )}
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {copy.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand-green" aria-hidden />
                  <span className="text-navy-900">{f}</span>
                </li>
              ))}
            </ul>
            {plan.isAvailable ? (
              <Button asChild className="mt-8" variant={plan.highlighted ? "default" : "outline"}>
                <Link href="/register">{m.pricing.startFree}</Link>
              </Button>
            ) : (
              <p className="mt-8 rounded-lg bg-secondary px-3 py-2.5 text-center text-sm text-muted-foreground">{m.pricing.notAvailable}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
