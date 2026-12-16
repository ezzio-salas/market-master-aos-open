import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("@/test/db");
  const testDb = await createTestDb();
  return { db: () => testDb, schema: await import("@/db/schema") };
});

const config = vi.hoisted(() => ({
  ownerEmail: undefined as string | undefined,
}));
vi.mock("@/env", () => ({ env: () => ({ OWNER_EMAIL: config.ownerEmail }) }));

import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Identity } from "@/lib/identity";
import { createMember, createWorkspace, resetDb } from "@/test/workspace";
import { completeWelcome, resolveMembership, roleIn } from "./service";

const { users, workspaces, workspaceMembers } = schema;

const ada: Identity = {
  sub: "auth0|ada",
  email: "ada@example.com",
  emailVerified: true,
  name: "Ada Lovelace",
};
const grace: Identity = {
  sub: "auth0|grace",
  email: "grace@example.com",
  emailVerified: true,
  name: null,
};

beforeEach(async () => {
  config.ownerEmail = undefined;
  await resetDb();
});

describe("first sign-in", () => {
  it("creates the person, their workspace and an owner membership", async () => {
    const membership = await resolveMembership(ada);

    expect(membership.role).toBe("owner");
    expect(membership.workspaceName).toBe("Ada Lovelace's workspace");
    const [user] = await db().select().from(users);
    expect(user).toMatchObject({
      id: membership.userId,
      auth0Sub: "auth0|ada",
      email: "ada@example.com",
      emailVerified: true,
      name: "Ada Lovelace",
      activeWorkspaceId: membership.workspaceId,
    });
    expect(await db().select().from(workspaces)).toHaveLength(1);
  });

  it("names the workspace from the email when there is no name", async () => {
    expect((await resolveMembership(grace)).workspaceName).toBe(
      "grace's workspace",
    );
  });

  it("creates nothing on a later request", async () => {
    const first = await resolveMembership(ada);
    expect(await resolveMembership(ada)).toEqual(first);
    expect(await db().select().from(users)).toHaveLength(1);
    expect(await db().select().from(workspaces)).toHaveLength(1);
    expect(await db().select().from(workspaceMembers)).toHaveLength(1);
  });

  it("ends with one workspace when two first requests arrive together", async () => {
    const [a, b] = await Promise.all([
      resolveMembership(ada),
      resolveMembership(ada),
    ]);
    expect(a).toEqual(b);
    expect(await db().select().from(workspaces)).toHaveLength(1);
  });

  it("gives each person their own workspace", async () => {
    const a = await resolveMembership(ada);
    const g = await resolveMembership(grace);
    expect(g.workspaceId).not.toBe(a.workspaceId);
    expect(g.role).toBe("owner");
  });

  it("keeps the person's details current", async () => {
    await resolveMembership({ ...ada, emailVerified: false });
    await resolveMembership({ ...ada, email: "ada@new.example", name: "Ada" });
    const [user] = await db().select().from(users);
    expect(user).toMatchObject({
      email: "ada@new.example",
      emailVerified: true,
      name: "Ada",
    });
  });
});

describe("the workspace from before memberships", () => {
  it("goes to the owner's verified email and keeps its id", async () => {
    const existing = await createWorkspace("Market Master");
    config.ownerEmail = "Ada@Example.com";

    const membership = await resolveMembership(ada);

    expect(membership).toMatchObject({
      workspaceId: existing,
      workspaceName: "Market Master",
      role: "owner",
    });
    expect(await db().select().from(workspaces)).toHaveLength(1);
  });

  it.each([
    ["an unverified email", { ...ada, emailVerified: false }, ada.email],
    ["a different person", grace, ada.email],
    ["nobody, when no owner email is set", ada, undefined],
  ])("is not given to %s", async (_name, identity, ownerEmail) => {
    const existing = await createWorkspace("Market Master");
    config.ownerEmail = ownerEmail;

    const membership = await resolveMembership(identity);

    expect(membership.workspaceId).not.toBe(existing);
    expect(await roleIn(membership.userId, existing)).toBeNull();
  });

  it("can still be claimed after the owner already has a workspace", async () => {
    const existing = await createWorkspace("Market Master");
    const before = await resolveMembership(ada);
    expect(before.workspaceId).not.toBe(existing);

    config.ownerEmail = ada.email;
    const after = await resolveMembership(ada);

    expect(after).toMatchObject({ workspaceId: existing, role: "owner" });
    expect(await roleIn(after.userId, before.workspaceId)).toBe("owner");
  });

  it("is never taken from someone who already owns it", async () => {
    const existing = await createWorkspace("Market Master");
    await createMember(existing, "owner", "first@example.com");
    config.ownerEmail = ada.email;

    const membership = await resolveMembership(ada);

    expect(membership.workspaceId).not.toBe(existing);
    expect(await roleIn(membership.userId, existing)).toBeNull();
  });
});

describe("the active workspace", () => {
  it("is the one the person chose, while they are still a member", async () => {
    const own = await resolveMembership(ada);
    const other = await createWorkspace("Shared");
    await db()
      .insert(workspaceMembers)
      .values({ workspaceId: other, userId: own.userId, role: "viewer" });
    await db()
      .update(users)
      .set({ activeWorkspaceId: other })
      .where(eq(users.id, own.userId));

    expect(await resolveMembership(ada)).toMatchObject({
      workspaceId: other,
      workspaceName: "Shared",
      role: "viewer",
    });

    await db()
      .delete(workspaceMembers)
      .where(eq(workspaceMembers.workspaceId, other));
    expect((await resolveMembership(ada)).workspaceId).toBe(own.workspaceId);
  });

  it("reads a changed role on the next request", async () => {
    const shared = await createWorkspace("Shared");
    const userId = await createMember(shared, "admin", grace.email);
    await db()
      .update(users)
      .set({ auth0Sub: grace.sub })
      .where(eq(users.id, userId));
    expect((await resolveMembership(grace)).role).toBe("admin");

    await db()
      .update(workspaceMembers)
      .set({ role: "viewer" })
      .where(eq(workspaceMembers.userId, userId));
    expect((await resolveMembership(grace)).role).toBe("viewer");
  });
});

describe("the database", () => {
  it("refuses a second owner", async () => {
    const workspaceId = await createWorkspace();
    await createMember(workspaceId, "owner");
    await expect(createMember(workspaceId, "owner")).rejects.toThrow();
  });
});

describe("roleIn", () => {
  it("is the person's role in that workspace, or null", async () => {
    const a = await createWorkspace("A");
    const b = await createWorkspace("B");
    const userId = await createMember(a, "editor");
    expect(await roleIn(userId, a)).toBe("editor");
    expect(await roleIn(userId, b)).toBeNull();
  });
});

describe("the welcome tour", () => {
  it("is still ahead of a person who has just signed in", async () => {
    expect((await resolveMembership(ada)).welcomed).toBe(false);
  });

  it("is behind them once finished, and stays that way", async () => {
    const { userId } = await resolveMembership(ada);
    await completeWelcome(userId);
    expect((await resolveMembership(ada)).welcomed).toBe(true);

    const [first] = await db().select().from(users);
    await completeWelcome(userId);
    const [second] = await db().select().from(users);
    expect(second.welcomedAt).toEqual(first.welcomedAt);
  });

  it("is each person's own", async () => {
    const a = await resolveMembership(ada);
    await resolveMembership(grace);
    await completeWelcome(a.userId);
    expect((await resolveMembership(grace)).welcomed).toBe(false);
  });
});
