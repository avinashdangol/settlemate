"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeContext } from "@/lib/immigration/guard";

export async function deleteConversationAction(conversationId: string): Promise<void> {
  if (!z.uuid().safeParse(conversationId).success) return;
  const { user, supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { error } = await supabase.from("ai_conversations").delete().eq("id", conversationId).eq("user_id", user.id);
  if (error) console.error("[assistant] delete failed", error.code);
  revalidatePath("/assistant");
  revalidatePath("/dashboard");
  redirect("/assistant");
}
