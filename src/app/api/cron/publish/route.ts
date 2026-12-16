import { env } from "@/env";
import { safeEqual } from "@/lib/crypto";
import { publishDuePosts } from "@/modules/publishing/publish-due";

/** Invoked by Vercel Cron (see vercel.json). */
export async function GET(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (!safeEqual(authorization, `Bearer ${env().CRON_SECRET}`)) {
    return new Response("Unauthorized", { status: 401 });
  }
  return Response.json(await publishDuePosts());
}
