import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getLocale } from "@/lib/i18n/server";
import { aiModel, assistantMode } from "@/lib/ai/config";
import { answerFromGuides } from "@/lib/ai/guide-search";
import { dailyLimit, searchArticles, usedToday } from "@/lib/ai/data";
import { buildRequestContext, buildStablePrompt, titleFromMessage } from "@/lib/ai/prompt";
import { extractCitations } from "@/lib/ai/citations";
import { containsPeselLikeNumber } from "@/lib/ai/sensitive";
import { HISTORY_MESSAGES, MAX_MESSAGE_CHARS, PER_MINUTE } from "@/lib/ai/limits";

/**
 * POST /api/assistant: ask a question and stream the answer as newline-delimited JSON.
 *   {"type":"start","conversationId":"…"}
 *   {"type":"delta","text":"…"}            (many)
 *   {"type":"done","messageId":"…","sources":[…],"remaining":7}
 *   {"type":"error","code":"…"}
 * Nothing is stored unless the answer completes, so a failed request doesn't use up the daily allowance.
 */
export const maxDuration = 60;

const bodySchema = z.object({
  conversationId: z.uuid().optional(),
  message: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
});

const json = (body: unknown, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Answers are kept short for chat (well under ai_messages.content's 20 000 character limit).
const MAX_TOKENS = 4000;

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) return json({ error: "not_configured" }, 503);

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return json({ error: "unauthorized" }, 401);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const { message } = parsed.data;
  if (containsPeselLikeNumber(message)) return json({ error: "sensitive" }, 422);

  if (!(await checkRateLimit(`ai:${user.id}`, PER_MINUTE, 60))) return json({ error: "rate_limited" }, 429);
  const [limit, used] = await Promise.all([dailyLimit(supabase, user.id), usedToday(supabase, user.id)]);
  if (used >= limit) return json({ error: "daily_limit", limit }, 429);

  // Existing conversation: load recent history (RLS + explicit owner check).
  let conversationId = parsed.data.conversationId ?? null;
  let history: Anthropic.MessageParam[] = [];
  if (conversationId) {
    const { data: conv } = await supabase.from("ai_conversations").select("id").eq("id", conversationId).eq("user_id", user.id).maybeSingle();
    if (!conv) return json({ error: "not_found" }, 404);
    const { data: rows } = await supabase
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(HISTORY_MESSAGES);
    history = (rows ?? []).reverse().map((r) => ({ role: r.role === "assistant" ? "assistant" : "user", content: r.content }));
    while (history.length && history[0]!.role !== "user") history.shift();
  }

  const locale = await getLocale();
  const articles = await searchArticles(supabase, message, locale);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // If the person leaves the page mid-answer, keep going and still store the exchange.
      let open = true;
      const send = (event: Record<string, unknown>) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          open = false;
        }
      };
      // Store the exchange only once the answer is complete.
      const store = async (answer: string, meta: { model: string | null; input_tokens: number | null; output_tokens: number | null }) => {
        if (!conversationId) {
          const { data: created, error } = await supabase
            .from("ai_conversations")
            .insert({ user_id: user.id, title: titleFromMessage(message), language: locale })
            .select("id")
            .single();
          if (error || !created) throw new Error(`conversation insert failed: ${error?.code}`);
          conversationId = created.id;
        }
        const sources = extractCitations(answer);
        const { error: userErr } = await supabase.from("ai_messages").insert({ conversation_id: conversationId, user_id: user.id, role: "user", content: message });
        if (userErr) throw new Error(`message insert failed: ${userErr.code}`);
        const { data: saved, error: aiErr } = await supabase
          .from("ai_messages")
          .insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: answer.slice(0, 20000), sources, ...meta })
          .select("id")
          .single();
        if (aiErr || !saved) throw new Error(`message insert failed: ${aiErr?.code}`);
        // Bump updated_at so the conversation moves to the top of the list.
        await supabase.from("ai_conversations").update({ language: locale }).eq("id", conversationId);
        send({ type: "done", conversationId, messageId: saved.id, sources, remaining: Math.max(0, limit - used - 1) });
      };

      // Free mode: answer from the guides, word for word. No AI provider involved.
      const answerWithGuides = async () => {
        const answer = answerFromGuides(message);
        send({ type: "start", conversationId });
        send({ type: "delta", text: answer });
        await store(answer, { model: "guides", input_tokens: null, output_tokens: null });
      };

      let started = false;
      try {
        if (assistantMode() === "guides") {
          await answerWithGuides();
          return;
        }
        const reply = anthropic().beta.messages.stream({
          model: aiModel(),
          max_tokens: MAX_TOKENS,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "low" },
          system: [
            { type: "text", text: buildStablePrompt(), cache_control: { type: "ephemeral" } },
            { type: "text", text: buildRequestContext(locale, articles) },
          ],
          messages: [...history, { role: "user", content: message }],
        });

        reply.on("text", (text) => {
          if (!started) {
            started = true;
            send({ type: "start", conversationId });
          }
          send({ type: "delta", text });
        });

        const final = await reply.finalMessage();
        if (final.stop_reason === "refusal") {
          send({ type: "error", code: "refused" });
          return;
        }
        let answer = final.content
          .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
          .map((b) => b.text)
          .join("")
          .trim();
        if (!answer) {
          send({ type: "error", code: "empty" });
          return;
        }
        if (final.stop_reason === "max_tokens") answer += "\n\n…";
        await store(answer, { model: final.model, input_tokens: final.usage.input_tokens, output_tokens: final.usage.output_tokens });
      } catch (e) {
        if (e instanceof Anthropic.APIError && !started) {
          // The AI provider is unavailable (no credit, bad key, overloaded): answer from the guides instead.
          console.error("[assistant] provider error, answering from guides", e.status);
          try {
            await answerWithGuides();
          } catch (inner) {
            console.error("[assistant] failed", inner instanceof Error ? inner.message : inner);
            send({ type: "error", code: "generic" });
          }
        } else if (e instanceof Anthropic.RateLimitError) {
          console.error("[assistant] provider rate limited");
          send({ type: "error", code: "busy" });
        } else if (e instanceof Anthropic.APIError) {
          console.error("[assistant] provider error", e.status);
          send({ type: "error", code: "generic" });
        } else {
          console.error("[assistant] failed", e instanceof Error ? e.message : e);
          send({ type: "error", code: "generic" });
        }
      } finally {
        if (open) controller.close();
      }
    },
    cancel() {
      // The browser went away; the answer is still stored when it completes.
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
