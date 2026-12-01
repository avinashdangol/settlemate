import type { Metadata } from "next";
import { CalendarClock, Info } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { localeMeta } from "@/lib/i18n/config";
import { caseOptions, listReminders } from "@/lib/immigration/data";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { ReminderForm } from "@/components/immigration/reminder-form";
import { ReminderList } from "@/components/immigration/reminder-list";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.reminders.title };
}

export default async function RemindersPage() {
  const [user, { m, locale }] = await Promise.all([requireUser("/reminders"), getMessages()]);
  const [reminders, options] = await Promise.all([listReminders(user.id), caseOptions(user.id)]);
  const lang = localeMeta[locale].htmlLang;
  const t = m.reminders;
  const upcoming = reminders.filter((r) => !r.completed_at);
  const done = reminders.filter((r) => r.completed_at);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <p className="mb-6 flex items-start gap-2 rounded-lg border border-navy-100 bg-white px-3 py-2.5 text-sm text-navy-800">
        <Info className="mt-0.5 size-4 shrink-0 text-navy-600" aria-hidden />
        <span>
          {t.note} {t.emailNote}
        </span>
      </p>

      <section className="mb-8 rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6" aria-labelledby="new-reminder">
        <h2 id="new-reminder" className="mb-4 text-base font-semibold">
          {t.new}
        </h2>
        <ReminderForm cases={options} />
      </section>

      <section aria-labelledby="upcoming-title">
        <h2 id="upcoming-title" className="mb-3 text-lg font-semibold">
          {t.upcoming}
        </h2>
        {upcoming.length === 0 ? (
          <EmptyState icon={<CalendarClock className="size-6" />} title={t.empty} description={t.emptyBody} />
        ) : (
          <ReminderList reminders={upcoming} m={m} lang={lang} />
        )}
      </section>

      {done.length > 0 && (
        <section aria-labelledby="done-title" className="mt-8">
          <h2 id="done-title" className="mb-3 text-lg font-semibold">
            {t.done}
          </h2>
          <ReminderList reminders={done} m={m} lang={lang} />
        </section>
      )}
    </div>
  );
}
