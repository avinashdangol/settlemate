import Link from "next/link";
import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import { isGoogleAuthEnabled, isSupabaseConfigured } from "@/lib/supabase/env";
import { RegisterForm } from "@/components/auth/auth-forms";
import { AuthHeader, Divider, SetupNotice } from "@/components/auth/auth-header";
import { GoogleButton } from "@/components/auth/google-button";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.auth.register.title };
}

export default async function RegisterPage() {
  const { m } = await getMessages();
  return (
    <>
      <AuthHeader title={m.auth.register.title} subtitle={m.auth.register.subtitle} />
      {!isSupabaseConfigured() && <SetupNotice message={m.auth.notConfigured} />}
      {isGoogleAuthEnabled() && isSupabaseConfigured() && (
        <>
          <GoogleButton label={m.auth.google} next="/onboarding" />
          <Divider label={m.auth.orContinueWith} />
        </>
      )}
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {m.auth.register.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-navy-700 hover:underline">
          {m.auth.register.login}
        </Link>
      </p>
    </>
  );
}
