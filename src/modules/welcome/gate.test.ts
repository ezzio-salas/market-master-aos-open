import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("@/test/db");
  const testDb = await createTestDb();
  return { db: () => testDb, schema: await import("@/db/schema") };
});

const auth = vi.hoisted(() => ({
  user: null as Record<string, unknown> | null,
}));

vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@/lib/auth0", () => ({
  getAuth0: () => ({
    getSession: async () => (auth.user ? { user: auth.user } : null),
  }),
}));

import { requireSession } from "@/lib/auth";
import { completeWelcome } from "@/modules/identity/service";
import { claimsFor } from "@/test/auth0";
import { resetDb } from "@/test/workspace";
import { requireWelcomed } from "./gate";

beforeEach(async () => {
  auth.user = claimsFor("ada@example.com");
  await resetDb();
});

describe("requireWelcomed", () => {
  it("sends a first sign-in to the welcome tour", async () => {
    await expect(requireWelcomed()).rejects.toThrow("redirect:/welcome");
  });

  it("lets a person through once they finished or skipped it", async () => {
    const { userId } = await requireSession();
    await completeWelcome(userId);
    await expect(requireWelcomed()).resolves.toMatchObject({ welcomed: true });
  });

  it("sends a signed-out visitor to sign in, not to the tour", async () => {
    auth.user = null;
    await expect(requireWelcomed()).rejects.toThrow("redirect:/login");
  });
});
