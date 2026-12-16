import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("@/test/db");
  const testDb = await createTestDb();
  return { db: () => testDb, schema: await import("@/db/schema") };
});

import { db, schema } from "@/db";
import { listQueue } from "./queue";

const { workspaces, socialAccounts, posts, postTargets } = schema;

async function workspaceWithAccount(name: string) {
  const [workspace] = await db()
    .insert(workspaces)
    .values({ name })
    .returning();
  const [account] = await db()
    .insert(socialAccounts)
    .values({
      workspaceId: workspace.id,
      network: "instagram",
      externalId: `ig-${name}`,
      handle: `@${name}`,
      accessTokenEncrypted: "sealed",
    })
    .returning();
  return { workspaceId: workspace.id, accountId: account.id };
}

async function target(
  owner: { workspaceId: string; accountId: string },
  values: {
    caption: string;
    status: "draft" | "scheduled" | "published" | "failed";
    scheduledAt?: Date;
    captionOverride?: string;
  },
) {
  const [post] = await db()
    .insert(posts)
    .values({ workspaceId: owner.workspaceId, caption: values.caption })
    .returning();
  await db().insert(postTargets).values({
    workspaceId: owner.workspaceId,
    postId: post.id,
    socialAccountId: owner.accountId,
    status: values.status,
    scheduledAt: values.scheduledAt,
    captionOverride: values.captionOverride,
  });
}

beforeEach(async () => {
  await db().delete(workspaces);
});

describe("listQueue", () => {
  it("is empty for a workspace with nothing queued", async () => {
    const mine = await workspaceWithAccount("mine");
    expect(await listQueue(mine.workspaceId)).toEqual([]);
  });

  it("lists what is waiting, soonest first, with where it goes", async () => {
    const mine = await workspaceWithAccount("mine");
    await target(mine, { caption: "Unscheduled", status: "draft" });
    await target(mine, {
      caption: "Later",
      status: "scheduled",
      scheduledAt: new Date("2026-12-02T15:30:00Z"),
    });
    await target(mine, {
      caption: "Sooner",
      status: "scheduled",
      scheduledAt: new Date("2026-12-01T15:30:00Z"),
    });

    const queue = await listQueue(mine.workspaceId);
    expect(queue.map((entry) => entry.caption)).toEqual([
      "Sooner",
      "Later",
      "Unscheduled",
    ]);
    expect(queue[0]).toMatchObject({
      network: "instagram",
      handle: "@mine",
      status: "scheduled",
      scheduledAt: new Date("2026-12-01T15:30:00Z"),
    });
  });

  it("leaves out what is already published or failed", async () => {
    const mine = await workspaceWithAccount("mine");
    await target(mine, { caption: "Done", status: "published" });
    await target(mine, { caption: "Broke", status: "failed" });
    expect(await listQueue(mine.workspaceId)).toEqual([]);
  });

  it("shows the caption written for that network when there is one", async () => {
    const mine = await workspaceWithAccount("mine");
    await target(mine, {
      caption: "For everyone",
      captionOverride: "For Instagram",
      status: "draft",
    });
    expect((await listQueue(mine.workspaceId))[0].caption).toBe(
      "For Instagram",
    );
  });

  it("never shows another workspace's queue", async () => {
    const mine = await workspaceWithAccount("mine");
    const theirs = await workspaceWithAccount("theirs");
    await target(theirs, { caption: "Theirs", status: "scheduled" });
    expect(await listQueue(mine.workspaceId)).toEqual([]);
  });
});
