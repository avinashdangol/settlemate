"use server";

import { revalidatePath } from "next/cache";
import { getGuide } from "@/content/guides";
import { writeContext } from "@/lib/immigration/guard";

/** Save or unsave a guide for the signed-in user. Only known guide slugs are accepted. */
export async function setGuideSavedAction(slug: string, save: boolean): Promise<void> {
  if (!getGuide(slug)) return;
  const { user, supabase, allowed } = await writeContext();
  if (!allowed) return;
  const { error } = save
    ? await supabase.from("saved_guides").upsert({ user_id: user.id, guide_slug: slug }, { onConflict: "user_id,guide_slug", ignoreDuplicates: true })
    : await supabase.from("saved_guides").delete().eq("user_id", user.id).eq("guide_slug", slug);
  if (error) console.error("[guides] save failed", error.code);
  revalidatePath(`/guides/${slug}`);
  revalidatePath("/guides");
  revalidatePath("/dashboard");
}
