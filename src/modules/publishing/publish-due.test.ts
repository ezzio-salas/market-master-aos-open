import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("@/test/db");
  const testDb = await createTestDb();
  return { db: () => testDb, schema: await import("@/db/schema") };
});

import { db, schema } from "@/db";
import { env } from "@/env";
import * as registry from "@/integrations/social/registry";
import { tokenContext } from "@/integrations/social/tokens";
import type { PublishRequest } from "@/integrations/social/types";
import { encryptSecret } from "@/lib/crypto";
import { publishDuePosts } from "./publish-due";

const { mediaAssets, postTargets, posts, socialAccounts, workspaces } = schema;

const PAST = new Date(Date.now() - 60_000);
const ACCESS_TOKEN = "access-token-do-not-leak";

async function seedWorkspace() {
  const [workspace] = await db()
    .insert(workspaces)
    .values({ name: "Test" })
    .returning();
  return workspace.id;
}

async function seedMedia(workspaceId: string, url: string) {
  const [asset] = await db()
    .insert(mediaAssets)
    .values({
      workspaceId,
      kind: "image",
      source: "upload",
      url,
      mimeType: "image/png",
    })
    .returning();
  return asset.id;
}

async function seedTarget(
  scheduledAt: Date,
  options: { workspaceId?: string; mediaAssetIds?: string[] } = {},
) {
  const workspaceId = options.workspaceId ?? (await seedWorkspace());
  const identity = {
    workspaceId,
    network: "x" as const,
    externalId: crypto.randomUUID(),
  };
  const [account] = await db()
    .insert(socialAccounts)
    .values({
      ...identity,
      handle: "@test",
      accessTokenEncrypted: encryptSecret(
        ACCESS_TOKEN,
        env().TOKEN_ENCRYPTION_KEY,
        tokenContext(identity, "access"),
      ),
    })
    .returning();
  const [post] = await db()
    .insert(posts)
    .values({
      workspaceId,
      caption: "hello",
      mediaAssetIds: options.mediaAssetIds ?? [],
    })
    .returning();
  const [target] = await db()
    .insert(postTargets)
    .values({
      workspaceId,
      postId: post.id,
      socialAccountId: account.id,
      status: "scheduled",
      scheduledAt,
    })
    .returning();
  return { targetId: target.id, accountId: account.id };
}

const find = async (id: string) =>
  (await db().select().from(postTargets).where(eq(postTargets.id, id)))[0];

/** Replaces the network adapter for one test. */
function stubPublish(publish: (request: PublishRequest) => Promise<unknown>) {
  const adapter = { publish } as unknown as ReturnType<
    typeof registry.getSocialAdapter
  >;
  return vi.spyOn(registry, "getSocialAdapter").mockReturnValue(adapter);
}

afterEach(async () => {
  vi.restoreAllMocks();
  await db().delete(workspaces);
});

describe("publishDuePosts", () => {
  it("leaves posts scheduled for the future alone", async () => {
    const { targetId } = await seedTarget(new Date(Date.now() + 3_600_000));

    expect(await publishDuePosts()).toEqual({ published: 0, failed: 0 });
    expect((await find(targetId)).status).toBe("scheduled");
  });

  it("records the error when a network cannot publish yet", async () => {
    const { targetId } = await seedTarget(PAST);

    expect(await publishDuePosts()).toEqual({ published: 0, failed: 1 });
    const target = await find(targetId);
    expect(target.status).toBe("failed");
    expect(target.error).toBe("X publishing is not implemented yet");
  });

  it("publishes a due post with the decrypted token, once", async () => {
    const { targetId } = await seedTarget(PAST);
    const publish = vi.fn(async (request: PublishRequest) => {
      expect(request.account.tokens.accessToken).toBe(ACCESS_TOKEN);
      return { externalPostId: "123", url: "https://x.test/123" };
    });
    stubPublish(publish);

    expect(await publishDuePosts()).toEqual({ published: 1, failed: 0 });
    expect(await publishDuePosts()).toEqual({ published: 0, failed: 0 });
    expect(publish).toHaveBeenCalledTimes(1);
    expect(await find(targetId)).toMatchObject({
      status: "published",
      externalPostId: "123",
      externalUrl: "https://x.test/123",
    });
  });

  it("keeps tokens out of the stored error and caps its length", async () => {
    const { targetId } = await seedTarget(PAST);
    stubPublish(async (request) => {
      throw new Error(
        `401 for Bearer ${request.account.tokens.accessToken} ${"x".repeat(2000)}`,
      );
    });

    await publishDuePosts();
    const { error } = await find(targetId);
    expect(error).toContain("401 for Bearer [redacted]");
    expect(error).not.toContain(ACCESS_TOKEN);
    expect(error!.length).toBeLessThanOrEqual(500);
  });

  it("fails a token that was copied from another account", async () => {
    const first = await seedTarget(PAST);
    const second = await seedTarget(new Date(Date.now() + 3_600_000));
    const [other] = await db()
      .select()
      .from(socialAccounts)
      .where(eq(socialAccounts.id, second.accountId));
    await db()
      .update(socialAccounts)
      .set({ accessTokenEncrypted: other.accessTokenEncrypted })
      .where(eq(socialAccounts.id, first.accountId));
    const publish = vi.fn();
    stubPublish(publish);

    expect(await publishDuePosts()).toEqual({ published: 0, failed: 1 });
    expect(publish).not.toHaveBeenCalled();
  });

  it("only sends media that belongs to the post's workspace", async () => {
    const mine = await seedWorkspace();
    const theirs = await seedWorkspace();
    const ownAsset = await seedMedia(mine, "https://blob.test/mine.png");
    const foreignAsset = await seedMedia(
      theirs,
      "https://blob.test/theirs.png",
    );
    await seedTarget(PAST, {
      workspaceId: mine,
      mediaAssetIds: [ownAsset, foreignAsset],
    });
    const publish = vi.fn(async (request: PublishRequest) => {
      expect(request.media.map((item) => item.url)).toEqual([
        "https://blob.test/mine.png",
      ]);
      return { externalPostId: "1" };
    });
    stubPublish(publish);

    expect(await publishDuePosts()).toEqual({ published: 1, failed: 0 });
  });

  it("refuses a target whose account is in another workspace", async () => {
    const { targetId } = await seedTarget(PAST);
    const elsewhere = await seedWorkspace();
    await db()
      .update(postTargets)
      .set({ workspaceId: elsewhere })
      .where(eq(postTargets.id, targetId));
    const publish = vi.fn();
    stubPublish(publish);

    expect(await publishDuePosts()).toEqual({ published: 0, failed: 1 });
    expect(publish).not.toHaveBeenCalled();
    expect((await find(targetId)).error).toMatch(/different workspaces/);
  });
});
