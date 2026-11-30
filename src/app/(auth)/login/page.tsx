import Link from "next/link";
import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import { isGoogleAuthEnabled, isSupabaseConfigured } from "@/lib/supabase/env";
import { safeNextPath } from "@/config/routes";
import { LoginForm } from "@/components/auth/auth-forms";
import { AuthHeader, Divider, SetupNotice } from "@/components/auth/auth-header";
import { GoogleButton } from "@/components/auth/google-button";
import { FormStatus } from "@/components/ui/form-message";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.auth.login.title };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { m } = await getMessages();
  const sp = await searchParams;
  const next = safeNextPath(typeof sp.next === "string" ? sp.next : undefined);
  const oauthError = sp.error === "oauth";
  return (
    <>
      <AuthHeader title={m.auth.login.title} subtitle={m.auth.login.subtitle} />
      {!isSupabaseConfigured() && <SetupNotice message={m.auth.notConfigured} />}
      {oauthError && <FormStatus kind="error" message={m.auth.errors.generic} className="mb-5" />}
      {isGoogleAuthEnabled() && isSupabaseConfigured() && (
        <>
          <GoogleButton label={m.auth.google} next={next} />
          <Divider label={m.auth.orContinueWith} />
        </>
      )}
      <LoginForm next={next} />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {m.auth.login.noAccount}{" "}
        <Link href="/register" className="font-semibold text-navy-700 hover:underline">
          {m.auth.login.register}
        </Link>
      </p>
    </>
  );
}
