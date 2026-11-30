import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  HeartPulse,
  Home,
  Info,
  Languages,
  Landmark,
  ListChecks,
  MessageCircleQuestion,
  Rocket,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Messages } from "@/lib/i18n/messages";
import { locales, localeMeta } from "@/lib/i18n/config";
import { HeroVisual } from "./hero-visual";
import { Section, SectionHeading } from "./section";

export function Hero({ m }: { m: Messages }) {
  return (
    <section className="relative overflow-hidden" aria-labelledby="hero-title">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8 lg:pb-28 lg:pt-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-navy-50 px-3 py-1 text-xs font-medium text-navy-800 sm:text-sm">
            <span className="size-1.5 rounded-full bg-brand-green" aria-hidden />
            {m.hero.eyebrow}
          </p>
          <h1 id="hero-title" className="mt-6 text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-[3.5rem]">
            {m.hero.title}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">{m.hero.subtitle}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/register">
                {m.hero.primaryCta}
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="#services">{m.hero.secondaryCta}</Link>
            </Button>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {[m.hero.trust1, m.hero.trust2, m.hero.trust3].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-brand-green" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <HeroVisual m={m} />
      </div>
    </section>
  );
}

const serviceIcons: Record<keyof Messages["services"]["items"], LucideIcon> = {
  immigration: FileText,
  assistant: Sparkles,
  jobs: Briefcase,
  housing: Home,
  government: Landmark,
  healthcare: HeartPulse,
  banking: Wallet,
  language: Languages,
  business: Rocket,
};

export function Services({ m }: { m: Messages }) {
  const items = Object.entries(m.services.items) as [keyof Messages["services"]["items"], { title: string; description: string }][];
  return (
    <Section id="services" tone="grey" labelledBy="services-title">
      <SectionHeading id="services-title" title={m.services.title} subtitle={m.services.subtitle} />
      <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(([key, item]) => {
          const Icon = serviceIcons[key];
          const featured = key === "immigration" || key === "assistant";
          return (
            <li key={key} className="group rounded-2xl border border-border bg-white p-6 shadow-soft transition-shadow hover:shadow-lifted">
              <span
                className={
                  featured
                    ? "grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground"
                    : "grid size-11 place-items-center rounded-xl bg-navy-100 text-navy-800"
                }
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export function HowItWorks({ m }: { m: Messages }) {
  const icons = [UserPlus, MessageCircleQuestion, Sparkles, ListChecks];
  const steps = Object.values(m.howItWorks.steps);
  return (
    <Section id="how-it-works" labelledBy="how-title">
      <SectionHeading id="how-title" title={m.howItWorks.title} subtitle={m.howItWorks.subtitle} />
      <ol className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => {
          const Icon = icons[i];
          return (
            <li key={s.title} className="relative rounded-2xl border border-border bg-white p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-4xl font-bold text-navy-100" aria-hidden>
                  {i + 1}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.description}</p>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

export function WhySettleMate({ m }: { m: Messages }) {
  const icons = [Languages, Building2, ListChecks, ShieldCheck];
  const points = Object.values(m.why.points);
  return (
    <Section id="why" tone="navy" labelledBy="why-title">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div>
          <h2 id="why-title" className="text-3xl font-bold text-white sm:text-4xl">
            {m.why.title}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-white/75">{m.why.subtitle}</p>
          <p className="mt-8 flex gap-3 rounded-xl border border-white/15 bg-white/5 p-4 text-sm leading-relaxed text-white/80">
            <Info className="mt-0.5 size-4 shrink-0 text-brand-green" aria-hidden />
            {m.why.disclaimer}
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {points.map((p, i) => {
            const Icon = icons[i];
            return (
              <li key={p.title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <Icon className="size-6 text-brand-green" aria-hidden />
                <h3 className="mt-4 text-lg font-semibold text-white">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{p.description}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}

export function LanguagesSection({ m }: { m: Messages }) {
  return (
    <Section id="languages" labelledBy="languages-title">
      <SectionHeading id="languages-title" title={m.languages.title} subtitle={m.languages.subtitle} />
      <ul className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {locales.map((l) => (
          <li key={l} lang={localeMeta[l].htmlLang} className="rounded-2xl border border-border bg-white px-4 py-5 text-center shadow-soft">
            <p className="text-lg font-semibold text-navy-900">{localeMeta[l].nativeName}</p>
            <p className="mt-1 text-xs text-muted-foreground" lang="en">
              {localeMeta[l].englishName}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function FinalCta({ m }: { m: Messages }) {
  return (
    <section className="px-4 pb-20 sm:px-6 lg:px-8" aria-labelledby="cta-title">
      <div className="mx-auto max-w-5xl rounded-3xl bg-primary px-6 py-14 text-center sm:px-12">
        <h2 id="cta-title" className="text-3xl font-bold text-white sm:text-4xl">
          {m.cta.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-white/75">{m.cta.subtitle}</p>
        <Button asChild size="lg" variant="accent" className="mt-8">
          <Link href="/register">
            {m.cta.button}
            <ArrowRight />
          </Link>
        </Button>
      </div>
    </section>
  );
}
