"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeContext } from "@/lib/immigration/guard";
import { checkUpload, extensionOf, isOwnUploadPath } from "./file-check";
import { ALLOWED_DOCUMENT_TYPES, MAX_DOCUMENT_BYTES, type AllowedMime } from "@/config/immigration";
import { fail, ok, type FormState } from "@/lib/forms";
import { documentMetaSchema, fieldErrorsOf, formToObject } from "@/lib/validation/immigration";
import { DOCUMENTS_BUCKET } from "./constants";

function revalidateDocuments(caseId?: string | null) {
  revalidatePath("/documents");
  revalidatePath("/dashboard");
  if (caseId) revalidatePath(`/immigration/tracker/${caseId}`);
}

export type PrepareUploadResult =
  | { ok: true; path: string; token: string }
  | { ok: false; error: "type" | "tooLarge" | "empty" | "rateLimited" | "storage" };

/**
 * Step 1 of an upload: hand the browser a one-time signed URL for a fresh object key.
 *
 * Files go straight from the browser to private storage instead of through a Server
 * Action, because hosting platforms cap function request bodies (4.5 MB on Vercel),
 * which is well below our 10 MB limit. The object key is generated here
 * (<user_id>/<uuid>.<ext>) so users can never choose or guess paths, and the bucket
 * enforces the size and type limits on the upload itself.
 */
export async function prepareDocumentUploadAction(input: { mime: string; size: number }): Promise<PrepareUploadResult> {
  const mime = input?.mime as AllowedMime;
  if (typeof mime !== "string" || !Object.hasOwn(ALLOWED_DOCUMENT_TYPES, mime)) return { ok: false, error: "type" };
  if (typeof input.size !== "number" || !Number.isFinite(input.size) || input.size <= 0) return { ok: false, error: "empty" };
  if (input.size > MAX_DOCUMENT_BYTES) return { ok: false, error: "tooLarge" };

  const { user, supabase, allowed } = await writeContext("upload");
  if (!allowed) return { ok: false, error: "rateLimited" };

  const path = `${user.id}/${randomUUID()}.${ALLOWED_DOCUMENT_TYPES[mime]}`;
  const { data, error } = await supabase.storage.from(DOCUMENTS_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[documents] signed upload url failed", error?.message);
    return { ok: false, error: "storage" };
  }
  return { ok: true, path: data.path, token: data.token };
}

/**
 * Step 2 of an upload: record the document's metadata.
 * The stored file is read back and its real type is detected from its bytes; the
 * browser-supplied type and file name are not trusted. If the file fails the check
 * or the metadata insert fails, the stored object is removed again.
 */
export async function uploadDocumentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const meta = documentMetaSchema.safeParse(formToObject(formData));
  const storagePath = formData.get("storagePath");
  const fieldErrors = meta.success ? {} : fieldErrorsOf(meta.error);
  if (!storagePath) fieldErrors.file = "missing";
  if (!meta.success || !storagePath) return fail("invalid", fieldErrors, formToObject(formData));

  const { user, supabase, allowed } = await writeContext();
  if (!allowed) return fail("rateLimited");
  if (!isOwnUploadPath(storagePath, user.id)) return fail("invalid", { file: "missing" }, formToObject(formData));

  const removeStored = () => supabase.storage.from(DOCUMENTS_BUCKET).remove([storagePath]);
  const { data: blob, error: downloadError } = await supabase.storage.from(DOCUMENTS_BUCKET).download(storagePath);
  if (downloadError || !blob) {
    console.error("[documents] stored file not found", downloadError?.message);
    return fail("storage");
  }
  const file = await checkUpload(blob);
  if (!file.ok || file.ext !== extensionOf(storagePath)) {
    await removeStored();
    return fail("invalid", { file: file.ok ? "type" : file.error }, formToObject(formData));
  }

  const d = meta.data;
  const { error } = await supabase.from("user_documents").insert({
    user_id: user.id,
    title: d.title,
    category: d.category,
    description: d.description,
    expires_on: d.expiresOn,
    case_id: d.caseId,
    storage_path: storagePath,
    mime_type: file.mime,
    size_bytes: file.bytes.byteLength,
  });
  if (error) {
    console.error("[documents] metadata insert failed", error.code);
    // 23505: this object is already recorded (e.g. a double submit) — keep the file.
    if (error.code !== "23505") await removeStored();
    return fail();
  }
  revalidateDocuments(d.caseId);
  return ok();
}

/** Delete the stored file first, then its metadata, so no orphaned file is left behind. */
export async function deleteDocumentAction(documentId: string): Promise<void> {
  if (!z.uuid().safeParse(documentId).success) return;
  const { supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { data: doc } = await supabase.from("user_documents").select("storage_path, case_id").eq("id", documentId).maybeSingle();
  if (!doc) return;
  const { error: storageError } = await supabase.storage.from(DOCUMENTS_BUCKET).remove([doc.storage_path]);
  if (storageError) {
    console.error("[documents] storage delete failed", storageError.message);
    return;
  }
  const { error } = await supabase.from("user_documents").delete().eq("id", documentId);
  if (error) console.error("[documents] metadata delete failed", error.code);
  // Checklist items pointing at this document lose the link (ON DELETE SET NULL); keep is_uploaded honest.
  await supabase.from("checklist_items").update({ is_uploaded: false }).is("document_id", null).eq("is_uploaded", true);
  revalidateDocuments(doc.case_id);
}
