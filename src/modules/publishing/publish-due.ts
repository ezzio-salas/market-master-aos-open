import "server-only";
import { and, eq, inArray, lte } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/env";
import { getSocialAdapter } from "@/integrations/social/registry";
import { tokenContext } from "@/integrations/social/tokens";
import { decryptSecret } from "@/lib/crypto";

const { mediaAssets, postTargets, posts, socialAccounts } = schema;

export type PublishRunSummary = { published: number; failed: number };

type Outcome = "published" | "failed" | "skipped";

const MAX_ERROR_LENGTH = 500;

/**
 * What gets stored on the target and shown in the dashboard. Networks have
 * been known to echo the request back in an error, so the tokens are cut out.
 */
function describeError(error: unknown, secrets: string[]): string {
  let message = error instanceof Error ? error.message : String(error);
  for (const secret of secrets) {
    if (secret) message = message.split(secret).join("[redacted]");
  }
  return message.slice(0, MAX_ERROR_LENGTH);
}

/**
 * Publishes one target, holding a row lock on it for as long as that takes.
 * A second run that reaches the same target meanwhile skips it instead of
 * posting it twice, and by the time the lock is gone the target is no longer
 * `scheduled`.
 */
function publishTarget(targetId: string, key: string): Promise<Outcome> {
  return db().transaction(async (tx) => {
    const [row] = await tx
      .select({ target: postTargets, post: posts, account: socialAccounts })
      .from(postTargets)
      .innerJoin(posts, eq(postTargets.postId, posts.id))
      .innerJoin(
        socialAccounts,
        eq(postTargets.socialAccountId, socialAccounts.id),
      )
      .where(
        and(eq(postTargets.id, targetId), eq(postTargets.status, "scheduled")),
      )
      .for("update", { of: postTargets, skipLocked: true });
    if (!row) return "skipped";

    const { target, post, account } = row;
    const secrets: string[] = [];
    try {
      // Nothing creates such a row today; this is what keeps it that way
      // once there is more than one workspace.
      if (
        post.workspaceId !== target.workspaceId ||
        account.workspaceId !== target.workspaceId
      ) {
        throw new Error("Post and account belong to different workspaces");
      }

      const media = post.mediaAssetIds.length
        ? await tx
            .select()
            .from(mediaAssets)
            .where(
              and(
                inArray(mediaAssets.id, post.mediaAssetIds),
                eq(mediaAssets.workspaceId, post.workspaceId),
              ),
            )
        : [];

      const accessToken = decryptSecret(
        account.accessTokenEncrypted,
        key,
        tokenContext(account, "access"),
      );
      secrets.push(accessToken);
      const refreshToken = account.refreshTokenEncrypted
        ? decryptSecret(
            account.refreshTokenEncrypted,
            key,
            tokenContext(account, "refresh"),
          )
        : undefined;
      if (refreshToken) secrets.push(refreshToken);

      const result = await getSocialAdapter(account.network).publish({
        account: {
          externalId: account.externalId,
          tokens: {
            accessToken,
            refreshToken,
            expiresAt: account.tokenExpiresAt ?? undefined,
          },
        },
        caption: target.captionOverride ?? post.caption,
        media: media.map(({ kind, url, mimeType }) => ({
          kind,
          url,
          mimeType,
        })),
      });

      await tx
        .update(postTargets)
        .set({
          status: "published",
          publishedAt: new Date(),
          externalPostId: result.externalPostId,
          externalUrl: result.url ?? null,
          error: null,
        })
        .where(eq(postTargets.id, target.id));
      return "published";
    } catch (error) {
      await tx
        .update(postTargets)
        .set({ status: "failed", error: describeError(error, secrets) })
        .where(eq(postTargets.id, target.id));
      return "failed";
    }
  });
}

/**
 * Publishes every scheduled target whose time has come. Called by the cron
 * route. One target failing never stops the others; the error is stored on
 * the target so the dashboard can show it.
 */
export async function publishDuePosts(
  now: Date = new Date(),
): Promise<PublishRunSummary> {
  const due = await db()
    .select({ id: postTargets.id })
    .from(postTargets)
    .where(
      and(
        eq(postTargets.status, "scheduled"),
        lte(postTargets.scheduledAt, now),
      ),
    );

  const summary: PublishRunSummary = { published: 0, failed: 0 };
  const key = env().TOKEN_ENCRYPTION_KEY;

  for (const { id } of due) {
    let outcome: Outcome;
    try {
      outcome = await publishTarget(id, key);
    } catch (error) {
      // The transaction itself broke, so nothing could be stored on the
      // target; it stays scheduled and the next run tries again.
      console.error(`Publishing target ${id} failed`, error);
      outcome = "failed";
    }
    if (outcome !== "skipped") summary[outcome] += 1;
  }

  return summary;
}
