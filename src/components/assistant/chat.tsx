"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUp, BookOpen, Loader2, ShieldAlert, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { format } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { MAX_MESSAGE_CHARS } from "@/lib/ai/limits";
import { containsPeselLikeNumber } from "@/lib/ai/sensitive";
import type { StoredSource } from "@/lib/ai/citations";
import { RichText } from "./rich-text";

export type ChatMessageView = { id: string; role: "user" | "assistant"; content: string; sources: StoredSource[] };

type ErrorCode = keyof ReturnType<typeof useI18n>["m"]["assistant"]["errors"];
type StreamEvent =
  | { type: "start"; conversationId: string | null }
  | { type: "delta"; text: string }
  | { type: "done"; conversationId: string; messageId: string; sources: StoredSource[]; remaining: number }
  | { type: "error"; code: string };

export function Chat({
  conversationId: initialConversationId,
  initialMessages,
  limit,
  remaining: initialRemaining,
  initialInput = "",
}: {
  conversationId: string | null;
  initialMessages: ChatMessageView[];
  limit: number;
  remaining: number;
  initialInput?: string;
}) {
  const { m } = useI18n();
  const t = m.assistant;
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState(initialInput);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [remaining, setRemaining] = useState(initialRemaining);
  const conversationId = useRef(initialConversationId);
  const endRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const errorText = (code: string) => t.errors[(code in t.errors ? code : "generic") as ErrorCode];

  async function ask(question: string) {
    const text = question.trim();
    if (!text || pending) return;
    if (text.length > MAX_MESSAGE_CHARS) return setError("invalid");
    if (containsPeselLikeNumber(text)) return setError("sensitive");
    if (remaining <= 0) return setError("daily_limit");

    setError(null);
    setPending(true);
    setInput("");
    const userMsg: ChatMessageView = { id: `local-user-${++seq.current}`, role: "user", content: text, sources: [] };
    const draftId = `local-ai-${seq.current}`;
    setMessages((ms) => [...ms, userMsg, { id: draftId, role: "assistant", content: "", sources: [] }]);

    const fail = (code: string) => {
      setMessages((ms) => ms.filter((msg) => msg.id !== userMsg.id && msg.id !== draftId));
      setInput(text);
      setError((code in t.errors ? code : "generic") as ErrorCode);
    };

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: conversationId.current ?? undefined, message: text }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        if (body.error === "daily_limit") setRemaining(0);
        return fail(body.error ?? "generic");
      }

      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let finished = false;
      while (!finished) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as StreamEvent;
          if (event.type === "delta") {
            setMessages((ms) => ms.map((msg) => (msg.id === draftId ? { ...msg, content: msg.content + event.text } : msg)));
          } else if (event.type === "done") {
            finished = true;
            setRemaining(event.remaining);
            setMessages((ms) => ms.map((msg) => (msg.id === draftId ? { ...msg, id: event.messageId, sources: event.sources } : msg)));
            if (!conversationId.current) {
              conversationId.current = event.conversationId;
              window.history.replaceState(null, "", `/assistant/${event.conversationId}`);
            }
            router.refresh();
          } else if (event.type === "error") {
            finished = true;
            fail(event.code);
          }
        }
      }
      if (!finished) fail("network");
    } catch {
      fail("network");
    } finally {
      setPending(false);
      inputRef.current?.focus();
    }
  }

  const empty = messages.length === 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 pb-4" aria-live="polite" aria-busy={pending} data-testid="chat-messages">
        {empty && (
          <div className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <p className="flex items-center gap-2 text-lg font-semibold text-navy-900">
              <Sparkles className="size-5 text-brand-green" aria-hidden /> {t.emptyTitle}
            </p>
            <p className="mt-4 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t.suggestionsTitle}</p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {t.suggestions.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => ask(s)}
                    disabled={pending || remaining <= 0}
                    className="h-full w-full rounded-xl border border-border px-3.5 py-2.5 text-left text-sm text-navy-800 transition-colors hover:border-navy-300 hover:bg-navy-50 disabled:opacity-60"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {messages.map((msg) =>
          msg.role === "user" ? (
            <div key={msg.id} className="flex justify-end" data-testid="chat-user-message">
              <p className="max-w-[85%] rounded-2xl rounded-br-md bg-navy-900 px-4 py-2.5 text-[15px] break-words whitespace-pre-line text-white">
                <span className="sr-only">{t.you}: </span>
                {msg.content}
              </p>
            </div>
          ) : (
            <div key={msg.id} className="flex gap-3" data-testid="chat-assistant-message">
              <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-accent text-brand-green" aria-hidden>
                <Sparkles className="size-4" />
              </span>
              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md border border-border bg-white px-4 py-3 shadow-soft">
                <p className="sr-only">{t.ai}:</p>
                {msg.content ? (
                  <RichText text={msg.content} />
                ) : (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" aria-hidden /> {t.sending}
                  </p>
                )}
                {msg.sources.length > 0 && (
                  <div className="mt-3 border-t border-border pt-3">
                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t.sources}</p>
                    <ul className="mt-1.5 flex flex-wrap gap-2">
                      {msg.sources.map((s) => (
                        <li key={s.slug}>
                          <Link href={s.url} className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-navy-800 hover:border-navy-300" data-testid="chat-source">
                            <BookOpen className="size-3.5" aria-hidden /> {s.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      <div className="sticky bottom-0 -mx-4 border-t border-border bg-background/95 px-4 pt-3 pb-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:bg-white sm:p-3">
        {error && (
          <p className="mb-2 flex gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert" data-testid="chat-error">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {errorText(error)}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(input);
          }}
          className="flex items-end gap-2"
        >
          <label htmlFor="chat-input" className="sr-only">
            {t.inputLabel}
          </label>
          <textarea
            ref={inputRef}
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void ask(input);
              }
            }}
            rows={2}
            maxLength={MAX_MESSAGE_CHARS}
            placeholder={t.placeholder}
            disabled={remaining <= 0}
            className="max-h-48 min-h-12 flex-1 resize-y rounded-xl border border-input bg-white px-3.5 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            data-testid="chat-input"
          />
          <button
            type="submit"
            disabled={pending || !input.trim() || remaining <= 0}
            className="grid size-11 shrink-0 place-items-center rounded-xl bg-navy-900 text-white transition-colors hover:bg-navy-800 disabled:opacity-50"
            aria-label={pending ? t.sending : t.send}
            data-testid="chat-send"
          >
            {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ArrowUp className="size-5" aria-hidden />}
          </button>
        </form>
        <div className="mt-2 flex flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>{t.privacyNote}</p>
          <p className={cn("shrink-0 sm:ml-4", remaining <= 0 && "font-medium text-destructive")} data-testid="chat-remaining">
            {remaining <= 0 ? format(t.limitReached, { limit }) : format(t.remaining, { n: remaining, limit })}
          </p>
        </div>
      </div>
    </div>
  );
}
