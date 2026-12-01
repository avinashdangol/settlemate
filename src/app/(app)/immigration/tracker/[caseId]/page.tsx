import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Archive, ArchiveRestore, ArrowLeft, History, ListChecks, Pencil, Trash2 } from "lucide-react";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { format, localeMeta } from "@/lib/i18n/config";
import { formatters, todayInZone } from "@/lib/dates";
import { caseOptions, getCase, listChecklists, listDocuments, listReminders } from "@/lib/immigration/data";
import { deleteCaseAction, setCaseActiveAction } from "@/lib/immigration/actions";
import { VOIVODESHIPS, type Voivodeship } from "@/config/immigration";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/app/dash-card";
import { ActionButton, ConfirmAction } from "@/components/immigration/confirm-action";
import { StageUpdateForm } from "@/components/immigration/stage-update-form";
import { NewChecklistForm } from "@/components/immigration/checklist-forms";
import { ReminderForm } from "@/components/immigration/reminder-form";
import { ReminderList } from "@/components/immigration/reminder-list";
import { DocumentUploadForm } from "@/components/immigration/document-forms";
import { DocumentList } from "@/components/immigration/document-list";
import { caseLabel, stageLabel, stageVariant } from "@/components/immigration/labels";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.tracker.title };
}

function Panel({ title, icon, children, id }: { title: string; icon?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6" aria-labelledby={id ? `${id}-title` : undefined}>
      <h2 id={id ? `${id}-title` : undefined} className="mb-4 flex items-center gap-2 text-base font-semibold">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function CasePage({ params }: PageProps<"/immigration/tracker/[caseId]">) {
  const { caseId } = await params;
  const [user, { m, locale }] = await Promise.all([requireUser(`/immigration/tracker/${caseId}`), getMessages()]);
  if (!z.uuid().safeParse(caseId).success) notFound();
  const c = await getCase(caseId);
  if (!c) notFound();

  const [checklists, reminders, documents, options] = await Promise.all([
    listChecklists(user.id, { caseId }),
    listReminders(user.id, { caseId }),
    listDocuments(user.id, { caseId }),
    caseOptions(user.id),
  ]);
  const lang = localeMeta[locale].htmlLang;
  const f = formatters(lang);
  const t = m.tracker;
  const d = t.detail;
  const dateOnly = (v: string | null) => (v ? f.date.format(new Date(`${v}T00:00:00Z`)) : null);

  const overview: [string, string | null][] = [
    [t.form.applicationType, m.caseFields.applicationType[c.application_type as keyof typeof m.caseFields.applicationType] ?? c.application_type],
    [t.form.voivodeship, c.voivodeship ? VOIVODESHIPS[c.voivodeship as Voivodeship] : null],
    [t.form.officeName, c.office_name],
    [t.form.caseReference, c.case_reference],
    [t.form.submittedOn, dateOnly(c.submitted_on)],
    [t.form.fingerprintAppointmentAt, c.fingerprint_appointment_at ? f.dateTime.format(new Date(c.fingerprint_appointment_at)) : null],
    [t.form.nextFollowUpOn, dateOnly(c.next_follow_up_on)],
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href="/immigration/tracker" className="mb-4 inline-flex items-center gap-1.5 text-sm text-navy-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {d.back}
      </Link>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold break-words sm:text-3xl" data-testid="case-title">
            {caseLabel(m, c)}
          </h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant={stageVariant(c.current_stage)} data-testid="case-current-stage">
              {stageLabel(m, c.current_stage)}
            </Badge>
            {!c.is_active && <Badge variant="outline">{t.archived}</Badge>}
            {c.is_demo && <Badge variant="warning">{d.demo}</Badge>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/immigration/tracker/${c.id}/edit`} data-testid="case-edit">
              <Pencil /> {d.edit}
            </Link>
          </Button>
          <ActionButton action={setCaseActiveAction.bind(null, c.id, !c.is_active)} variant="outline" size="sm">
            {c.is_active ? <Archive /> : <ArchiveRestore />}
            {c.is_active ? d.archive : d.unarchive}
          </ActionButton>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <Panel title={d.overview}>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {overview.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className={value ? "mt-0.5 font-medium break-words text-navy-900" : "mt-0.5 text-muted-foreground italic"}>{value ?? d.notProvided}</dd>
                </div>
              ))}
            </dl>
            {c.notes && (
              <div className="mt-4 border-t border-border pt-4">
                <p className="text-sm text-muted-foreground">{t.form.notes}</p>
                <p className="mt-1 text-sm whitespace-pre-line text-navy-900">{c.notes}</p>
              </div>
            )}
          </Panel>

          <Panel title={d.addUpdate}>
            <StageUpdateForm caseId={c.id} currentStage={c.current_stage} today={todayInZone()} />
          </Panel>

          <Panel title={d.checklists} icon={<ListChecks className="size-4 text-navy-600" aria-hidden />} id="checklists">
            {checklists.length > 0 && (
              <ul className="mb-4 space-y-3">
                {checklists.map((l) => (
                  <li key={l.id}>
                    <Link href={`/immigration/tracker/checklists/${l.id}`} className="block rounded-xl border border-border p-4 hover:border-navy-300">
                      <p className="font-medium break-words text-navy-900">{l.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{format(m.checklists.progress, { done: l.done, total: l.total })}</p>
                      <ProgressBar value={l.total ? Math.round((l.done / l.total) * 100) : 0} className="mt-2" label={l.title} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <details open={checklists.length === 0}>
              <summary className="cursor-pointer text-sm font-semibold text-navy-700">{m.checklists.new}</summary>
              <p className="mt-3 text-xs text-muted-foreground">{m.checklists.suggestionNote}</p>
              <div className="mt-3">
                <NewChecklistForm cases={options} defaultCaseId={c.id} />
              </div>
            </details>
          </Panel>

          <Panel title={d.documents} id="documents">
            {documents.length > 0 && (
              <div className="mb-5">
                <DocumentList documents={documents} m={m} lang={lang} />
              </div>
            )}
            <details open={documents.length === 0}>
              <summary className="cursor-pointer text-sm font-semibold text-navy-700">{m.documents.upload}</summary>
              <p className="mt-3 text-xs text-muted-foreground">{m.documents.privacy}</p>
              <div className="mt-3">
                <DocumentUploadForm cases={options} fixedCaseId={c.id} />
              </div>
            </details>
          </Panel>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <Panel title={d.history} icon={<History className="size-4 text-navy-600" aria-hidden />} id="history">
            {c.events.length === 0 ? (
              <p className="text-sm text-muted-foreground">{d.historyEmpty}</p>
            ) : (
              <ol className="relative space-y-4 border-l-2 border-navy-100 pl-5" data-testid="case-history">
                {c.events.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-white bg-brand-green ring-2 ring-navy-100" aria-hidden />
                    <p className="text-sm font-medium text-navy-900">{stageLabel(m, e.stage)}</p>
                    <p className="text-xs text-muted-foreground">{dateOnly(e.occurred_on)}</p>
                    {e.note && <p className="mt-1 text-sm whitespace-pre-line text-navy-800">{e.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel title={d.reminders} id="reminders">
            {reminders.length > 0 && (
              <div className="mb-5">
                <ReminderList reminders={reminders} m={m} lang={lang} />
              </div>
            )}
            <p className="mb-3 text-xs text-muted-foreground">{m.reminders.note}</p>
            <details open={reminders.length === 0}>
              <summary className="cursor-pointer text-sm font-semibold text-navy-700">{m.reminders.new}</summary>
              <div className="mt-3">
                <ReminderForm cases={options} fixedCaseId={c.id} compact />
              </div>
            </details>
          </Panel>

          <section className="rounded-2xl border border-destructive/20 bg-white p-5">
            <ConfirmAction
              action={deleteCaseAction.bind(null, c.id)}
              label={d.delete}
              confirmText={d.deleteConfirm}
              confirmLabel={d.deleteConfirmButton}
              icon={<Trash2 />}
              variant="outline"
              testId="case-delete"
            />
          </section>
        </div>
      </div>
    </div>
  );
}
