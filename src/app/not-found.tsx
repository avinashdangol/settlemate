import Link from "next/link";
import { getMessages } from "@/lib/i18n/server";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/brand/logo";

export default async function NotFound() {
  const { m } = await getMessages();
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <LogoMark className="size-12" />
      <p className="mt-8 text-sm font-semibold text-brand-green">404</p>
      <h1 className="mt-2 text-3xl font-bold">{m.notFound.title}</h1>
      <p className="mt-3 max-w-md text-muted-foreground">{m.notFound.description}</p>
      <Button asChild className="mt-8">
        <Link href="/">{m.notFound.home}</Link>
      </Button>
    </main>
  );
}
