import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Info, Trash2 } from "lucide-react";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { format } from "@/lib/i18n/config";
import { getChecklist, listDocuments } from "@/lib/immigration/data";
import { deleteChecklistAction } from "@/lib/immigration/actions";
import { PageHeader } from "@/components/app/page-header";
import { ProgressBar } from "@/components/app/dash-card";
import { AddItemForm, ChecklistItemRow } from "@/components/immigration/checklist-forms";
import { ConfirmAction } from "@/components/immigration/confirm-action";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.checklists.title };
}

export default async function ChecklistPage({ params }: PageProps<"/immigration/tracker/checklists/[checklistId]">) {
  const { checklistId } = await params;
  const [user, { m }] = await Promise.all([requireUser(`/immigration/tracker/checklists/${checklistId}`), getMessages()]);
  if (!z.uuid().safeParse(checklistId).success) notFound();
  const list = await getChecklist(checklistId);
  // The settlement plan has its own page.
  if (!list || list.kind !== "immigration") notFound();
  const documents = await listDocuments(user.id);
  const done = list.items.filter((i) => i.completed_at).length;
  const total = list.items.length;
  const backHref = list.case_id ? `/immigration/tracker/${list.case_id}` : "/immigration/tracker";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={backHref} className="mb-4 inline-flex items-center gap-1.5 text-sm text-navy-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {m.checklists.back}
      </Link>
      <PageHeader title={list.title} subtitle={format(m.checklists.progress, { done, total })} />
      <ProgressBar value={total ? Math.round((done / total) * 100) : 0} label={list.title} className="-mt-4 mb-6" />

      <p className="mb-6 flex items-start gap-2 rounded-lg border border-navy-100 bg-white px-3 py-2.5 text-sm text-navy-800">
        <Info className="mt-0.5 size-4 shrink-0 text-navy-600" aria-hidden />
        {m.checklists.suggestionNote}
      </p>

      {list.items.length === 0 ? (
        <p className="mb-4 rounded-xl border border-dashed border-border bg-white p-6 text-center text-sm text-muted-foreground">{m.checklists.emptyBody}</p>
      ) : (
        <ul className="mb-4 space-y-2.5" data-testid="checklist-items">
          {list.items.map((item) => (
            <ChecklistItemRow key={item.id} item={item} documents={documents.map((d) => ({ id: d.id, title: d.title }))} />
          ))}
        </ul>
      )}

      <div className="rounded-2xl border border-border bg-white p-4 shadow-soft">
        <AddItemForm checklistId={list.id} />
      </div>

      <div className="mt-10">
        <ConfirmAction action={deleteChecklistAction.bind(null, list.id)} label={m.checklists.delete} confirmText={m.checklists.deleteConfirm} icon={<Trash2 />} />
      </div>
    </div>
  );
}
