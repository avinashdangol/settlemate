import { describe, expect, it } from "vitest";
import { loginSchema, mapAuthError, registerSchema, resetPasswordSchema, toFieldErrors } from "@/lib/validation/auth";
import { isProtectedPath, safeNextPath } from "@/config/routes";

describe("registration validation", () => {
  const valid = { fullName: "Asha", email: "Asha@Example.com ", password: "warsaw2026", consent: "on" };

  it("accepts a valid registration and normalises email", () => {
    const r = registerSchema.safeParse(valid);
    expect(r.success).toBe(true);
    expect(r.success && r.data.email).toBe("asha@example.com");
  });

  it.each([
    [{ email: "not-an-email" }, "email", "invalidEmail"],
    [{ password: "short1" }, "password", "passwordTooShort"],
    [{ password: "onlyletters" }, "password", "passwordWeak"],
    [{ password: "12345678" }, "password", "passwordWeak"],
    [{ fullName: "  " }, "fullName", "nameRequired"],
    [{ consent: undefined }, "consent", "consentRequired"],
  ])("rejects %o", (patch, field, key) => {
    const r = registerSchema.safeParse({ ...valid, ...patch });
    expect(r.success).toBe(false);
    if (!r.success) expect(toFieldErrors(r.error)[field]).toBe(key);
  });

  it("accepts non-Latin letters in passwords", () => {
    expect(registerSchema.safeParse({ ...valid, password: "पासवर्ड2026" }).success).toBe(true);
  });
});

describe("login / reset validation", () => {
  it("requires email and password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
  it("requires matching passwords on reset", () => {
    const r = resetPasswordSchema.safeParse({ password: "newpass123", confirmPassword: "newpass124" });
    expect(r.success).toBe(false);
    if (!r.success) expect(toFieldErrors(r.error).confirmPassword).toBe("passwordsDontMatch");
  });
});

describe("auth error mapping", () => {
  it("maps Supabase errors without leaking internals", () => {
    expect(mapAuthError({ code: "invalid_credentials" })).toBe("invalidCredentials");
    expect(mapAuthError({ code: "email_not_confirmed" })).toBe("emailNotConfirmed");
    expect(mapAuthError({ status: 429 })).toBe("rateLimited");
    expect(mapAuthError({ message: "database exploded at 10.0.0.3" })).toBe("generic");
  });
});

describe("route protection helpers", () => {
  it("knows which paths are private", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/documents/123")).toBe(true);
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/dashboarding")).toBe(false);
  });
  it("blocks open redirects", () => {
    expect(safeNextPath("/immigration")).toBe("/immigration");
    expect(safeNextPath("https://evil.com")).toBe("/dashboard");
    expect(safeNextPath("//evil.com")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.com")).toBe("/dashboard");
    // The URL parser strips tabs/newlines, which would turn these into "//evil.com".
    expect(safeNextPath("/\t/evil.com")).toBe("/dashboard");
    expect(safeNextPath("/\n/evil.com")).toBe("/dashboard");
    expect(safeNextPath("/\r\n/evil.com")).toBe("/dashboard");
    expect(safeNextPath("/immigration/tracker?tab=docs")).toBe("/immigration/tracker?tab=docs");
    expect(safeNextPath(undefined)).toBe("/dashboard");
  });
});
