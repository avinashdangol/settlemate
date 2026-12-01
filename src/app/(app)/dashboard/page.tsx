import type { Metadata } from "next";
import { getGuide } from "@/content/guides";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  FileText,
  FolderLock,
  ListChecks,
  Megaphone,
  Settings,
  Sparkles,
  UserRound,
} from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { format, localeMeta } from "@/lib/i18n/config";
import { getDashboardData } from "@/lib/dashboard/data";
import { profileCompletion } from "@/lib/validation/profile";
import { isReady } from "@/config/app-nav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashCard, CardLink, ProgressBar } from "@/components/app/dash-card";
import type { ImmigrationStatus } from "@/config/options";
import { caseLabel, stageLabel } from "@/components/immigration/labels";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.app.dashboard };
}

export default async function DashboardPage() {
  const [user, { m, locale }] = await Promise.all([requireUser("/dashboard"), getMessages()]);
  const data = await getDashboardData(user.id, locale);
  const d = m.dashboard;
  const c = d.cards;

  // New users go through onboarding first (they can skip it, which also marks it complete).
  if (data.profile && !data.profile.onboarding_completed_at) redirect("/onboarding");

  const completion = data.profile ? profileCompletion(data.profile) : 0;
  const name = data.profile?.full_name?.split(" ")[0];
  const dateFmt = new Intl.DateTimeFormat(localeMeta[locale].htmlLang, { dateStyle: "medium" });
  const status = data.profile?.immigration_status as ImmigrationStatus | null | undefined;

  const quickActions = [
    { href: "/immigration/tracker", label: c.immigration.cta, icon: FileText },
    { href: "/assistant", label: c.assistant.cta, icon: Sparkles },
    { href: "/documents", label: c.documents.cta, icon: FolderLock },
    { href: "/reminders", label: c.deadlines.cta, icon: CalendarClock },
    { href: "/my-plan", label: c.checklist.cta, icon: ListChecks },
    { href: "/profile", label: m.app.profile, icon: UserRound },
    { href: "/settings", label: m.app.settings, icon: Settings },
  ].filter((a) => isReady(a.href));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl" data-testid="dashboard-welcome">
            {name ? format(d.welcome, { name }) : d.welcomeNoName}
          </h1>
          <p className="mt-1.5 text-muted-foreground">{d.subtitle}</p>
        </div>
        {data.profile?.is_demo && <Badge variant="warning">{m.app.demoAccount}</Badge>}
      </div>

      {completion < 100 && (
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-border bg-white p-5 shadow-soft sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="font-semibold text-navy-900">{d.completeProfile}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{format(d.profileCompletion, { percent: completion })}</p>
            <ProgressBar value={completion} className="mt-3 max-w-md" label={format(d.profileCompletion, { percent: completion })} />
          </div>
          <Button asChild variant="outline">
            <Link href="/profile">
              {d.completeProfile} <ArrowRight />
            </Link>
          </Button>
        </div>
      )}

      {data.announcements.length > 0 && (
        <section aria-label={d.announcements} className="mt-6 space-y-3">
          {data.announcements.map((a) => (
            <div key={a.id} className={`flex gap-3 rounded-2xl border p-4 ${a.severity === "important" ? "border-warning/30 bg-warning-bg" : "border-navy-100 bg-white"}`}>
              <Megaphone className="mt-0.5 size-5 shrink-0 text-navy-700" aria-hidden />
              <div>
                <p className="font-semibold text-navy-900">{a.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{a.body}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      {quickActions.length > 0 && (
        <section aria-labelledby="qa-title" className="mt-8">
          <h2 id="qa-title" className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {d.quickActions}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {quickActions.map((a) => (
              <Button key={a.href} asChild variant="outline" size="sm" className="bg-white">
                <Link href={a.href}>
                  <a.icon /> {a.label}
                </Link>
              </Button>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <DashCard title={c.immigration.title} icon={<FileText className="size-5" />} testId="card-immigration" featured>
          {data.activeCase ? (
            <dl className="space-y-2 text-sm">
              <p className="font-semibold break-words text-navy-900">{caseLabel(m, data.activeCase)}</p>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{c.immigration.stage}</dt>
                <dd className="text-right font-medium text-navy-900" data-testid="case-stage">{stageLabel(m, data.activeCase.current_stage)}</dd>
              </div>
              {data.activeCase.next_follow_up_on && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{c.immigration.followUp}</dt>
                  <dd className="font-medium text-navy-900">{dateFmt.format(new Date(`${data.activeCase.next_follow_up_on}T00:00:00Z`))}</dd>
                </div>
              )}
            </dl>
          ) : (
            <div className="space-y-2 text-sm">
              {status && (
                <p>
                  <span className="text-muted-foreground">{c.immigration.status}: </span>
                  <span className="font-medium text-navy-900">{m.fields.immigrationStatus[status]}</span>
                </p>
              )}
              <p className="text-muted-foreground">{c.immigration.empty}</p>
            </div>
          )}
          <CardLink href="/immigration/tracker" label={data.activeCase ? c.immigration.open : c.immigration.cta} fallback={d.comingSoonModule} />
        </DashCard>

        <DashCard title={c.assistant.title} icon={<Sparkles className="size-5" />} testId="card-assistant">
          <p className="text-sm text-muted-foreground">{c.assistant.description}</p>
          {data.conversations.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{c.assistant.recent}</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {data.conversations.map((cv) => (
                  <li key={cv.id} className="truncate">
                    <Link href={`/assistant/${cv.id}`} className="text-navy-700 hover:underline">{cv.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <CardLink href="/assistant" label={c.assistant.cta} fallback={d.comingSoonModule} />
        </DashCard>

        <DashCard title={c.checklist.title} icon={<ListChecks className="size-5" />} testId="card-checklist">
          {data.checklist.total > 0 ? (
            <>
              <p className="text-sm text-muted-foreground">{format(c.checklist.progress, { done: data.checklist.done, total: data.checklist.total })}</p>
              <ProgressBar value={Math.round((data.checklist.done / data.checklist.total) * 100)} className="mt-3" label={c.checklist.title} />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{c.checklist.empty}</p>
          )}
          <CardLink href="/my-plan" label={c.checklist.cta} fallback={d.comingSoonModule} />
        </DashCard>

        <DashCard title={c.documents.title} icon={<FolderLock className="size-5" />} testId="card-documents">
          <p className="text-sm text-muted-foreground">
            {data.documentCount > 0 ? format(c.documents.count, { count: data.documentCount }) : c.documents.empty}
          </p>
          <CardLink href="/documents" label={c.documents.cta} fallback={d.comingSoonModule} />
        </DashCard>

        <DashCard title={c.deadlines.title} icon={<CalendarClock className="size-5" />} testId="card-deadlines">
          {data.reminders.length > 0 ? (
            <ul className="space-y-2.5 text-sm">
              {data.reminders.map((r) => {
                const overdue = r.overdue;
                return (
                  <li key={r.id} className="flex items-center justify-between gap-3">
                    <span className="truncate text-navy-900">{r.title}</span>
                    <span className={overdue ? "shrink-0 font-medium text-destructive" : "shrink-0 text-muted-foreground"}>
                      {overdue ? c.deadlines.overdue : dateFmt.format(new Date(r.due_at))}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{c.deadlines.empty}</p>
          )}
          <CardLink href="/reminders" label={c.deadlines.cta} fallback={d.comingSoonModule} />
        </DashCard>

        <DashCard title={c.guides.title} icon={<BookOpen className="size-5" />} testId="card-guides">
          <p className="text-sm text-muted-foreground">{c.guides.description}</p>
          {data.savedGuides.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{c.guides.saved}</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {data.savedGuides.map((g) => (
                  <li key={g.guide_slug}>
                    {isReady("/guides") ? (
                      <Link href={`/guides/${g.guide_slug}`} className="text-navy-700 hover:underline">{getGuide(g.guide_slug)?.title ?? g.guide_slug.replace(/-/g, " ")}</Link>
                    ) : (
                      <span className="text-navy-900">{getGuide(g.guide_slug)?.title ?? g.guide_slug.replace(/-/g, " ")}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <CardLink href="/guides" label={c.guides.cta} fallback={d.comingSoonModule} />
        </DashCard>
      </div>
    </div>
  );
}
