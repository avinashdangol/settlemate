import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { getMessages } from "@/lib/i18n/server";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { m } = await getMessages();
  return (
    <div className="flex min-h-dvh flex-col bg-navy-50">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Logo />
        <LanguageSwitcher />
      </header>
      <main id="main" className="flex flex-1 items-start justify-center px-4 pb-16 pt-4 sm:items-center sm:pt-0">
        <div className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-soft sm:p-8">{children}</div>
      </main>
      <footer className="pb-6 text-center text-xs text-muted-foreground">
        <Link href="/privacy" className="hover:text-navy-900">{m.footer.privacy}</Link>
        <span className="mx-2" aria-hidden>·</span>
        <Link href="/terms" className="hover:text-navy-900">{m.footer.terms}</Link>
      </footer>
    </div>
  );
}
