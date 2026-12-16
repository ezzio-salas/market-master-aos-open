import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("@/test/db");
  const testDb = await createTestDb();
  return { db: () => testDb, schema: await import("@/db/schema") };
});

import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { createWorkspace, resetDb } from "@/test/workspace";
import { renameWorkspace } from "./service";

const nameOf = async (id: string) =>
  (
    await db()
      .select({ name: schema.workspaces.name })
      .from(schema.workspaces)
      .where(eq(schema.workspaces.id, id))
  )[0].name;

beforeEach(resetDb);

describe("renameWorkspace", () => {
  it("renames that workspace and no other", async () => {
    const mine = await createWorkspace("Mine");
    const theirs = await createWorkspace("Theirs");

    await renameWorkspace(mine, "Ada Makes");

    expect(await nameOf(mine)).toBe("Ada Makes");
    expect(await nameOf(theirs)).toBe("Theirs");
  });
});
