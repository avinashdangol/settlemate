import Link from "next/link";
import { getMessages } from "@/lib/i18n/server";
import { getPublicPlans } from "@/lib/plans";
import { localeMeta } from "@/lib/i18n/config";
import { Hero, Services, HowItWorks, WhySettleMate, LanguagesSection, FinalCta } from "@/components/landing/sections";
import { Section, SectionHeading } from "@/components/landing/section";
import { PricingCards } from "@/components/landing/pricing-cards";
import { FaqList } from "@/components/landing/faq";

export default async function HomePage() {
  const [{ m, locale }, plans] = await Promise.all([getMessages(), getPublicPlans()]);
  const faq = Object.values(m.faq.items);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <Hero m={m} />
      <Services m={m} />
      <HowItWorks m={m} />
      <WhySettleMate m={m} />
      <LanguagesSection m={m} />
      <Section id="pricing" tone="grey" labelledBy="pricing-title">
        <SectionHeading id="pricing-title" title={m.pricing.title} subtitle={m.pricing.subtitle} />
        <div className="mt-12">
          <PricingCards m={m} plans={plans} locale={localeMeta[locale].htmlLang} />
        </div>
        <p className="mt-8 text-center">
          <Link href="/pricing" className="text-sm font-medium text-navy-700 underline-offset-4 hover:underline">
            {m.pricing.seeAll}
          </Link>
        </p>
      </Section>
      <Section id="faq" labelledBy="faq-title">
        <SectionHeading id="faq-title" title={m.faq.title} />
        <FaqList items={faq} />
      </Section>
      <FinalCta m={m} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
