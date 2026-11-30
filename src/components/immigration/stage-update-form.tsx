"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { FormStatus } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Field } from "./field";
import { useI18n } from "@/lib/i18n/client";
import { idle, withEchoedValues } from "@/lib/forms";
import { CASE_STAGES } from "@/config/immigration";
import { addCaseEventAction } from "@/lib/immigration/actions";

export function StageUpdateForm({ caseId, currentStage, today }: { caseId: string; currentStage: string; today: string }) {
  const { m } = useI18n();
  const t = m.tracker.detail;
  const [state, action] = useActionState(addCaseEventAction, idle);
  const fe = state.fieldErrors ?? {};
  const v = withEchoedValues({ stage: currentStage, note: "", occurredOn: today }, state);

  return (
    // key: after a save, re-mount so the stage select shows the new current stage.
    <form key={`${currentStage}-${state.nonce ?? 0}`} action={action} className="grid gap-4 sm:grid-cols-2" data-testid="stage-form" noValidate>
      <input type="hidden" name="caseId" value={caseId} />
      <FormStatus className="sm:col-span-2" kind="success" message={state.status === "success" ? t.updateSaved : undefined} />
      <FormStatus className="sm:col-span-2" kind="error" message={state.status === "error" && !state.fieldErrors ? m.formErrors[(state.error as keyof typeof m.formErrors) ?? "generic"] ?? m.formErrors.generic : undefined} />
      <Field name="event-stage" label={t.updateStage} errorKey={fe.stage}>
        {(a) => (
          <Select {...a} name="stage" defaultValue={v.stage} data-testid="stage-select">
            {CASE_STAGES.map((s) => (
              <option key={s} value={s}>
                {m.caseFields.stage[s]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field name="event-date" label={t.updateDate} errorKey={fe.occurredOn}>
        {(a) => <Input {...a} type="date" name="occurredOn" defaultValue={v.occurredOn} />}
      </Field>
      <Field name="event-note" label={t.updateNote} errorKey={fe.note} className="sm:col-span-2">
        {(a) => <Textarea {...a} name="note" rows={2} maxLength={1000} defaultValue={v.note} />}
      </Field>
      <div className="sm:col-span-2">
        <SubmitButton data-testid="stage-save">{t.saveUpdate}</SubmitButton>
      </div>
    </form>
  );
}
