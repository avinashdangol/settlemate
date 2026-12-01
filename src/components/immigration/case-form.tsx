"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ShieldAlert } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FormStatus } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Field } from "./field";
import { useI18n } from "@/lib/i18n/client";
import { idle, withEchoedValues, type FormState } from "@/lib/forms";
import { APPLICATION_TYPES, CASE_STAGES, VOIVODESHIPS } from "@/config/immigration";

export type CaseValues = {
  title: string;
  applicationType: string;
  voivodeship: string;
  officeName: string;
  submittedOn: string;
  fingerprintAppointmentAt: string;
  currentStage: string;
  caseReference: string;
  notes: string;
  nextFollowUpOn: string;
};

export const emptyCase: CaseValues = {
  title: "",
  applicationType: "",
  voivodeship: "mazowieckie",
  officeName: "",
  submittedOn: "",
  fingerprintAppointmentAt: "",
  currentStage: "preparing_documents",
  caseReference: "",
  notes: "",
  nextFollowUpOn: "",
};

export function CaseForm({
  action,
  initial: initialValues,
  mode,
  cancelHref,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initial: CaseValues;
  mode: "create" | "edit";
  cancelHref: string;
}) {
  const { m } = useI18n();
  const t = m.tracker.form;
  const [state, formAction] = useActionState(action, idle);
  const fe = state.fieldErrors ?? {};
  const initial = withEchoedValues(initialValues, state);

  return (
    <form action={formAction} className="space-y-6" data-testid="case-form" noValidate>
      <FormStatus kind="error" message={state.status === "error" && !state.fieldErrors ? m.formErrors[(state.error as keyof typeof m.formErrors) ?? "generic"] ?? m.formErrors.generic : undefined} />
      <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-bg px-3 py-2.5 text-sm text-warning">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        {m.tracker.privacyNote}
      </p>

      <section className="grid gap-5 rounded-2xl border border-border bg-white p-5 shadow-soft sm:grid-cols-2 sm:p-6">
        <Field name="applicationType" label={t.applicationType} errorKey={fe.applicationType}>
          {(a) => (
            <Select {...a} name="applicationType" defaultValue={initial.applicationType} required>
              <option value="" disabled>
                {t.selectPlaceholder}
              </option>
              {APPLICATION_TYPES.map((v) => (
                <option key={v} value={v}>
                  {m.caseFields.applicationType[v]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field name="currentStage" label={t.currentStage} errorKey={fe.currentStage}>
          {(a) => (
            <Select {...a} name="currentStage" defaultValue={initial.currentStage} required>
              {CASE_STAGES.map((v) => (
                <option key={v} value={v}>
                  {m.caseFields.stage[v]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field name="title" label={t.title} errorKey={fe.title} className="sm:col-span-2">
          {(a) => <Input {...a} name="title" maxLength={120} placeholder={t.titlePlaceholder} defaultValue={initial.title} />}
        </Field>
        <Field name="voivodeship" label={t.voivodeship} errorKey={fe.voivodeship}>
          {(a) => (
            <Select {...a} name="voivodeship" defaultValue={initial.voivodeship}>
              <option value="">{t.voivodeshipPlaceholder}</option>
              {Object.entries(VOIVODESHIPS).map(([k, name]) => (
                <option key={k} value={k}>
                  {name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field name="officeName" label={t.officeName} errorKey={fe.officeName}>
          {(a) => <Input {...a} name="officeName" maxLength={200} placeholder={t.officePlaceholder} defaultValue={initial.officeName} />}
        </Field>
        <Field name="caseReference" label={t.caseReference} hint={t.caseReferenceHint} errorKey={fe.caseReference} className="sm:col-span-2">
          {(a) => <Input {...a} name="caseReference" maxLength={80} autoComplete="off" defaultValue={initial.caseReference} />}
        </Field>
      </section>

      <section className="grid gap-5 rounded-2xl border border-border bg-white p-5 shadow-soft sm:grid-cols-3 sm:p-6">
        <Field name="submittedOn" label={t.submittedOn} errorKey={fe.submittedOn}>
          {(a) => <Input {...a} type="date" name="submittedOn" defaultValue={initial.submittedOn} />}
        </Field>
        <Field name="fingerprintAppointmentAt" label={t.fingerprintAppointmentAt} errorKey={fe.fingerprintAppointmentAt}>
          {(a) => <Input {...a} type="datetime-local" name="fingerprintAppointmentAt" defaultValue={initial.fingerprintAppointmentAt} />}
        </Field>
        <Field name="nextFollowUpOn" label={t.nextFollowUpOn} errorKey={fe.nextFollowUpOn}>
          {(a) => <Input {...a} type="date" name="nextFollowUpOn" defaultValue={initial.nextFollowUpOn} />}
        </Field>
        <Field name="notes" label={t.notes} errorKey={fe.notes} className="sm:col-span-3">
          {(a) => <Textarea {...a} name="notes" maxLength={5000} rows={4} defaultValue={initial.notes} />}
        </Field>
      </section>

      <div className="flex flex-wrap gap-3">
        <SubmitButton pendingLabel={t.saving} data-testid="case-save">
          {mode === "create" ? t.create : t.save}
        </SubmitButton>
        <Button asChild variant="ghost">
          <Link href={cancelHref}>{t.cancel}</Link>
        </Button>
      </div>
    </form>
  );
}
