/** Private storage bucket for user documents (see supabase/migrations/*_storage.sql). */
export const DOCUMENTS_BUCKET = "user-documents";
/** Signed download links expire quickly; the page asks for a fresh one on each click. */
export const SIGNED_URL_SECONDS = 60;
