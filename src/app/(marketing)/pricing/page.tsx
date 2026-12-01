import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import { getPublicPlans } from "@/lib/plans";
import { localeMeta } from "@/lib/i18n/config";
import { PricingCards } from "@/components/landing/pricing-cards";
import { SectionHeading } from "@/components/landing/section";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.pricing.title, description: m.pricing.subtitle };
}

export default async function PricingPage() {
  const [{ m, locale }, plans] = await Promise.all([getMessages(), getPublicPlans()]);
  return (
    <div className="bg-navy-50 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <SectionHeading as="h1" id="pricing-title" title={m.pricing.title} subtitle={m.pricing.subtitle} />
      <div className="mt-12">
        <PricingCards m={m} plans={plans} locale={localeMeta[locale].htmlLang} />
      </div>
    </div>
  );
}
