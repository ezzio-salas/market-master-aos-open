import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("@/test/db");
  const testDb = await createTestDb();
  return { db: () => testDb, schema: await import("@/db/schema") };
});

const auth0 = vi.hoisted(() => ({
  getSession: vi.fn(),
}));

vi.mock("@/lib/auth0", () => ({
  getAuth0: () => ({ getSession: auth0.getSession }),
}));

vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db, schema } from "@/db";
import { claimsFor } from "@/test/auth0";
import { resetDb } from "@/test/workspace";
import { getRequestSession, requirePermission, requireSession } from "./auth";

const ada = claimsFor("ada@example.com", { name: "Ada Lovelace" });

async function demoteTo(role: "admin" | "editor" | "viewer") {
  // The one-owner rule is about owners; a test may leave a workspace without.
  await db().update(schema.workspaceMembers).set({ role });
}

beforeEach(async () => {
  auth0.getSession.mockReset();
  await resetDb();
});

describe("requireSession", () => {
  it("redirects to login when Auth0 has no session", async () => {
    auth0.getSession.mockResolvedValue(null);
    await expect(requireSession()).rejects.toThrow("redirect:/login");
  });

  it("redirects when the session has no email", async () => {
    auth0.getSession.mockResolvedValue({
      user: { ...ada, email: undefined },
    });
    await expect(requireSession()).rejects.toThrow("redirect:/login");
  });

  it("redirects when the session is for another organization", async () => {
    auth0.getSession.mockResolvedValue({
      user: { ...ada, org_id: "org_other" },
    });
    await expect(requireSession()).rejects.toThrow("redirect:/login");
    expect(await db().select().from(schema.users)).toHaveLength(0);
  });

  it("returns the person, their workspace and their role", async () => {
    auth0.getSession.mockResolvedValue({ user: ada });
    const session = await requireSession();

    expect(session).toMatchObject({
      email: "ada@example.com",
      name: "Ada Lovelace",
      workspaceName: "Ada Lovelace's workspace",
      role: "owner",
    });
    const [member] = await db()
      .select()
      .from(schema.workspaceMembers)
      .where(eq(schema.workspaceMembers.userId, session.userId));
    expect(member.workspaceId).toBe(session.workspaceId);
  });
});

describe("getRequestSession", () => {
  it("resolves the same session from a route request", async () => {
    auth0.getSession.mockResolvedValue({ user: ada });
    const request = new NextRequest("http://localhost/api/anything");
    const session = await getRequestSession(request);

    expect(auth0.getSession).toHaveBeenCalledWith(request);
    expect(session).toMatchObject({ email: "ada@example.com", role: "owner" });
  });
});

describe("requirePermission", () => {
  it("returns the session when the role allows it", async () => {
    auth0.getSession.mockResolvedValue({ user: ada });
    await expect(
      requirePermission("accounts:manage", "/accounts?error=forbidden"),
    ).resolves.toMatchObject({ role: "owner" });
  });

  it("sends a role without the permission back where it came from", async () => {
    auth0.getSession.mockResolvedValue({ user: ada });
    await requireSession();
    await demoteTo("viewer");

    await expect(
      requirePermission("accounts:manage", "/accounts?error=forbidden"),
    ).rejects.toThrow("redirect:/accounts?error=forbidden");
    await expect(
      requirePermission("workspace:read", "/"),
    ).resolves.toMatchObject({ role: "viewer" });
  });

  it("sends a signed-out caller to login, not to the refusal", async () => {
    auth0.getSession.mockResolvedValue(null);
    await expect(
      requirePermission("accounts:manage", "/accounts?error=forbidden"),
    ).rejects.toThrow("redirect:/login");
  });
});
