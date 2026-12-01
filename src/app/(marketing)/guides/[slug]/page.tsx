import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bookmark, BookmarkCheck, Clock, ExternalLink, Info, Lightbulb, ShieldCheck, Sparkles } from "lucide-react";
import { getMessages } from "@/lib/i18n/server";
import { format, localeMeta } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/auth/session";
import { formatters } from "@/lib/dates";
import { getGuide } from "@/content/guides";
import { savedGuideSlugs } from "@/lib/guides/data";
import { setGuideSavedAction } from "@/lib/guides/actions";
import { ActionButton } from "@/components/immigration/confirm-action";
import { GuideCard } from "@/components/guides/guide-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  return g ? { title: g.title, description: g.summary } : {};
}

const sectionId = (i: number) => `section-${i + 1}`;

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();
  const [{ m, locale }, user] = await Promise.all([getMessages(), getCurrentUser()]);
  const saved = user ? (await savedGuideSlugs(user.id)).has(slug) : false;
  const t = m.guides;
  const f = formatters(localeMeta[locale].htmlLang);
  const day = (iso: string) => f.date.format(new Date(`${iso}T00:00:00Z`));
  const related = (guide.related ?? []).map(getGuide).filter((g) => g !== undefined);
  const askHref = `/assistant?guide=${guide.slug}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Link href="/guides" className="mb-6 inline-flex items-center gap-1.5 text-sm text-navy-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {t.back}
      </Link>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <article lang="en" className="min-w-0">
          <Badge>{t.categories[guide.category]}</Badge>
          <h1 className="mt-3 text-3xl font-bold break-words sm:text-4xl" data-testid="guide-title">
            {guide.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{guide.summary}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span>{format(t.reviewed, { date: day(guide.reviewedOn) })}</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden /> {format(t.readTime, { n: guide.readMinutes })}
            </span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {user ? (
              <ActionButton action={setGuideSavedAction.bind(null, guide.slug, !saved)} variant={saved ? "secondary" : "outline"} size="sm" aria-label={saved ? t.unsaveLabel : undefined} data-testid="guide-save">
                {saved ? <BookmarkCheck /> : <Bookmark />} {saved ? t.unsave : t.save}
              </ActionButton>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link href={`/login?next=/guides/${guide.slug}`}>
                  <Bookmark /> {t.signInToSave}
                </Link>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <Link href={askHref}>
                <Sparkles /> {t.askAi}
              </Link>
            </Button>
          </div>

          {locale !== "en" && (
            <p lang={localeMeta[locale].htmlLang} className="mt-6 flex gap-2 rounded-xl border border-navy-100 bg-navy-50 p-4 text-sm text-navy-800">
              <Info className="mt-0.5 size-4 shrink-0 text-navy-600" aria-hidden /> {t.englishOnly}
            </p>
          )}

          <div className="mt-10 space-y-10">
            {guide.sections.map((s, i) => (
              <section key={s.heading} id={sectionId(i)} aria-labelledby={`${sectionId(i)}-title`} className="scroll-mt-24">
                <h2 id={`${sectionId(i)}-title`} className="text-xl font-semibold text-navy-900">
                  {s.heading}
                </h2>
                <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-navy-900">
                  {s.body?.map((p) => <p key={p}>{p}</p>)}
                  {s.steps && (
                    <ol className="space-y-2.5">
                      {s.steps.map((step, n) => (
                        <li key={step} className="flex gap-3">
                          <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-navy-900 text-xs font-semibold text-white" aria-hidden>
                            {n + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                  {s.bullets && (
                    <ul className="list-disc space-y-1.5 pl-5 marker:text-navy-400">
                      {s.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  )}
                  {s.note && (
                    <p className="flex gap-2.5 rounded-xl border border-warning/20 bg-warning-bg p-4 text-sm text-navy-900">
                      <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" aria-label={t.note} />
                      <span>{s.note}</span>
                    </p>
                  )}
                </div>
              </section>
            ))}
          </div>

          <section className="mt-12 rounded-2xl border border-border bg-white p-5 sm:p-6" aria-labelledby="sources-title" data-testid="guide-sources">
            <h2 id="sources-title" className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="size-5 text-brand-green" aria-hidden /> {t.sourcesTitle}
            </h2>
            {guide.sources.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">{t.noSources}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {guide.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1.5 text-sm font-medium break-words text-navy-700 underline">
                      {s.name} <ExternalLink className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    </a>
                    <p className="text-xs text-muted-foreground">
                      {s.publisher} · {format(t.sourceChecked, { date: day(s.checkedOn) })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground">{t.editorialNote}</p>
          </section>

          {related.length > 0 && (
            <section className="mt-12" aria-labelledby="related-title">
              <h2 id="related-title" className="text-xl font-semibold">
                {t.related}
              </h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {related.map((g) => (
                  <li key={g.slug}>
                    <GuideCard guide={g} m={m} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <aside className="hidden lg:block">
          <nav aria-label={t.onThisPage} className="sticky top-24 rounded-2xl border border-border bg-white p-5">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t.onThisPage}</p>
            <ol className="mt-3 space-y-2 text-sm" lang="en">
              {guide.sections.map((s, i) => (
                <li key={s.heading}>
                  <a href={`#${sectionId(i)}`} className="text-navy-700 hover:underline">
                    {s.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>
      </div>
    </div>
  );
}
