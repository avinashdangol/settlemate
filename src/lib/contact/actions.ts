"use server";

import { headers } from "next/headers";
import { contactSchema } from "@/lib/validation/contact";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { checkRateLimit } from "@/lib/security/rate-limit";

export type ContactState = {
  status: "idle" | "success" | "error" | "not_configured";
  fieldErrors?: Partial<Record<"email" | "message" | "name", string>>;
  error?: "rateLimited" | "generic";
  values?: { name?: string; email?: string; message?: string };
};

const categoryMap = { contact: "contact", feedback_general: "general", bug: "bug", content: "content" } as const;

export async function submitContactAction(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const values = { name: raw.name, email: raw.email, message: raw.message };
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: ContactState["fieldErrors"] = {};
    for (const i of parsed.error.issues) {
      const k = i.path[0] as "email" | "message" | "name";
      if (k === ("website" as string)) return { status: "success" }; // silently drop bots
      fieldErrors[k] ??= i.message;
    }
    return { status: "error", fieldErrors, values };
  }
  if (!isSupabaseConfigured()) return { status: "not_configured", values };

  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? "unknown").trim();
  if (!(await checkRateLimit(`contact:${ip}`, 5, 3600))) return { status: "error", error: "rateLimited", values };

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase.from("feedback").insert({
    user_id: auth.user?.id ?? null,
    name: parsed.data.name || null,
    email: parsed.data.email,
    category: categoryMap[parsed.data.category],
    message: parsed.data.message,
    page_path: "/contact",
  });
  if (error) {
    console.error("[contact] insert failed", error.code);
    return { status: "error", error: "generic", values };
  }
  return { status: "success" };
}
