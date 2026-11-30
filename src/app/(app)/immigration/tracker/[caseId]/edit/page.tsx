import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { getCase } from "@/lib/immigration/data";
import { updateCaseAction } from "@/lib/immigration/actions";
import { isoToZonedLocal } from "@/lib/dates";
import { PageHeader } from "@/components/app/page-header";
import { CaseForm } from "@/components/immigration/case-form";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.tracker.form.editTitle };
}

export default async function EditCasePage({ params }: PageProps<"/immigration/tracker/[caseId]/edit">) {
  const { caseId } = await params;
  const [, { m }] = await Promise.all([requireUser(`/immigration/tracker/${caseId}/edit`), getMessages()]);
  if (!z.uuid().safeParse(caseId).success) notFound();
  const c = await getCase(caseId);
  if (!c) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={`/immigration/tracker/${caseId}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-navy-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {m.tracker.form.cancel}
      </Link>
      <PageHeader title={m.tracker.form.editTitle} />
      <CaseForm
        action={updateCaseAction.bind(null, caseId)}
        mode="edit"
        cancelHref={`/immigration/tracker/${caseId}`}
        initial={{
          title: c.title ?? "",
          applicationType: c.application_type,
          voivodeship: c.voivodeship ?? "",
          officeName: c.office_name ?? "",
          submittedOn: c.submitted_on ?? "",
          fingerprintAppointmentAt: isoToZonedLocal(c.fingerprint_appointment_at),
          currentStage: c.current_stage,
          caseReference: c.case_reference ?? "",
          notes: c.notes ?? "",
          nextFollowUpOn: c.next_follow_up_on ?? "",
        }}
      />
    </div>
  );
}
