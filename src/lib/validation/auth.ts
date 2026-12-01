import { z } from "zod";

/**
 * Auth validation shared by client and server. Error messages are i18n keys
 * from `auth.errors`, translated at render time.
 */
export type AuthErrorKey =
  | "invalidEmail"
  | "passwordTooShort"
  | "passwordWeak"
  | "passwordsDontMatch"
  | "nameRequired"
  | "consentRequired"
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "rateLimited"
  | "generic"
  | "userExists";

const email = z.string().trim().toLowerCase().max(254).email({ message: "invalidEmail" });

const newPassword = z
  .string()
  .min(8, { message: "passwordTooShort" })
  .max(72, { message: "passwordTooShort" }) // bcrypt limit used by Supabase Auth
  .refine((v) => /[A-Za-z\p{L}]/u.test(v) && /\d/.test(v), { message: "passwordWeak" });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { message: "invalidCredentials" }).max(72),
  next: z.string().optional(),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(1, { message: "nameRequired" }).max(120, { message: "nameRequired" }),
  email,
  password: newPassword,
  consent: z.literal("on", { message: "consentRequired" }),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { message: "passwordsDontMatch", path: ["confirmPassword"] });

export type FieldErrors = Partial<Record<string, AuthErrorKey>>;

/** Flatten zod issues to { field: firstErrorKey }. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    if (!out[field]) out[field] = issue.message as AuthErrorKey;
  }
  return out;
}

/** Map Supabase Auth errors to user-facing keys without leaking internals. */
export function mapAuthError(err: { code?: string; message?: string; status?: number } | null | undefined): AuthErrorKey {
  if (!err) return "generic";
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || msg.includes("invalid login credentials")) return "invalidCredentials";
  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) return "emailNotConfirmed";
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit" || err.status === 429) return "rateLimited";
  if (code === "user_already_exists" || code === "email_exists") return "userExists";
  if (code === "weak_password") return "passwordWeak";
  return "generic";
}
