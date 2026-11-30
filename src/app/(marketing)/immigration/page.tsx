import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarClock, FileText, FolderLock, ListChecks, ShieldCheck } from "lucide-react";
import { getMessages } from "@/lib/i18n/server";
import { format, localeMeta } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/auth/session";
import { listPublishedArticles } from "@/lib/knowledge/data";
import { formatters } from "@/lib/dates";
import { APPLICATION_TYPES } from "@/config/immigration";
import { Button } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.immigrationInfo.title, description: m.immigrationInfo.subtitle };
}

export default async function ImmigrationPage() {
  const [{ m, locale }, user] = await Promise.all([getMessages(), getCurrentUser()]);
  const articles = await listPublishedArticles("immigration", locale);
  const t = m.immigrationInfo;
  const f = formatters(localeMeta[locale].htmlLang);
  const tools = [
    { icon: FileText, title: t.toolTracker, body: t.toolTrackerBody },
    { icon: ListChecks, title: t.toolChecklists, body: t.toolChecklistsBody },
    { icon: CalendarClock, title: t.toolReminders, body: t.toolRemindersBody },
    { icon: FolderLock, title: t.toolDocuments, body: t.toolDocumentsBody },
  ];

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-navy-50">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
          <h1 className="text-3xl font-bold sm:text-4xl">{t.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{t.subtitle}</p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        <section className="flex gap-4 rounded-2xl border border-navy-100 bg-white p-5 sm:p-6" aria-labelledby="how-title">
          <ShieldCheck className="mt-0.5 size-6 shrink-0 text-brand-green" aria-hidden />
          <div>
            <h2 id="how-title" className="font-semibold text-navy-900">
              {t.howWeWork}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.howWeWorkBody}</p>
          </div>
        </section>

        <section aria-labelledby="articles-title">
          <h2 id="articles-title" className="text-2xl font-bold">
            {t.articlesTitle}
          </h2>
          {articles.length === 0 ? (
            <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-border bg-white px-6 py-12 text-center" data-testid="articles-empty">
              <span className="grid size-12 place-items-center rounded-2xl bg-navy-50 text-navy-700">
                <BookOpen className="size-6" aria-hidden />
              </span>
              <p className="mt-4 font-medium text-navy-900">{t.articlesEmpty}</p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">{t.articlesEmptyBody}</p>
            </div>
          ) : (
            <ul className="mt-5 grid gap-4 md:grid-cols-2">
              {articles.map((a) => (
                <li key={a.slug}>
                  <Link href={`/immigration/${a.slug}`} className="flex h-full flex-col rounded-2xl border border-border bg-white p-5 shadow-soft hover:border-navy-300">
                    <p className="font-semibold text-navy-900">{a.title}</p>
                    {a.summary && <p className="mt-1.5 text-sm text-muted-foreground">{a.summary}</p>}
                    <p className="mt-auto pt-4 text-xs text-muted-foreground">
                      {a.last_reviewed_at ? format(t.lastReviewed, { date: f.instantDate.format(new Date(a.last_reviewed_at)) }) : t.notReviewed}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="tools-title" className="rounded-3xl bg-navy-900 p-6 text-white sm:p-10">
          <h2 id="tools-title" className="text-2xl font-bold text-white">
            {t.toolsTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-navy-100">{t.toolsBody}</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {tools.map((tool) => (
              <li key={tool.title} className="flex gap-3 rounded-2xl bg-white/5 p-4">
                <tool.icon className="mt-0.5 size-5 shrink-0 text-brand-green" aria-hidden />
                <div>
                  <p className="font-semibold text-white">{tool.title}</p>
                  <p className="mt-0.5 text-sm text-navy-100">{tool.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <Button asChild variant="accent" size="lg" className="mt-8">
            <Link href={user ? "/immigration/tracker" : "/register"}>
              {user ? t.openTracker : t.createAccount} <ArrowRight />
            </Link>
          </Button>
        </section>

        <section aria-labelledby="types-title">
          <h2 id="types-title" className="text-xl font-semibold">
            {t.typesTitle}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {APPLICATION_TYPES.filter((a) => a !== "other").map((a) => (
              <li key={a} className="rounded-full border border-border bg-white px-3 py-1.5 text-sm text-navy-800">
                {m.caseFields.applicationType[a]}
              </li>
            ))}
          </ul>
        </section>

        <p className="text-sm text-muted-foreground">{t.disclaimer}</p>
      </div>
    </div>
  );
}
