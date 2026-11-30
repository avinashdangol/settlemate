import { Info } from "lucide-react";
import { getMessages } from "@/lib/i18n/server";

/** Long-form page shell for About / legal content (English source, notice for other locales). */
export async function ContentPage({
  title,
  intro,
  updated,
  draftNotice,
  children,
}: {
  title: string;
  intro?: string;
  updated?: string;
  draftNotice?: boolean;
  children: React.ReactNode;
}) {
  const { m, locale } = await getMessages();
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
      {updated && <p className="mt-3 text-sm text-muted-foreground">Last updated: {updated}</p>}
      {intro && <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{intro}</p>}
      {locale !== "en" && (
        <p className="mt-6 flex gap-2 rounded-xl border border-border bg-navy-50 p-4 text-sm text-navy-900">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {m.common.englishOnlyNotice}
        </p>
      )}
      {draftNotice && (
        <p className="mt-6 rounded-xl border border-warning/30 bg-warning-bg p-4 text-sm text-warning">
          This document is a working draft prepared for the SettleMate MVP. It will be reviewed by a qualified legal professional before public launch.
        </p>
      )}
      <div lang="en" className="prose-sm mt-10 space-y-6 text-[15px] leading-relaxed text-navy-900 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_p]:text-muted-foreground [&_li]:text-muted-foreground [&_ul]:space-y-2 [&_a]:font-medium [&_a]:text-navy-700 [&_a]:underline">
        {children}
      </div>
    </div>
  );
}
