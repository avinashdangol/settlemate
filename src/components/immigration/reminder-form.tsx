"use client";

import { useActionState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { FormStatus } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Field } from "./field";
import { caseLabel } from "./labels";
import { useI18n } from "@/lib/i18n/client";
import { idle, withEchoedValues } from "@/lib/forms";
import { REMINDER_TYPES } from "@/config/immigration";
import { createReminderAction } from "@/lib/immigration/actions";

type CaseOpt = { id: string; title: string | null; application_type: string };

export function ReminderForm({ cases, fixedCaseId, compact }: { cases: CaseOpt[]; fixedCaseId?: string; compact?: boolean }) {
  const { m } = useI18n();
  const t = m.reminders.form;
  const [state, action] = useActionState(createReminderAction, idle);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.nonce) ref.current?.reset();
  }, [state.nonce]);
  const fe = state.fieldErrors ?? {};
  const v = withEchoedValues({ type: "appointment", title: "", dueAt: "", notifyDaysBefore: "3", notes: "", caseId: fixedCaseId ?? "" }, state);

  return (
    <form ref={ref} action={action} className={compact ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"} data-testid="reminder-form" noValidate>
      <FormStatus className="sm:col-span-2" kind="success" message={state.status === "success" ? t.saved : undefined} />
      <FormStatus className="sm:col-span-2" kind="error" message={state.status === "error" && !state.fieldErrors ? m.formErrors[(state.error as keyof typeof m.formErrors) ?? "generic"] ?? m.formErrors.generic : undefined} />
      <Field name="reminder-type" label={t.type} errorKey={fe.type}>
        {(a) => (
          <Select {...a} name="type" defaultValue={v.type}>
            {REMINDER_TYPES.map((k) => (
              <option key={k} value={k}>
                {m.reminders.types[k]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field name="reminder-title" label={t.title} errorKey={fe.title}>
        {(a) => <Input {...a} name="title" maxLength={160} placeholder={t.titlePlaceholder} required defaultValue={v.title} />}
      </Field>
      <Field name="reminder-due" label={t.dueAt} errorKey={fe.dueAt}>
        {(a) => <Input {...a} type="datetime-local" name="dueAt" required defaultValue={v.dueAt} />}
      </Field>
      <Field name="reminder-notify" label={t.notifyDaysBefore} errorKey={fe.notifyDaysBefore}>
        {(a) => <Input {...a} type="number" name="notifyDaysBefore" min={0} max={90} defaultValue={v.notifyDaysBefore} />}
      </Field>
      {fixedCaseId ? (
        <input type="hidden" name="caseId" value={fixedCaseId} />
      ) : (
        cases.length > 0 && (
          <Field name="reminder-case" label={t.caseId} errorKey={fe.caseId}>
            {(a) => (
              <Select {...a} name="caseId" defaultValue={v.caseId}>
                <option value="">{m.documents.form.noCase}</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {caseLabel(m, c)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )
      )}
      <Field name="reminder-notes" label={t.notes} errorKey={fe.notes} className="sm:col-span-2">
        {(a) => <Textarea {...a} name="notes" rows={2} maxLength={2000} defaultValue={v.notes} />}
      </Field>
      <div className="sm:col-span-2">
        <SubmitButton pendingLabel={t.saving} data-testid="reminder-save">
          {t.save}
        </SubmitButton>
      </div>
    </form>
  );
}
