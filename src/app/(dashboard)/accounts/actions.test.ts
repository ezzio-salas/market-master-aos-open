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
import {
  listAccounts,
  saveConnectedAccounts,
} from "@/modules/accounts/service";
import type { Role } from "@/modules/identity/permissions";
import { claimsFor } from "@/test/auth0";
import { createWorkspace, resetDb } from "@/test/workspace";
import { disconnect } from "./actions";

const OWNER = claimsFor("owner@example.com");

async function run(accountId: unknown): Promise<string> {
  const form = new FormData();
  if (typeof accountId === "string") form.set("accountId", accountId);
  try {
    await disconnect(form);
  } catch (caught) {
    if (caught instanceof Redirected) return caught.to;
    throw caught;
  }
  throw new Error("the action did not redirect");
}

async function connectPage(workspaceId: string) {
  await saveConnectedAccounts(workspaceId, [
    {
      network: "facebook",
      externalId: "page-1",
      handle: "Forma Studio",
      tokens: { accessToken: "t" },
    },
  ]);
  const [account] = await listAccounts(workspaceId);
  return account;
}

/** The signed-in person's workspace, with one connected account. */
async function seed() {
  auth.user = OWNER;
  const { workspaceId } = await requireSession();
  return { workspaceId, account: await connectPage(workspaceId) };
}

const setRole = (role: Role) =>
  db().update(schema.workspaceMembers).set({ role });

beforeEach(async () => {
  auth.user = OWNER;
  await resetDb();
});

describe("disconnect action", () => {
  it("does nothing for a signed-out caller", async () => {
    const { workspaceId, account } = await seed();
    auth.user = null;

    expect(await run(account.id)).toBe("/login");
    expect(await listAccounts(workspaceId)).toHaveLength(1);
  });

  it("removes the account and confirms it", async () => {
    const { workspaceId, account } = await seed();

    expect(await run(account.id)).toBe("/accounts?disconnected=1");
    expect(await listAccounts(workspaceId)).toHaveLength(0);
  });

  it.each([
    ["an id that is not a UUID", "1 or 1=1"],
    ["an unknown account", "00000000-0000-4000-8000-000000000000"],
    ["a missing id", undefined],
  ])("claims nothing for %s", async (_name, id) => {
    const { workspaceId } = await seed();

    expect(await run(id)).toBe("/accounts");
    expect(await listAccounts(workspaceId)).toHaveLength(1);
  });

  it.each(["editor", "viewer"] as const)(
    "refuses a %s, who may not manage accounts",
    async (role) => {
      const { workspaceId, account } = await seed();
      await setRole(role);

      expect(await run(account.id)).toBe("/accounts?error=forbidden");
      expect(await listAccounts(workspaceId)).toHaveLength(1);
    },
  );

  it("lets an admin disconnect", async () => {
    const { workspaceId, account } = await seed();
    await setRole("admin");

    expect(await run(account.id)).toBe("/accounts?disconnected=1");
    expect(await listAccounts(workspaceId)).toHaveLength(0);
  });

  it("cannot reach an account in a workspace the person is not in", async () => {
    await seed();
    const other = await createWorkspace("Someone else's");
    const theirs = await connectPage(other);

    expect(await run(theirs.id)).toBe("/accounts");
    expect(await listAccounts(other)).toHaveLength(1);
  });
});
