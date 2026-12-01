import { ALLOWED_DOCUMENT_TYPES, MAX_DOCUMENT_BYTES, type AllowedMime } from "@/config/immigration";

export type FileCheckError = "missing" | "empty" | "tooLarge" | "type";

/**
 * Detect the real file type from its first bytes. The browser-supplied MIME type
 * and file name are not trusted: a renamed executable must not pass as a PDF.
 */
export function sniffMime(head: Uint8Array): AllowedMime | null {
  const b = head;
  const ascii = (start: number, s: string) => s.split("").every((c, i) => b[start + i] === c.charCodeAt(0));
  if (ascii(0, "%PDF-")) return "application/pdf";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, "PNG") && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) return "image/webp";
  // HEIC/HEIF: ISO-BMFF "ftyp" box with a HEIF brand.
  if (ascii(4, "ftyp")) {
    const brand = String.fromCharCode(...b.slice(8, 12));
    if (["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"].includes(brand)) return "image/heic";
  }
  return null;
}

/** Validate an uploaded file's size and real type. Returns the detected MIME type. */
export async function checkUpload(file: unknown): Promise<{ ok: true; mime: AllowedMime; ext: string; bytes: Uint8Array } | { ok: false; error: FileCheckError }> {
  if (!file || typeof file !== "object" || !("arrayBuffer" in file) || !("size" in file)) return { ok: false, error: "missing" };
  const f = file as File;
  if (f.size === 0) return { ok: false, error: "empty" };
  if (f.size > MAX_DOCUMENT_BYTES) return { ok: false, error: "tooLarge" };
  const bytes = new Uint8Array(await f.arrayBuffer());
  if (bytes.byteLength > MAX_DOCUMENT_BYTES) return { ok: false, error: "tooLarge" };
  const mime = sniffMime(bytes.subarray(0, 16));
  if (!mime) return { ok: false, error: "type" };
  return { ok: true, mime, ext: ALLOWED_DOCUMENT_TYPES[mime], bytes };
}

const EXTENSIONS = Object.values(ALLOWED_DOCUMENT_TYPES).join("|");
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/**
 * True only for an object key the server itself hands out for this user:
 * <user_id>/<uuid>.<allowed ext>. Anything else (other folders, "..", odd names) is refused.
 */
export function isOwnUploadPath(path: unknown, userId: string): path is string {
  if (typeof path !== "string") return false;
  return new RegExp(`^${userId.replace(/[^0-9a-f-]/gi, "")}/${UUID}\\.(${EXTENSIONS})$`).test(path);
}

/** The extension a stored object key ends with, e.g. "pdf". */
export function extensionOf(path: string): string {
  return path.slice(path.lastIndexOf(".") + 1);
}
