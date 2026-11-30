import { ExternalLink, FileImage, FileText, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "./confirm-action";
import type { Messages } from "@/lib/i18n/messages";
import type { DocumentRow } from "@/lib/immigration/data";
import type { DocumentCategory } from "@/config/immigration";
import { format } from "@/lib/i18n/config";
import { formatBytes, formatters, todayInZone } from "@/lib/dates";
import { deleteDocumentAction } from "@/lib/documents/actions";

export function DocumentList({ documents, m, lang }: { documents: DocumentRow[]; m: Messages; lang: string }) {
  const t = m.documents;
  const f = formatters(lang);
  const today = todayInZone();
  return (
    <ul className="grid gap-3 md:grid-cols-2" data-testid="document-list">
      {documents.map((d) => {
        const Icon = d.mime_type === "application/pdf" ? FileText : FileImage;
        const expired = d.expires_on ? d.expires_on < today : false;
        return (
          <li key={d.id} data-testid="document" className="flex flex-col gap-3 rounded-xl border border-border bg-white p-4">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-100 text-navy-800">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium break-words text-navy-900">{d.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {f.instantDate.format(new Date(d.created_at))} · {formatBytes(d.size_bytes)}
                </p>
                {d.description && <p className="mt-1 text-sm text-navy-800">{d.description}</p>}
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge variant="outline">{t.categories[d.category as DocumentCategory] ?? d.category}</Badge>
                  {d.expires_on &&
                    (expired ? (
                      <Badge variant="destructive">{t.expired}</Badge>
                    ) : (
                      <Badge>{format(t.expires, { date: f.date.format(new Date(`${d.expires_on}T00:00:00Z`)) })}</Badge>
                    ))}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                {/* A route that checks ownership, then redirects to a one-minute signed URL. */}
                <a href={`/documents/${d.id}/open`} target="_blank" rel="noopener noreferrer" data-testid="document-open">
                  <ExternalLink /> {t.open}
                </a>
              </Button>
              <ConfirmAction action={deleteDocumentAction.bind(null, d.id)} label={t.delete} confirmText={t.deleteConfirm} icon={<Trash2 />} variant="ghost" testId="document-delete" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
