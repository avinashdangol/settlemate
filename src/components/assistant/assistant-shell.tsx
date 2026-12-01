import Link from "next/link";
import { BookOpen, MessageSquare, Plus, Sparkles } from "lucide-react";
import type { Messages } from "@/lib/i18n/messages";
import type { ConversationSummary } from "@/lib/ai/data";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Page frame for the assistant: conversation list beside the chat (stacked on mobile). */
export function AssistantShell({
  m,
  conversations,
  activeId,
  children,
  actions,
}: {
  m: Messages;
  conversations: ConversationSummary[];
  activeId?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const t = m.assistant;
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col lg:order-2">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
              <Sparkles className="size-6 text-brand-green" aria-hidden /> {t.title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{t.subtitle}</p>
          </div>
          {actions}
        </div>
        {children}
        <p className="mt-4 text-xs text-muted-foreground">{t.disclaimer}</p>
      </div>

      <aside className="lg:order-1 lg:w-64 lg:shrink-0" aria-labelledby="conversations-title">
        <div className="rounded-2xl border border-border bg-white p-4 lg:sticky lg:top-24">
          <Button asChild variant="outline" size="sm" className="w-full">
            <Link href="/assistant" data-testid="chat-new">
              <Plus /> {t.newChat}
            </Link>
          </Button>
          <h2 id="conversations-title" className="mt-4 mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {t.history}
          </h2>
          {conversations.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.historyEmpty}</p>
          ) : (
            <ul className="-mx-1 max-h-72 space-y-0.5 overflow-y-auto lg:max-h-[60vh]" data-testid="conversation-list">
              {conversations.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/assistant/${c.id}`}
                    aria-current={c.id === activeId ? "page" : undefined}
                    className={cn(
                      "flex items-start gap-2 rounded-lg px-2 py-2 text-sm text-navy-800 hover:bg-secondary",
                      c.id === activeId && "bg-navy-50 font-medium text-navy-900",
                    )}
                  >
                    <MessageSquare className="mt-0.5 size-4 shrink-0 text-navy-500" aria-hidden />
                    <span className="line-clamp-2 break-words">{c.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/guides" className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-sm text-navy-700 hover:underline">
            <BookOpen className="size-4" aria-hidden /> {m.guides.title}
          </Link>
        </div>
      </aside>
    </div>
  );
}

export function NotConfigured({ m }: { m: Messages }) {
  const t = m.assistant.notConfigured;
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-white px-6 py-12 text-center" data-testid="assistant-not-configured">
      <span className="grid size-12 place-items-center rounded-2xl bg-navy-50 text-navy-700">
        <Sparkles className="size-6" aria-hidden />
      </span>
      <p className="mt-4 font-semibold text-navy-900">{t.title}</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{t.body}</p>
      <Button asChild className="mt-5">
        <Link href="/guides">
          <BookOpen /> {t.cta}
        </Link>
      </Button>
    </div>
  );
}
