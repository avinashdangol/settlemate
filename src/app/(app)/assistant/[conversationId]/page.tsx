import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { getConversation, listConversations, usage } from "@/lib/ai/data";
import { deleteConversationAction } from "@/lib/ai/actions";
import { AssistantShell } from "@/components/assistant/assistant-shell";
import { Chat } from "@/components/assistant/chat";
import { ConfirmAction } from "@/components/immigration/confirm-action";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.assistant.title };
}

export default async function ConversationPage({ params }: PageProps<"/assistant/[conversationId]">) {
  const { conversationId } = await params;
  const [user, { m }] = await Promise.all([requireUser(`/assistant/${conversationId}`), getMessages()]);
  if (!z.uuid().safeParse(conversationId).success) notFound();
  const [conversation, conversations, u] = await Promise.all([getConversation(user.id, conversationId), listConversations(user.id), usage(user.id)]);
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
      <Chat key={conversation.id} conversationId={conversation.id} initialMessages={conversation.messages} limit={u.limit} remaining={u.remaining} />
    </AssistantShell>
  );
}
