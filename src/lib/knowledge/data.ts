import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Locale } from "@/lib/i18n/config";

/**
 * Published knowledge articles. RLS only exposes status = 'published' rows and
 * sources with verification_status = 'verified', so nothing unreviewed or
 * unverified can reach a visitor, whatever this code asks for.
 */
export type ArticleSummary = { slug: string; locale: string; title: string; summary: string | null; last_reviewed_at: string | null };

export async function listPublishedArticles(category: string, locale: Locale): Promise<ArticleSummary[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("knowledge_articles")
    .select("slug, locale, title, summary, last_reviewed_at")
    .eq("status", "published")
    .eq("category", category)
    .in("locale", locale === "en" ? ["en"] : [locale, "en"])
    .order("title", { ascending: true });
  if (error) {
    console.error("[knowledge] list failed", error.code);
    return [];
  }
  // One entry per slug, preferring the visitor's language over the English original.
  const bySlug = new Map<string, ArticleSummary>();
  for (const a of data ?? []) {
    const existing = bySlug.get(a.slug);
    if (!existing || a.locale === locale) bySlug.set(a.slug, a);
  }
  return [...bySlug.values()];
}

export async function getPublishedArticle(slug: string, locale: Locale) {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("knowledge_articles")
    .select("id, slug, locale, category, title, summary, body, last_reviewed_at, published_at")
    .eq("status", "published")
    .eq("slug", slug)
    .in("locale", locale === "en" ? ["en"] : [locale, "en"]);
  const article = data?.find((a) => a.locale === locale) ?? data?.find((a) => a.locale === "en");
  if (!article) return null;

  const { data: links } = await supabase.from("knowledge_article_sources").select("source_id").eq("article_id", article.id);
  const ids = (links ?? []).map((l) => l.source_id);
  const { data: sources } = ids.length
    ? await supabase.from("knowledge_sources").select("id, name, url, publisher, last_checked_at").in("id", ids).eq("verification_status", "verified")
    : { data: [] };
  return { ...article, sources: sources ?? [] };
}
