import Link from "next/link";
import type { Metadata } from "next";
import { MailCheck } from "lucide-react";
import { getMessages } from "@/lib/i18n/server";
import { format } from "@/lib/i18n/config";
import { ResendVerificationForm } from "@/components/auth/auth-forms";
import { FormStatus } from "@/components/ui/form-message";
import { Button } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.auth.verify.title };
}

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const [{ m }, sp] = await Promise.all([getMessages(), searchParams]);
  const email = typeof sp.email === "string" ? sp.email.slice(0, 254) : undefined;
  const status = sp.status;

  if (status === "verified") {
    return (
      <div className="space-y-5 text-center">
        <MailCheck className="mx-auto size-10 text-brand-green" aria-hidden />
        <FormStatus kind="success" message={m.auth.verify.verified} />
        <Button asChild className="w-full">
          <Link href="/dashboard">{m.auth.verify.goToDashboard}</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
          <MailCheck className="size-7" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-bold">{m.auth.verify.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {email ? format(m.auth.verify.subtitle, { email }) : m.auth.verify.subtitleNoEmail}
        </p>
      </div>
      {status === "failed" && <FormStatus kind="error" message={m.auth.verify.failed} className="mb-5" />}
      <ResendVerificationForm email={email} />
    </>
  );
}
