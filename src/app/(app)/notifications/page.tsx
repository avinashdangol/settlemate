import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { localeMeta } from "@/lib/i18n/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/app/page-header";
import { SubmitButton } from "@/components/auth/submit-button";
import { EmptyState } from "@/components/app/empty-state";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/lib/notifications/actions";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.notificationsPage.title };
}

export default async function NotificationsPage() {
  const [user, { m, locale }] = await Promise.all([requireUser("/notifications"), getMessages()]);
  const n = m.notificationsPage;
  const supabase = await createSupabaseServerClient();
  const { data: items } = await supabase
    .from("notifications")
    .select("id, title, body, link, read_at, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const hasUnread = items?.some((i) => !i.read_at);
  const fmt = new Intl.DateTimeFormat(localeMeta[locale].htmlLang, { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title={n.title}
        subtitle={n.subtitle}
        actions={
          hasUnread ? (
            <form action={markAllNotificationsReadAction}>
              <SubmitButton variant="outline" size="sm">
                <CheckCheck /> {n.markAllRead}
              </SubmitButton>
            </form>
          ) : null
        }
      />
      {!items?.length ? (
        <EmptyState icon={<Bell className="size-6" />} title={n.empty} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          {items.map((i) => (
            <li key={i.id} className={cn("flex gap-4 p-5", !i.read_at && "bg-navy-50/60")}>
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", i.read_at ? "bg-transparent" : "bg-brand-green")} aria-label={i.read_at ? undefined : n.unread} />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-navy-900">{i.link ? <Link href={i.link} className="hover:underline">{i.title}</Link> : i.title}</p>
                {i.body && <p className="mt-1 text-sm text-muted-foreground">{i.body}</p>}
                <p className="mt-2 text-xs text-muted-foreground">{fmt.format(new Date(i.created_at))}</p>
              </div>
              {!i.read_at && (
                <form action={markNotificationReadAction}>
                  <input type="hidden" name="id" value={i.id} />
                  <SubmitButton variant="ghost" size="sm">{n.markRead}</SubmitButton>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
