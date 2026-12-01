import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { isAiConfigured } from "@/lib/ai/config";
import { getConversation, listConversations, usage } from "@/lib/ai/data";
import { deleteConversationAction } from "@/lib/ai/actions";
import { AssistantShell, NotConfigured } from "@/components/assistant/assistant-shell";
import { Chat } from "@/components/assistant/chat";
import { RichText } from "@/components/assistant/rich-text";
import { ConfirmAction } from "@/components/immigration/confirm-action";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.assistant.title };
}

export default async function ConversationPage({ params }: PageProps<"/assistant/[conversationId]">) {
  const { conversationId } = await params;
  const [user, { m }] = await Promise.all([requireUser(`/assistant/${conversationId}`), getMessages()]);
  if (!z.uuid().safeParse(conversationId).success) notFound();
  const configured = isAiConfigured();
  const [conversation, conversations, u] = await Promise.all([getConversation(user.id, conversationId), listConversations(user.id), configured ? usage(user.id) : null]);
  if (!conversation) notFound();
  const t = m.assistant;

  return (
    <AssistantShell
      m={m}
      conversations={conversations}
      activeId={conversation.id}
      actions={
        <div className="shrink-0">
          <ConfirmAction
            action={deleteConversationAction.bind(null, conversation.id)}
            label={t.delete}
            confirmText={t.deleteConfirm}
            confirmLabel={t.deleteConfirmButton}
            icon={<Trash2 />}
            variant="outline"
            testId="conversation-delete"
          />
        </div>
      }
    >
      {configured && u ? (
        <Chat key={conversation.id} conversationId={conversation.id} initialMessages={conversation.messages} limit={u.limit} remaining={u.remaining} />
      ) : (
        <div className="space-y-5">
          {conversation.messages.map((msg) => (
            <div key={msg.id} className={msg.role === "user" ? "rounded-2xl bg-navy-50 px-4 py-3" : "rounded-2xl border border-border bg-white px-4 py-3"}>
              {msg.role === "user" ? <p className="whitespace-pre-line">{msg.content}</p> : <RichText text={msg.content} />}
            </div>
          ))}
          <NotConfigured m={m} />
        </div>
      )}
    </AssistantShell>
  );
}
