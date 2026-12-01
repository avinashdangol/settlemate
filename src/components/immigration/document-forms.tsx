"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { FormStatus, FieldError } from "@/components/ui/form-message";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Field } from "./field";
import { caseLabel } from "./labels";
import { useI18n } from "@/lib/i18n/client";
import { idle, withEchoedValues } from "@/lib/forms";
import { ALLOWED_DOCUMENT_TYPES, DOCUMENT_CATEGORIES, MAX_DOCUMENT_BYTES } from "@/config/immigration";
import { prepareDocumentUploadAction, uploadDocumentAction } from "@/lib/documents/actions";
import { sniffMime } from "@/lib/documents/file-check";
import { DOCUMENTS_BUCKET } from "@/lib/documents/constants";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatBytes } from "@/lib/dates";

type CaseOpt = { id: string; title: string | null; application_type: string };
const ACCEPT = [...Object.keys(ALLOWED_DOCUMENT_TYPES), ".heic"].join(",");

export function DocumentUploadForm({ cases, fixedCaseId }: { cases: CaseOpt[]; fixedCaseId?: string }) {
  const { m } = useI18n();
  const t = m.documents;
  const [state, action, isSaving] = useActionState(uploadDocumentAction, idle);
  const ref = useRef<HTMLFormElement>(null);
  const [clientError, setClientError] = useState<string | undefined>();
  // Errors from the direct-to-storage step (before the form action runs).
  const [uploadError, setUploadError] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);
  const pending = uploading || isSaving;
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
  const errorText = (key: string) =>
    (t.errors as Record<string, string>)[key] ?? (m.formErrors as Record<string, string>)[key] ?? m.formErrors.generic;
  const topError = uploadError
    ? errorText(uploadError)
    : state.status === "error" && !state.fieldErrors
      ? errorText(state.error ?? "generic")
      : undefined;

  /**
   * The file goes straight from the browser to private storage through a one-time
   * signed URL (hosting limits request bodies to a few MB, below our 10 MB limit).
   * The form action then checks the stored file's real type and records it.
   */
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    setUploadError(undefined);
    // Quick client-side checks for a better experience; the server checks again.
    const file = (form.elements.namedItem("file") as HTMLInputElement | null)?.files?.[0];
    let err = !file ? "missing" : file.size === 0 ? "empty" : file.size > MAX_DOCUMENT_BYTES ? "tooLarge" : undefined;
    const mime = file && !err ? sniffMime(new Uint8Array(await file.slice(0, 16).arrayBuffer())) : null;
    if (file && !err && !mime) err = "type";
    setClientError(err);
    if (err || !file || !mime) return;

    const fd = new FormData(form);
    fd.delete("file");
    setUploading(true);
    try {
      const prep = await prepareDocumentUploadAction({ mime, size: file.size });
      if (!prep.ok) {
        if (prep.error === "rateLimited" || prep.error === "storage") setUploadError(prep.error);
        else setClientError(prep.error);
        return;
      }
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setUploadError("notConfigured");
        return;
      }
      const { error } = await supabase.storage
        .from(DOCUMENTS_BUCKET)
        .uploadToSignedUrl(prep.path, prep.token, file, { contentType: mime, cacheControl: "0" });
      if (error) {
        setUploadError("storage");
        return;
      }
      fd.set("storagePath", prep.path);
      startTransition(() => action(fd));
    } catch {
      setUploadError("storage");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      ref={ref}
      className="grid gap-4 sm:grid-cols-2"
      data-testid="upload-form"
      noValidate
      onSubmit={onSubmit}
      aria-busy={pending}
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
        <Button type="submit" disabled={pending} aria-busy={pending} data-testid="upload-submit">
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Upload />} {pending ? t.uploading : t.upload}
        </Button>
      </div>
    </form>
  );
}
