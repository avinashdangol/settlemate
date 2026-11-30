import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getMessages } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { AuthHeader, SetupNotice } from "@/components/auth/auth-header";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.auth.forgot.title };
}

export default async function ForgotPasswordPage() {
  const { m } = await getMessages();
  return (
    <>
      <AuthHeader title={m.auth.forgot.title} subtitle={m.auth.forgot.subtitle} />
      {!isSupabaseConfigured() && <SetupNotice message={m.auth.notConfigured} />}
      <ForgotPasswordForm />
      <Link href="/login" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden />
        {m.auth.forgot.backToLogin}
      </Link>
    </>
  );
}
