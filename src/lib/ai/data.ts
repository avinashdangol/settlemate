import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { todayInZone, zonedLocalToIso } from "@/lib/dates";
import type { Locale } from "@/lib/i18n/config";
import type { ArticleContext } from "./prompt";
import type { StoredSource } from "./citations";
import { DEFAULT_DAILY_MESSAGES } from "./limits";

type Client = SupabaseClient<Database>;

export type ConversationSummary = { id: string; title: string; updated_at: string };
export type ChatMessage = { id: string; role: "user" | "assistant"; content: string; sources: StoredSource[]; created_at: string };

export async function listConversations(userId: string): Promise<ConversationSummary[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("ai_conversations")
    .select("id, title, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(50);
  return data ?? [];
}

export async function getConversation(userId: string, id: string) {
  const supabase = await createSupabaseServerClient();
  const { data: conversation } = await supabase.from("ai_conversations").select("id, title, language, updated_at").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!conversation) return null;
  const { data: rows } = await supabase
    .from("ai_messages")
    .select("id, role, content, sources, created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true })
    .limit(500);
  const messages: ChatMessage[] = (rows ?? []).map((r) => ({
    id: r.id,
    role: r.role === "assistant" ? "assistant" : "user",
    content: r.content,
    sources: Array.isArray(r.sources) ? (r.sources as unknown as StoredSource[]) : [],
    created_at: r.created_at,
  }));
  return { ...conversation, messages };
}

/** Start of today in Warsaw, as an ISO instant. Daily limits reset at Polish midnight. */
export function startOfTodayIso(now = new Date()): string {
  return zonedLocalToIso(`${todayInZone(undefined, now)}T00:00`)!;
}

/** The user's daily question allowance, from their plan (free plan if none). */
export async function dailyLimit(supabase: Client, userId: string): Promise<number> {
  const { data: sub } = await supabase.from("user_subscriptions").select("plan_id").eq("user_id", userId).neq("status", "canceled").maybeSingle();
  const plan = sub
    ? await supabase.from("subscription_plans").select("limits").eq("id", sub.plan_id).maybeSingle()
    : await supabase.from("subscription_plans").select("limits").eq("code", "free").maybeSingle();
  const limits = plan.data?.limits as { ai_messages_per_day?: unknown } | null | undefined;
  const n = Number(limits?.ai_messages_per_day);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DAILY_MESSAGES;
}

/** Questions asked today (user messages stored since Warsaw midnight). */
export async function usedToday(supabase: Client, userId: string): Promise<number> {
  const { count } = await supabase
    .from("ai_messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("role", "user")
    .gte("created_at", startOfTodayIso());
  return count ?? 0;
}

export async function usage(userId: string) {
  const supabase = await createSupabaseServerClient();
  const [limit, used] = await Promise.all([dailyLimit(supabase, userId), usedToday(supabase, userId)]);
  return { limit, used, remaining: Math.max(0, limit - used) };
}

/**
 * Knowledge-base retrieval: published articles matching the question (full-text
 * search). RLS only exposes published rows. Returns nothing when there are none.
 */
export async function searchArticles(supabase: Client, query: string, locale: Locale): Promise<ArticleContext[]> {
  const terms = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 12);
  if (!terms.length) return [];
  const { data, error } = await supabase
    .from("knowledge_articles")
    .select("slug, category, title, body")
    .eq("status", "published")
    .in("locale", locale === "en" ? ["en"] : [locale, "en"])
    .textSearch("search_vector", terms.join(" | "), { config: "simple" })
    .limit(3);
  if (error) {
    console.error("[assistant] article search failed", error.code);
    return [];
  }
  return (data ?? []).map((a) => ({ title: a.title, body: a.body, url: a.category === "immigration" ? `/immigration/${a.slug}` : null }));
}
