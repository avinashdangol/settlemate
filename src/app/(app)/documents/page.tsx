import type { Metadata } from "next";
import Link from "next/link";
import { FolderLock, Lock } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { localeMeta } from "@/lib/i18n/config";
import { caseOptions, listDocuments } from "@/lib/immigration/data";
import { DOCUMENT_CATEGORIES, type DocumentCategory } from "@/config/immigration";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
import { DocumentUploadForm } from "@/components/immigration/document-forms";
import { DocumentList } from "@/components/immigration/document-list";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.documents.title };
}

export default async function DocumentsPage({ searchParams }: PageProps<"/documents">) {
  const [user, { m, locale }] = await Promise.all([requireUser("/documents"), getMessages()]);
  const sp = await searchParams;
  const raw = typeof sp.category === "string" ? sp.category : undefined;
  const category = raw && (DOCUMENT_CATEGORIES as readonly string[]).includes(raw) ? (raw as DocumentCategory) : undefined;
  const [documents, options] = await Promise.all([listDocuments(user.id, { category }), caseOptions(user.id)]);
  const t = m.documents;

  const chip = (href: string, label: string, active: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-sm whitespace-nowrap transition-colors",
        active ? "border-navy-800 bg-navy-800 text-white" : "border-border bg-white text-navy-800 hover:border-navy-300",
      )}
    >
      {label}
    </Link>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <p className="mb-6 flex items-start gap-2 rounded-lg border border-navy-100 bg-white px-3 py-2.5 text-sm text-navy-800">
        <Lock className="mt-0.5 size-4 shrink-0 text-navy-600" aria-hidden />
        {t.privacy}
      </p>

      <section className="mb-8 rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6" aria-labelledby="upload-title">
        <h2 id="upload-title" className="mb-4 text-base font-semibold">
          {t.upload}
        </h2>
        <DocumentUploadForm cases={options} />
      </section>

      <nav aria-label={t.filter} className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {chip("/documents", t.all, !category)}
        {DOCUMENT_CATEGORIES.map((c) => chip(`/documents?category=${c}`, t.categories[c], category === c))}
      </nav>

      {documents.length === 0 ? (
        <EmptyState icon={<FolderLock className="size-6" />} title={t.empty} description={t.emptyBody} />
      ) : (
        <DocumentList documents={documents} m={m} lang={localeMeta[locale].htmlLang} />
      )}
    </div>
  );
}
