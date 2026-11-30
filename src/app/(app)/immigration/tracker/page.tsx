import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, FileText, ListChecks, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { format, localeMeta } from "@/lib/i18n/config";
import { formatters } from "@/lib/dates";
import { caseOptions, listCases, listChecklists } from "@/lib/immigration/data";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { ProgressBar } from "@/components/app/dash-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NewChecklistForm } from "@/components/immigration/checklist-forms";
import { caseLabel, stageLabel, stageVariant } from "@/components/immigration/labels";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.tracker.title };
}

export default async function TrackerPage() {
  const [user, { m, locale }] = await Promise.all([requireUser("/immigration/tracker"), getMessages()]);
  const [cases, checklists, options] = await Promise.all([listCases(user.id), listChecklists(user.id), caseOptions(user.id)]);
  const f = formatters(localeMeta[locale].htmlLang);
  const t = m.tracker;
  const caseNames = new Map(cases.map((c) => [c.id, caseLabel(m, c)]));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title={t.title}
        subtitle={t.subtitle}
        actions={
          <Button asChild data-testid="new-case">
            <Link href="/immigration/tracker/new">
              <Plus /> {t.newCase}
            </Link>
          </Button>
        }
      />

      <section aria-labelledby="cases-title">
        <h2 id="cases-title" className="mb-3 text-lg font-semibold">
          {t.casesTitle}
        </h2>
        {cases.length === 0 ? (
          <EmptyState
            icon={<FileText className="size-6" />}
            title={t.empty}
            description={t.emptyBody}
            action={
              <Button asChild>
                <Link href="/immigration/tracker/new">
                  <Plus /> {t.newCase}
                </Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2" data-testid="case-list">
            {cases.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/immigration/tracker/${c.id}`}
                  className="group flex h-full flex-col rounded-2xl border border-border bg-white p-5 shadow-soft transition-colors hover:border-navy-300"
                  data-testid="case-card"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold break-words text-navy-900">{caseLabel(m, c)}</p>
                    {!c.is_active && <Badge variant="outline">{t.archived}</Badge>}
                    {c.is_demo && <Badge variant="warning">{t.detail.demo}</Badge>}
                  </div>
                  {c.title && <p className="mt-0.5 text-sm text-muted-foreground">{m.caseFields.applicationType[c.application_type as keyof typeof m.caseFields.applicationType]}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge variant={stageVariant(c.current_stage)}>{stageLabel(m, c.current_stage)}</Badge>
                  </div>
                  <p className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs text-muted-foreground">
                    <span>
                      {c.next_follow_up_on
                        ? format(t.followUp, { date: f.date.format(new Date(`${c.next_follow_up_on}T00:00:00Z`)) })
                        : format(t.updated, { date: f.instantDate.format(new Date(c.updated_at)) })}
                    </span>
                    <ArrowRight className="size-4 text-navy-600 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="checklists-title" className="mt-10">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 id="checklists-title" className="text-lg font-semibold">
              {m.checklists.title}
            </h2>
            <p className="text-sm text-muted-foreground">{m.checklists.subtitle}</p>
          </div>
        </div>
        {checklists.length > 0 && (
          <ul className="mb-5 grid gap-3 md:grid-cols-2" data-testid="checklist-list">
            {checklists.map((l) => (
              <li key={l.id}>
                <Link
                  href={`/immigration/tracker/checklists/${l.id}`}
                  className="flex h-full flex-col rounded-2xl border border-border bg-white p-5 shadow-soft hover:border-navy-300"
                >
                  <p className="flex items-center gap-2 font-semibold text-navy-900">
                    <ListChecks className="size-4 text-navy-600" aria-hidden /> <span className="break-words">{l.title}</span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {m.checklists.linkedCase}: {l.case_id ? (caseNames.get(l.case_id) ?? "…") : m.checklists.noCase}
                  </p>
                  <p className="mt-3 text-sm text-muted-foreground">{format(m.checklists.progress, { done: l.done, total: l.total })}</p>
                  <ProgressBar value={l.total ? Math.round((l.done / l.total) * 100) : 0} className="mt-2" label={l.title} />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <details className="group rounded-2xl border border-border bg-white p-5 shadow-soft" open={checklists.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-navy-900" data-testid="new-checklist-toggle">
            <Plus className="size-4" aria-hidden /> {m.checklists.new}
          </summary>
          <p className="mt-3 text-sm text-muted-foreground">{m.checklists.suggestionNote}</p>
          <div className="mt-4">
            <NewChecklistForm cases={options} />
          </div>
        </details>
      </section>

      <section className="mt-10 flex flex-col items-start gap-3 rounded-2xl border border-navy-100 bg-white p-5 sm:flex-row sm:items-center">
        <CalendarClock className="size-6 text-navy-700" aria-hidden />
        <div className="flex-1">
          <p className="font-semibold text-navy-900">{m.reminders.title}</p>
          <p className="text-sm text-muted-foreground">{m.reminders.subtitle}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/reminders">
            {m.reminders.new} <ArrowRight />
          </Link>
        </Button>
      </section>
    </div>
  );
}
