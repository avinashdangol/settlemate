import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { createCaseAction } from "@/lib/immigration/actions";
import { PageHeader } from "@/components/app/page-header";
import { CaseForm, emptyCase } from "@/components/immigration/case-form";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.tracker.form.createTitle };
}

export default async function NewCasePage() {
  const [, { m }] = await Promise.all([requireUser("/immigration/tracker/new"), getMessages()]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href="/immigration/tracker" className="mb-4 inline-flex items-center gap-1.5 text-sm text-navy-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {m.tracker.detail.back}
      </Link>
      <PageHeader title={m.tracker.form.createTitle} />
      <CaseForm action={createCaseAction} initial={emptyCase} mode="create" cancelHref="/immigration/tracker" />
    </div>
  );
}
