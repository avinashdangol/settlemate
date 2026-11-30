import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getMessages } from "@/lib/i18n/server";
import { format, localeMeta } from "@/lib/i18n/config";
import { getPublishedArticle } from "@/lib/knowledge/data";
import { formatters } from "@/lib/dates";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function generateMetadata({ params }: PageProps<"/immigration/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale } = await getMessages();
  const a = SLUG.test(slug) ? await getPublishedArticle(slug, locale) : null;
  return a ? { title: a.title, description: a.summary ?? undefined } : {};
}

export default async function ArticlePage({ params }: PageProps<"/immigration/[slug]">) {
  const { slug } = await params;
  if (!SLUG.test(slug)) notFound();
  const { m, locale } = await getMessages();
  const a = await getPublishedArticle(slug, locale);
  if (!a || a.category !== "immigration") notFound();
  const t = m.immigrationInfo;
  const f = formatters(localeMeta[locale].htmlLang);
  // Bodies are plain text; paragraphs are separated by blank lines. No HTML is rendered.
  const paragraphs = a.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16" lang={a.locale}>
      <Link href="/immigration" className="mb-6 inline-flex items-center gap-1.5 text-sm text-navy-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {t.back}
      </Link>
      <h1 className="text-3xl font-bold sm:text-4xl">{a.title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {a.last_reviewed_at ? format(t.lastReviewed, { date: f.instantDate.format(new Date(a.last_reviewed_at)) }) : t.notReviewed}
      </p>
      {a.summary && <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{a.summary}</p>}
      <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-navy-900">
        {paragraphs.map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p}
          </p>
        ))}
      </div>
      <section className="mt-10 rounded-2xl border border-border bg-white p-5" aria-labelledby="sources-title">
        <h2 id="sources-title" className="font-semibold">
          {t.sources}
        </h2>
        {a.sources.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t.noSources}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {a.sources.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 underline">
                  {s.name} <ExternalLink className="size-3.5" aria-hidden />
                </a>
                {s.publisher && <span className="ml-2 text-xs text-muted-foreground">{s.publisher}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="mt-8 text-sm text-muted-foreground">{t.disclaimer}</p>
    </article>
  );
}
