import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { getMessages } from "@/lib/i18n/server";
import { format } from "@/lib/i18n/config";
import { isAiConfigured } from "@/lib/ai/config";
import { listConversations, usage } from "@/lib/ai/data";
import { getGuide } from "@/content/guides";
import { AssistantShell, NotConfigured } from "@/components/assistant/assistant-shell";
import { Chat } from "@/components/assistant/chat";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.assistant.title };
}

export default async function AssistantPage({ searchParams }: PageProps<"/assistant">) {
  const sp = await searchParams;
  const [user, { m }] = await Promise.all([requireUser("/assistant"), getMessages()]);
  const configured = isAiConfigured();
  const [conversations, u] = await Promise.all([listConversations(user.id), configured ? usage(user.id) : null]);
  const guide = typeof sp.guide === "string" ? getGuide(sp.guide) : undefined;
  const initialInput = guide ? format(m.assistant.explainGuide, { title: guide.title }) : "";

  return (
    <AssistantShell m={m} conversations={conversations}>
      {configured && u ? <Chat key="new" conversationId={null} initialMessages={[]} limit={u.limit} remaining={u.remaining} initialInput={initialInput} /> : <NotConfigured m={m} />}
    </AssistantShell>
  );
}
