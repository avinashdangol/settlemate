"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, ChevronDown, FileCheck2, Loader2, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FormStatus } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Field } from "./field";
import { caseLabel } from "./labels";
import { ConfirmAction } from "./confirm-action";
import { useI18n } from "@/lib/i18n/client";
import { idle, withEchoedValues } from "@/lib/forms";
import { cn } from "@/lib/utils";
import { CHECKLIST_TEMPLATE_KEYS } from "@/config/immigration";
import {
  addChecklistItemAction,
  createChecklistAction,
  deleteItemAction,
  toggleItemAction,
  updateItemAction,
} from "@/lib/immigration/actions";

type CaseOpt = { id: string; title: string | null; application_type: string };
type DocOpt = { id: string; title: string };

export function NewChecklistForm({ cases, defaultCaseId }: { cases: CaseOpt[]; defaultCaseId?: string }) {
  const { m } = useI18n();
  const t = m.checklists.form;
  const [state, action] = useActionState(createChecklistAction, idle);
  const fe = state.fieldErrors ?? {};
  const v = withEchoedValues({ title: "", template: "residence_application", caseId: defaultCaseId ?? "" }, state);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3" data-testid="new-checklist-form" noValidate>
      <FormStatus className="sm:col-span-3" kind="error" message={state.status === "error" && !state.fieldErrors ? m.formErrors.generic : undefined} />
      <Field name="checklist-title" label={t.title} errorKey={fe.title}>
        {(a) => <Input {...a} name="title" maxLength={160} required defaultValue={v.title} />}
      </Field>
      <Field name="checklist-template" label={t.template} errorKey={fe.template}>
        {(a) => (
          <Select {...a} name="template" defaultValue={v.template}>
            {CHECKLIST_TEMPLATE_KEYS.map((k) => (
              <option key={k} value={k}>
                {m.checklists.templates[k].name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field name="checklist-case" label={t.caseId} errorKey={fe.caseId}>
        {(a) => (
          <Select {...a} name="caseId" defaultValue={v.caseId}>
            <option value="">{m.checklists.noCase}</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {caseLabel(m, c)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="sm:col-span-3">
        <SubmitButton pendingLabel={t.creating} data-testid="checklist-create">
          {t.create}
        </SubmitButton>
      </div>
    </form>
  );
}

/** Resets a form after each successful submit (state.nonce changes). */
function useResetOnSuccess(nonce: number | undefined) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (nonce) ref.current?.reset();
  }, [nonce]);
  return ref;
}

export function AddItemForm({ checklistId, category, label, testId }: { checklistId: string; category?: string; label?: string; testId?: string }) {
  const { m } = useI18n();
  const t = m.checklists.item;
  const [state, action] = useActionState(addChecklistItemAction, idle);
  const ref = useResetOnSuccess(state.nonce);
  const fe = state.fieldErrors ?? {};
  const fieldName = `item-title-${category ?? "main"}`;
  return (
    <form ref={ref} action={action} className="flex flex-col gap-2 sm:flex-row sm:items-start" data-testid={testId ?? "add-item-form"} noValidate>
      <input type="hidden" name="checklistId" value={checklistId} />
      {category && <input type="hidden" name="category" value={category} />}
      <Field name={fieldName} label={label ?? t.add} errorKey={fe.title ?? (state.status === "error" && !state.fieldErrors ? "generic" : undefined)} className="flex-1 [&_label]:sr-only [&>div]:mt-0">
        {(a) => <Input {...a} name="title" maxLength={200} placeholder={t.titlePlaceholder} required />}
      </Field>
      <SubmitButton variant="outline" pendingLabel={t.adding}>
        {label ?? t.add}
      </SubmitButton>
    </form>
  );
}

function ToggleButton({ done, label }: { done: boolean; label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      disabled={pending}
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        done ? "border-brand-green bg-brand-green text-white" : "border-navy-300 bg-white hover:border-navy-500",
      )}
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : done && <Check className="size-4" aria-hidden />}
    </button>
  );
}

export type ItemView = {
  id: string;
  title: string;
  description: string | null;
  is_required: boolean;
  is_legal_requirement: boolean;
  document_id: string | null;
  notes: string | null;
  completed_at: string | null;
};

export function ChecklistItemRow({ item, documents }: { item: ItemView; documents: DocOpt[] }) {
  const { m } = useI18n();
  const t = m.checklists.item;
  const done = Boolean(item.completed_at);
  const [state, action] = useActionState(updateItemAction, idle);
  // The panel is open for the save "generation" it was opened in, so it closes after a successful save.
  const [openFor, setOpenFor] = useState<number | null>(null);
  const open = openFor !== null && openFor === (state.nonce ?? 0);
  const setOpen = (next: (o: boolean) => boolean) => setOpenFor(next(open) ? (state.nonce ?? 0) : null);
  const doc = documents.find((d) => d.id === item.document_id);

  return (
    <li className="rounded-xl border border-border bg-white p-3 sm:p-4" data-testid="checklist-item" data-done={done}>
      <div className="flex items-start gap-3">
        <form action={toggleItemAction.bind(null, item.id, !done)} className="mt-0.5">
          <ToggleButton done={done} label={`${done ? t.markUndone : t.markDone}: ${item.title}`} />
        </form>
        <div className="min-w-0 flex-1">
          <p className={cn("font-medium break-words text-navy-900", done && "text-muted-foreground line-through")}>{item.title}</p>
          {item.description && <p className="mt-0.5 text-sm text-muted-foreground">{item.description}</p>}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {item.is_legal_requirement ? <Badge variant="warning">{m.checklists.legal}</Badge> : <Badge variant="outline">{m.checklists.suggestion}</Badge>}
            {item.is_required && <Badge>{m.checklists.required}</Badge>}
            {doc && (
              <Badge variant="success">
                <FileCheck2 className="size-3" aria-hidden /> {doc.title}
              </Badge>
            )}
          </div>
          {item.notes && !open && <p className="mt-2 text-sm whitespace-pre-line text-navy-800">{item.notes}</p>}
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm text-navy-700 hover:bg-secondary"
        >
          {t.edit}
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
        </button>
      </div>
      {open && (
        <div className="mt-3 space-y-3 border-t border-border pt-3">
          <form action={action} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="itemId" value={item.id} />
            <FormStatus className="sm:col-span-2" kind="error" message={state.status === "error" ? m.formErrors.generic : undefined} />
            <Field name={`notes-${item.id}`} label={t.notes} className="sm:col-span-2">
              {(a) => <Textarea {...a} name="notes" rows={2} maxLength={2000} defaultValue={item.notes ?? ""} />}
            </Field>
            <Field name={`doc-${item.id}`} label={t.linkDocument}>
              {(a) => (
                <Select {...a} name="documentId" defaultValue={item.document_id ?? ""}>
                  <option value="">{t.noDocument}</option>
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="flex items-end gap-2">
              <SubmitButton size="sm">{t.save}</SubmitButton>
            </div>
          </form>
          <ConfirmAction action={deleteItemAction.bind(null, item.id)} label={t.delete} confirmText={t.delete} icon={<Trash2 />} variant="ghost" />
        </div>
      )}
    </li>
  );
}
