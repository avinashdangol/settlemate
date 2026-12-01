"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { FormStatus, FieldError } from "@/components/ui/form-message";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/auth/submit-button";
import { Field } from "./field";
import { caseLabel } from "./labels";
import { useI18n } from "@/lib/i18n/client";
import { idle, withEchoedValues } from "@/lib/forms";
import { ALLOWED_DOCUMENT_TYPES, DOCUMENT_CATEGORIES, MAX_DOCUMENT_BYTES } from "@/config/immigration";
import { uploadDocumentAction } from "@/lib/documents/actions";
import { formatBytes } from "@/lib/dates";

type CaseOpt = { id: string; title: string | null; application_type: string };
const ACCEPT = [...Object.keys(ALLOWED_DOCUMENT_TYPES), ".heic"].join(",");

export function DocumentUploadForm({ cases, fixedCaseId }: { cases: CaseOpt[]; fixedCaseId?: string }) {
  const { m } = useI18n();
  const t = m.documents;
  const [state, action] = useActionState(uploadDocumentAction, idle);
  const ref = useRef<HTMLFormElement>(null);
  const [clientError, setClientError] = useState<string | undefined>();
  const [picked, setPicked] = useState<{ name: string; nonce?: number }>({ name: "" });
  // The picked file's label only belongs to the submission it was picked for.
  const fileName = picked.nonce === state.nonce ? picked.name : "";
  useEffect(() => {
    if (state.nonce) ref.current?.reset();
  }, [state.nonce]);

  const fe = state.fieldErrors ?? {};
  const v = withEchoedValues({ title: "", category: "other", description: "", expiresOn: "", caseId: fixedCaseId ?? "" }, state);
  const fileErrorKey = clientError ?? fe.file;
  const fileError = fileErrorKey ? (t.errors as Record<string, string>)[fileErrorKey] : undefined;
  const topError =
    state.status === "error" && !state.fieldErrors
      ? ((t.errors as Record<string, string>)[state.error ?? ""] ?? m.formErrors[(state.error as keyof typeof m.formErrors) ?? "generic"] ?? m.formErrors.generic)
      : undefined;

  return (
    <form
      ref={ref}
      action={action}
      className="grid gap-4 sm:grid-cols-2"
      data-testid="upload-form"
      noValidate
      onSubmit={(e) => {
        // Quick client-side check for a better experience; the server checks again.
        const file = (e.currentTarget.elements.namedItem("file") as HTMLInputElement | null)?.files?.[0];
        const err = !file ? "missing" : file.size === 0 ? "empty" : file.size > MAX_DOCUMENT_BYTES ? "tooLarge" : undefined;
        setClientError(err);
        if (err) e.preventDefault();
      }}
    >
      <FormStatus className="sm:col-span-2" kind="success" message={state.status === "success" ? t.uploaded : undefined} />
      <FormStatus className="sm:col-span-2" kind="error" message={topError} />

      <div className="sm:col-span-2">
        <Label htmlFor="field-file">{t.form.file}</Label>
        <label
          htmlFor="field-file"
          className="mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-navy-200 bg-navy-50/50 px-4 py-6 text-center transition-colors hover:border-navy-400 focus-within:border-ring"
        >
          <Upload className="size-6 text-navy-600" aria-hidden />
          <span className="text-sm font-medium break-all text-navy-900">{fileName || t.upload}</span>
          <span className="text-xs text-muted-foreground">{t.form.fileHint}</span>
          <input
            id="field-file"
            name="file"
            type="file"
            accept={ACCEPT}
            className="sr-only"
            aria-invalid={fileError ? true : undefined}
            aria-describedby={fileError ? "field-file-error" : undefined}
            data-testid="file-input"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setClientError(undefined);
              setPicked({ name: f ? `${f.name} · ${formatBytes(f.size)}` : "", nonce: state.nonce });
            }}
          />
        </label>
        <FieldError id="field-file-error" message={fileError} />
      </div>

      <Field name="doc-title" label={t.form.title} errorKey={fe.title}>
        {(a) => <Input {...a} name="title" maxLength={160} placeholder={t.form.titlePlaceholder} required defaultValue={v.title} />}
      </Field>
      <Field name="doc-category" label={t.form.category} errorKey={fe.category}>
        {(a) => (
          <Select {...a} name="category" defaultValue={v.category}>
            {DOCUMENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t.categories[c]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field name="doc-expires" label={t.form.expiresOn} errorKey={fe.expiresOn}>
        {(a) => <Input {...a} type="date" name="expiresOn" defaultValue={v.expiresOn} />}
      </Field>
      {fixedCaseId ? (
        <input type="hidden" name="caseId" value={fixedCaseId} />
      ) : (
        <Field name="doc-case" label={t.form.caseId} errorKey={fe.caseId}>
          {(a) => (
            <Select {...a} name="caseId" defaultValue={v.caseId}>
              <option value="">{t.form.noCase}</option>
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {caseLabel(m, c)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
      <Field name="doc-description" label={t.form.description} errorKey={fe.description} className="sm:col-span-2">
        {(a) => <Textarea {...a} name="description" rows={2} maxLength={1000} defaultValue={v.description} />}
      </Field>
      <div className="sm:col-span-2">
        <SubmitButton pendingLabel={t.uploading} data-testid="upload-submit">
          <Upload /> {t.upload}
        </SubmitButton>
      </div>
    </form>
  );
}
