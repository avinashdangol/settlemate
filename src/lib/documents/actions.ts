"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeContext } from "@/lib/immigration/guard";
import { checkUpload } from "./file-check";
import { fail, ok, type FormState } from "@/lib/forms";
import { documentMetaSchema, fieldErrorsOf, formToObject } from "@/lib/validation/immigration";
import { DOCUMENTS_BUCKET } from "./constants";

function revalidateDocuments(caseId?: string | null) {
  revalidatePath("/documents");
  revalidatePath("/dashboard");
  if (caseId) revalidatePath(`/immigration/tracker/${caseId}`);
}

/**
 * Upload a document to private storage, then record its metadata.
 * The file's real type is detected from its bytes; the object key is generated
 * here (<user_id>/<uuid>.<ext>) so users can never choose or guess paths.
 * If the metadata insert fails, the stored object is removed again.
 */
export async function uploadDocumentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const meta = documentMetaSchema.safeParse(formToObject(formData));
  const file = await checkUpload(formData.get("file"));
  const fieldErrors = meta.success ? {} : fieldErrorsOf(meta.error);
  if (!file.ok) fieldErrors.file = file.error;
  if (!meta.success || !file.ok) return fail("invalid", fieldErrors, formToObject(formData));

  const { user, supabase, allowed } = await writeContext("upload");
  if (!allowed) return fail("rateLimited");

  const path = `${user.id}/${randomUUID()}.${file.ext}`;
  const { error: uploadError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .upload(path, file.bytes, { contentType: file.mime, upsert: false, cacheControl: "private, max-age=0" });
  if (uploadError) {
    console.error("[documents] upload failed", uploadError.message);
    return fail("storage");
  }

  const d = meta.data;
  const { error } = await supabase.from("user_documents").insert({
    user_id: user.id,
    title: d.title,
    category: d.category,
    description: d.description,
    expires_on: d.expiresOn,
    case_id: d.caseId,
    storage_path: path,
    mime_type: file.mime,
    size_bytes: file.bytes.byteLength,
  });
  if (error) {
    console.error("[documents] metadata insert failed", error.code);
    await supabase.storage.from(DOCUMENTS_BUCKET).remove([path]);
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
