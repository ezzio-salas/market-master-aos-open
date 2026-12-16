import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("@/test/db");
  const testDb = await createTestDb();
  return { db: () => testDb, schema: await import("@/db/schema") };
});

const auth = vi.hoisted(() => ({
  user: null as Record<string, unknown> | null,
}));

class Redirected extends Error {
  constructor(readonly to: string) {
    super(`redirect ${to}`);
  }
}

vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Redirected(to);
  },
}));
vi.mock("@/lib/auth0", () => ({
  getAuth0: () => ({
    getSession: async () => (auth.user ? { user: auth.user } : null),
  }),
}));

import { db, schema } from "@/db";
import { requireSession } from "@/lib/auth";
import type { Role } from "@/modules/identity/permissions";
import { claimsFor } from "@/test/auth0";
import { resetDb } from "@/test/workspace";
import { finishWelcome, saveWorkspaceName } from "./actions";

const ADA = claimsFor("ada@example.com", { name: "Ada Lovelace" });

async function destination(run: () => Promise<unknown>): Promise<string> {
  try {
    await run();
  } catch (caught) {
    if (caught instanceof Redirected) return caught.to;
    throw caught;
  }
  throw new Error("the action did not redirect");
}

const named = (name: unknown) => {
  const form = new FormData();
  if (typeof name === "string") form.set("name", name);
  return form;
};

const setRole = (role: Role) =>
  db().update(schema.workspaceMembers).set({ role });

beforeEach(async () => {
  auth.user = ADA;
  await resetDb();
});

describe("finishWelcome", () => {
  it("marks the tour done for that person and goes to the desk", async () => {
    expect((await requireSession()).welcomed).toBe(false);

    expect(await destination(finishWelcome)).toBe("/");
    expect((await requireSession()).welcomed).toBe(true);
  });

  it("does nothing for a signed-out caller", async () => {
    await requireSession();
    auth.user = null;

    expect(await destination(finishWelcome)).toBe("/login");
    auth.user = ADA;
    expect((await requireSession()).welcomed).toBe(false);
  });
});

describe("saveWorkspaceName", () => {
  it("renames the workspace and moves on to accounts", async () => {
    await requireSession();

    expect(
      await destination(() => saveWorkspaceName(named("  Ada Makes  "))),
    ).toBe("/welcome?step=accounts");
    expect((await requireSession()).workspaceName).toBe("Ada Makes");
  });

  it.each([
    ["an empty name", "   "],
    ["a missing name", undefined],
    ["a name that is too long", "x".repeat(61)],
  ])("keeps the old name for %s", async (_label, name) => {
    const before = (await requireSession()).workspaceName;

    expect(await destination(() => saveWorkspaceName(named(name)))).toBe(
      "/welcome?step=workspace&error=name",
    );
    expect((await requireSession()).workspaceName).toBe(before);
  });

  it.each(["admin", "editor", "viewer"] as const)(
    "refuses a %s, who may not rename the workspace",
    async (role) => {
      const before = (await requireSession()).workspaceName;
      await setRole(role);

      expect(
        await destination(() => saveWorkspaceName(named("Taken over"))),
      ).toBe("/welcome?step=workspace&error=forbidden");
      expect((await requireSession()).workspaceName).toBe(before);
    },
  );
});
