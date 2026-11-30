import Link from "next/link";
import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth/session";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { AuthHeader } from "@/components/auth/auth-header";
import { FormStatus } from "@/components/ui/form-message";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.auth.reset.title };
}

/**
 * Reached from the password-reset email via /auth/confirm, which signs the user in
 * with a short-lived recovery session. Without a session the link was invalid.
 */
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const [{ m }, user, sp] = await Promise.all([getMessages(), getCurrentUser(), searchParams]);
  const invalid = sp.error === "invalid_link" || !user;
  return (
    <>
      <AuthHeader title={m.auth.reset.title} subtitle={invalid ? undefined : m.auth.reset.subtitle} />
      {invalid ? (
        <div className="space-y-5">
          <FormStatus kind="error" message={m.auth.reset.invalidLink} />
          <Link href="/forgot-password" className="block text-center text-sm font-semibold text-navy-700 hover:underline">
            {m.auth.forgot.submit}
          </Link>
        </div>
      ) : (
        <ResetPasswordForm />
      )}
    </>
  );
}
