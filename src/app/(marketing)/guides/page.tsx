import type { Metadata } from "next";
import Link from "next/link";
import { Info, ShieldCheck } from "lucide-react";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { GUIDES, GUIDE_CATEGORIES, isGuideCategory } from "@/content/guides";
import { savedGuideSlugs } from "@/lib/guides/data";
import { GuideCard } from "@/components/guides/guide-card";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.guides.title, description: m.guides.subtitle };
}

export default async function GuidesPage({ searchParams }: PageProps<"/guides">) {
  const sp = await searchParams;
  const category = isGuideCategory(sp.category) ? sp.category : null;
  const [{ m, locale }, user] = await Promise.all([getMessages(), getCurrentUser()]);
  const saved = user ? await savedGuideSlugs(user.id) : new Set<string>();
  const t = m.guides;
  const shown = category ? GUIDES.filter((g) => g.category === category) : GUIDES;
  const used = GUIDE_CATEGORIES.filter((c) => GUIDES.some((g) => g.category === c));
  const savedGuides = GUIDES.filter((g) => saved.has(g.slug));
  const chip = (active: boolean) =>
    cn(
      "inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm transition-colors",
      active ? "border-navy-900 bg-navy-900 text-white" : "border-border bg-white text-navy-800 hover:border-navy-300",
    );

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-navy-50">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
          <h1 className="text-3xl font-bold sm:text-4xl">{t.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{t.subtitle}</p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 sm:py-14">
        <div className="space-y-3">
          {locale !== "en" && (
            <p className="flex gap-2 rounded-xl border border-navy-100 bg-white p-4 text-sm text-navy-800" data-testid="guides-english-only">
              <Info className="mt-0.5 size-4 shrink-0 text-navy-600" aria-hidden /> {t.englishOnly}
            </p>
          )}
          <p className="flex gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-green" aria-hidden /> {t.editorialNote}
          </p>
        </div>

        {savedGuides.length > 0 && !category && (
          <section aria-labelledby="saved-title">
            <h2 id="saved-title" className="text-xl font-semibold">
              {t.savedTitle}
            </h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {savedGuides.map((g) => (
                <li key={g.slug}>
                  <GuideCard guide={g} m={m} saved />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="all-title">
          <h2 id="all-title" className="sr-only">
            {category ? t.categories[category] : t.all}
          </h2>
          <nav aria-label={t.filterLabel} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ul className="flex gap-2 pb-1 sm:flex-wrap">
              <li className="shrink-0">
                <Link href="/guides" className={chip(!category)} aria-current={!category ? "page" : undefined}>
                  {t.all}
                </Link>
              </li>
              {used.map((c) => (
                <li key={c} className="shrink-0">
                  <Link href={`/guides?category=${c}`} className={chip(category === c)} aria-current={category === c ? "page" : undefined}>
                    {t.categories[c]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {shown.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed border-border bg-white p-8 text-center text-sm text-muted-foreground">{t.empty}</p>
          ) : (
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="guide-list">
              {shown.map((g) => (
                <li key={g.slug}>
                  <GuideCard guide={g} m={m} saved={saved.has(g.slug)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
