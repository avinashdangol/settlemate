import { CalendarClock, Check, RotateCcw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ActionButton, ConfirmAction } from "./confirm-action";
import type { Messages } from "@/lib/i18n/messages";
import type { ReminderRow } from "@/lib/immigration/data";
import type { ReminderType } from "@/config/immigration";
import { format } from "@/lib/i18n/config";
import { deleteReminderAction, toggleReminderAction } from "@/lib/immigration/actions";
import { cn } from "@/lib/utils";
import { formatters } from "@/lib/dates";

export function ReminderList({ reminders, m, lang }: { reminders: ReminderRow[]; m: Messages; lang: string }) {
  const fmt = formatters(lang).dateTime;
  const t = m.reminders;
  return (
    <ul className="space-y-3" data-testid="reminder-list">
      {reminders.map((r) => {
        const done = Boolean(r.completed_at);
        return (
          <li
            key={r.id}
            data-testid="reminder"
            className={cn("flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center", r.overdue ? "border-destructive/40" : "border-border", done && "opacity-70")}
          >
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", r.overdue ? "bg-destructive/10 text-destructive" : "bg-navy-100 text-navy-800")}>
              <CalendarClock className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn("font-medium break-words text-navy-900", done && "line-through")}>{r.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {format(t.dueOn, { date: fmt.format(new Date(r.due_at)) })} · {format(t.notifyBefore, { days: r.notify_days_before })}
              </p>
              {r.notes && <p className="mt-1 text-sm whitespace-pre-line text-navy-800">{r.notes}</p>}
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge variant="outline">{t.types[r.type as ReminderType] ?? r.type}</Badge>
                {r.overdue && <Badge variant="destructive">{t.overdue}</Badge>}
                {done && <Badge variant="success">{t.done}</Badge>}
                {r.is_demo && <Badge variant="warning">{m.tracker.detail.demo}</Badge>}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <ActionButton action={toggleReminderAction.bind(null, r.id, !done)} size="sm" variant="outline" data-testid="reminder-toggle">
                {done ? <RotateCcw /> : <Check />}
                {done ? t.reopen : t.complete}
              </ActionButton>
              <ConfirmAction action={deleteReminderAction.bind(null, r.id)} label={t.delete} confirmText={t.deleteConfirm} icon={<Trash2 />} variant="ghost" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
