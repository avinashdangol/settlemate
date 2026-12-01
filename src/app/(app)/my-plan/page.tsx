import type { Metadata } from "next";
import { Info, ListChecks } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { format } from "@/lib/i18n/config";
import { getPlan, listDocuments } from "@/lib/immigration/data";
import { createPlanAction } from "@/lib/immigration/actions";
import { PLAN_CATEGORIES } from "@/config/immigration";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { ProgressBar } from "@/components/app/dash-card";
import { ActionButton } from "@/components/immigration/confirm-action";
import { AddItemForm, ChecklistItemRow } from "@/components/immigration/checklist-forms";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.myPlan.title };
}

export default async function MyPlanPage() {
  const [user, { m }] = await Promise.all([requireUser("/my-plan"), getMessages()]);
  const [plan, documents] = await Promise.all([getPlan(user.id), listDocuments(user.id)]);
  const t = m.myPlan;

  if (!plan) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <PageHeader title={t.title} subtitle={t.subtitle} />
        <EmptyState
          icon={<ListChecks className="size-6" />}
          title={t.start}
          description={t.startBody}
          action={
            <ActionButton action={createPlanAction} data-testid="plan-start">
              {t.start}
            </ActionButton>
          }
        />
      </div>
    );
  }

  const done = plan.items.filter((i) => i.completed_at).length;
  const total = plan.items.length;
  const docs = documents.map((d) => ({ id: d.id, title: d.title }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <div className="mb-6 rounded-2xl border border-border bg-white p-5 shadow-soft">
        <p className="text-sm font-medium text-navy-900" data-testid="plan-progress">
          {format(t.progress, { done, total })}
        </p>
        <ProgressBar value={total ? Math.round((done / total) * 100) : 0} className="mt-2" label={t.title} />
      </div>
      <p className="mb-8 flex items-start gap-2 rounded-lg border border-navy-100 bg-white px-3 py-2.5 text-sm text-navy-800">
        <Info className="mt-0.5 size-4 shrink-0 text-navy-600" aria-hidden />
        {t.suggestionNote}
      </p>

      <div className="space-y-8">
        {PLAN_CATEGORIES.map((cat) => {
          const items = plan.items.filter((i) => (i.category ?? "custom") === cat);
          return (
            <section key={cat} aria-labelledby={`plan-${cat}`} data-testid={`plan-${cat}`}>
              <h2 id={`plan-${cat}`} className="mb-3 text-lg font-semibold">
                {t.categories[cat]}
              </h2>
              {items.length === 0 ? (
                <p className="mb-3 text-sm text-muted-foreground">{t.empty}</p>
              ) : (
                <ul className="mb-3 space-y-2.5">
                  {items.map((item) => (
                    <ChecklistItemRow key={item.id} item={item} documents={docs} />
                  ))}
                </ul>
              )}
              {cat === "custom" && (
                <div className="rounded-2xl border border-border bg-white p-4 shadow-soft">
                  <AddItemForm checklistId={plan.id} category="custom" label={t.addCustom} testId="plan-add-form" />
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
