import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { DOCUMENTS_BUCKET, SIGNED_URL_SECONDS } from "@/lib/documents/constants";

/**
 * Opens a private document. The metadata lookup runs as the signed-in user, so RLS
 * guarantees they own it; then we hand out a signed URL valid for one minute.
 * Nothing is cached and the URL is never stored.
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/documents/[id]/open">) {
  const { id } = await ctx.params;
  const noStore = { "Cache-Control": "no-store" };
  if (!z.uuid().safeParse(id).success) return new NextResponse("Not found", { status: 404, headers: noStore });

  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401, headers: noStore });
  if (!(await checkRateLimit(`doc-open:${user.id}`, 60, 60))) {
    return new NextResponse("Too many requests", { status: 429, headers: noStore });
  }

  const supabase = await createSupabaseServerClient();
  const { data: doc } = await supabase.from("user_documents").select("storage_path").eq("id", id).maybeSingle();
  if (!doc) return new NextResponse("Not found", { status: 404, headers: noStore });

  const { data, error } = await supabase.storage.from(DOCUMENTS_BUCKET).createSignedUrl(doc.storage_path, SIGNED_URL_SECONDS);
  if (error || !data?.signedUrl) {
    console.error("[documents] signed url failed", error?.message);
    return new NextResponse("Unavailable", { status: 503, headers: noStore });
  }
  return NextResponse.redirect(data.signedUrl, { status: 303, headers: noStore });
}
