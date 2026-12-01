import Link from "next/link";
import { Bookmark, Clock } from "lucide-react";
import type { Guide } from "@/content/guides";
import type { Messages } from "@/lib/i18n/messages";
import { format } from "@/lib/i18n/config";
import { Badge } from "@/components/ui/badge";

export function GuideCard({ guide, m, saved }: { guide: Guide; m: Messages; saved?: boolean }) {
  const t = m.guides;
  return (
    <Link
      href={`/guides/${guide.slug}`}
      lang="en"
      className="flex h-full flex-col rounded-2xl border border-border bg-white p-5 shadow-soft transition-colors hover:border-navy-300"
      data-testid="guide-card"
    >
      <div className="flex items-center justify-between gap-2">
        <Badge>{t.categories[guide.category]}</Badge>
        {saved && <Bookmark className="size-4 fill-brand-green text-brand-green" aria-label={t.unsave} />}
      </div>
      <p className="mt-3 font-semibold text-navy-900">{guide.title}</p>
      <p className="mt-1.5 text-sm text-muted-foreground">{guide.summary}</p>
      <p className="mt-auto flex items-center gap-1.5 pt-4 text-xs text-muted-foreground">
        <Clock className="size-3.5" aria-hidden /> {format(t.readTime, { n: guide.readMinutes })}
      </p>
    </Link>
  );
}
