import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { NetworkId } from "@/config/networks";
import { db, schema } from "@/db";

const { posts, postTargets, socialAccounts } = schema;

/** One post waiting to go to one account. */
export type QueueEntry = {
  id: string;
  caption: string;
  network: NetworkId;
  handle: string;
  status: "draft" | "scheduled";
  scheduledAt: Date | null;
};

/**
 * What a workspace has waiting: scheduled posts soonest first, then drafts.
 * Published and failed posts are history, not queue.
 */
export async function listQueue(
  workspaceId: string,
  limit = 10,
): Promise<QueueEntry[]> {
  const rows = await db()
    .select({
      id: postTargets.id,
      caption: sql<string>`coalesce(${postTargets.captionOverride}, ${posts.caption})`,
      network: socialAccounts.network,
      handle: socialAccounts.handle,
      status: postTargets.status,
      scheduledAt: postTargets.scheduledAt,
    })
    .from(postTargets)
    .innerJoin(posts, eq(postTargets.postId, posts.id))
    .innerJoin(
      socialAccounts,
      eq(postTargets.socialAccountId, socialAccounts.id),
    )
    .where(
      and(
        eq(postTargets.workspaceId, workspaceId),
        inArray(postTargets.status, ["draft", "scheduled"]),
      ),
    )
    .orderBy(
      sql`${postTargets.scheduledAt} asc nulls last`,
      asc(postTargets.createdAt),
    )
    .limit(limit);
  return rows as QueueEntry[];
}
