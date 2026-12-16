import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { createTestDb } = await import("@/test/db");
  const testDb = await createTestDb();
  return { db: () => testDb, schema: await import("@/db/schema") };
});

const fake = vi.hoisted(() => ({
  configured: true,
  connect: vi.fn(),
}));

const auth = vi.hoisted(() => ({
  user: null as Record<string, unknown> | null,
}));

vi.mock("@/lib/auth0", () => ({
  getAuth0: () => ({
    getSession: async () => (auth.user ? { user: auth.user } : null),
  }),
}));

vi.mock("@/integrations/social/connect/registry", () => ({
  getConnectProvider: (id: string) =>
    id === "meta"
      ? {
          id: "meta",
          name: "Meta",
          networks: ["facebook", "instagram"],
          isConfigured: () => fake.configured,
          getAuthorizationUrl: (p: { redirectUri: string; state: string }) =>
            `https://provider.example/dialog?redirect_uri=${encodeURIComponent(p.redirectUri)}&state=${p.state}`,
          connect: fake.connect,
        }
      : undefined,
}));

import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { ConnectError } from "@/integrations/social/connect/types";
import { identityFromClaims } from "@/lib/identity";
import {
  createOAuthState,
  OAUTH_STATE_COOKIE,
  verifyOAuthState,
} from "@/lib/oauth-state";
import type { Role } from "@/modules/identity/permissions";
import { resolveMembership } from "@/modules/identity/service";
import { claimsFor } from "@/test/auth0";
import { createWorkspace, resetDb } from "@/test/workspace";
import { GET as callback } from "./callback/route";
import { GET as start } from "./start/route";

const ORIGIN = "http://localhost:3000";
const ADA = claimsFor("ada@example.com", { name: "Ada Lovelace" });
const GRACE = claimsFor("grace@example.com");

/** The person's own workspace, created on first use as a sign-in would. */
const membershipOf = (claims: Record<string, unknown>) =>
  resolveMembership(identityFromClaims(claims, "org_test")!);

/** A state as the start route issues it: for this person, in their workspace. */
async function issueState(
  provider = "meta",
  claims = ADA,
  returnTo: "accounts" | "welcome" = "accounts",
) {
  const { userId, workspaceId } = await membershipOf(claims);
  return createOAuthState(provider, { userId, workspaceId, returnTo });
}

const setRole = (role: Role) =>
  db().update(schema.workspaceMembers).set({ role });

const context = (provider = "meta") => ({
  params: Promise.resolve({ provider }),
});

function request(
  path: string,
  options: { signedIn?: boolean; stateCookie?: string } = {},
) {
  auth.user = (options.signedIn ?? true) ? ADA : null;
  const headers = new Headers();
  if (options.stateCookie) {
    headers.set("cookie", `${OAUTH_STATE_COOKIE}=${options.stateCookie}`);
  }
  return new NextRequest(`${ORIGIN}${path}`, { headers });
}

const location = (response: Response) => response.headers.get("location");
const savedRows = () => db().select().from(schema.socialAccounts);

const GRANTED = [
  {
    network: "facebook",
    externalId: "page-1",
    handle: "Forma Studio",
    tokens: { accessToken: "page-token-1" },
  },
  {
    network: "instagram",
    externalId: "ig-1",
    handle: "@forma",
    tokens: { accessToken: "page-token-1" },
  },
];

beforeEach(async () => {
  fake.configured = true;
  fake.connect.mockReset();
  fake.connect.mockResolvedValue(GRANTED);
  auth.user = ADA;
  await resetDb();
});

describe("start", () => {
  it("sends a signed-out visitor to sign in", async () => {
    const response = await start(
      await request("/api/oauth/meta/start", { signedIn: false }),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/login`);
    expect(response.cookies.get(OAUTH_STATE_COOKIE)).toBeUndefined();
  });

  it("is a 404 for a provider that does not exist", async () => {
    const response = await start(
      await request("/api/oauth/nope/start"),
      context("nope"),
    );
    expect(response.status).toBe(404);
  });

  it("explains when the provider has no credentials", async () => {
    fake.configured = false;
    const response = await start(
      await request("/api/oauth/meta/start"),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/accounts?error=not_configured`);
  });

  it("redirects to the provider with a state bound to an httpOnly cookie", async () => {
    const response = await start(
      await request("/api/oauth/meta/start"),
      context(),
    );
    const target = new URL(location(response)!);

    expect(target.origin).toBe("https://provider.example");
    expect(target.searchParams.get("redirect_uri")).toBe(
      `${ORIGIN}/api/oauth/meta/callback`,
    );

    const cookie = response.cookies.get(OAUTH_STATE_COOKIE)!;
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe("lax");
    expect(cookie.path).toBe("/api/oauth");
    expect(cookie.maxAge).toBe(600);
    const { userId, workspaceId } = await membershipOf(ADA);
    expect(
      await verifyOAuthState(
        cookie.value,
        "meta",
        target.searchParams.get("state"),
      ),
    ).toEqual({ userId, workspaceId, returnTo: "accounts" });
  });

  it.each(["editor", "viewer"] as const)(
    "refuses a %s, who may not manage accounts",
    async (role) => {
      await membershipOf(ADA);
      await setRole(role);
      const response = await start(
        await request("/api/oauth/meta/start"),
        context(),
      );
      expect(location(response)).toBe(`${ORIGIN}/accounts?error=forbidden`);
      expect(response.cookies.get(OAUTH_STATE_COOKIE)).toBeUndefined();
    },
  );

  it.each(["cross-site", "same-site"])(
    "refuses a navigation started by another site (%s)",
    async (site) => {
      const forged = new NextRequest(`${ORIGIN}/api/oauth/meta/start`, {
        headers: { "sec-fetch-site": site },
      });
      const response = await start(forged, context());
      expect(location(response)).toBe(`${ORIGIN}/accounts`);
      expect(response.cookies.get(OAUTH_STATE_COOKIE)).toBeUndefined();
    },
  );

  it.each(["same-origin", "none"])(
    "allows a navigation from the app itself (%s)",
    async (site) => {
      const own = new NextRequest(`${ORIGIN}/api/oauth/meta/start`, {
        headers: { "sec-fetch-site": site },
      });
      const response = await start(own, context());
      expect(new URL(location(response)!).origin).toBe(
        "https://provider.example",
      );
    },
  );

  it("builds the redirect URI from configuration, not the Host header", async () => {
    const forged = new NextRequest("http://evil.example/api/oauth/meta/start", {
      headers: { host: "evil.example" },
    });
    const response = await start(forged, context());
    expect(new URL(location(response)!).searchParams.get("redirect_uri")).toBe(
      `${ORIGIN}/api/oauth/meta/callback`,
    );
  });
});

describe("callback", () => {
  it("sends a signed-out visitor to sign in without connecting", async () => {
    const { state, cookieValue } = await issueState();
    const response = await callback(
      await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
        signedIn: false,
        stateCookie: cookieValue,
      }),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/login`);
    expect(fake.connect).not.toHaveBeenCalled();
  });

  it("is a 404 for a provider that does not exist", async () => {
    const response = await callback(
      await request("/api/oauth/nope/callback?code=c&state=s"),
      context("nope"),
    );
    expect(response.status).toBe(404);
  });

  it("saves the granted accounts and reports the count", async () => {
    const { state, cookieValue } = await issueState();
    const response = await callback(
      await request(`/api/oauth/meta/callback?code=the-code&state=${state}`, {
        stateCookie: cookieValue,
      }),
      context(),
    );

    expect(location(response)).toBe(`${ORIGIN}/accounts?connected=2`);
    expect(fake.connect).toHaveBeenCalledWith({
      code: "the-code",
      redirectUri: `${ORIGIN}/api/oauth/meta/callback`,
    });
    const rows = await savedRows();
    expect(rows.map((row) => row.handle).sort()).toEqual([
      "@forma",
      "Forma Studio",
    ]);
    expect(JSON.stringify(rows)).not.toContain("page-token-1");
  });

  it.each([
    ["a state that does not match the cookie", "wrong-state", true],
    ["no state cookie at all", null, false],
  ])(
    "refuses %s before doing anything",
    async (_name, forgedState, withCookie) => {
      const { state, cookieValue } = await issueState();
      const response = await callback(
        await request(
          `/api/oauth/meta/callback?code=attacker-code&state=${forgedState ?? state}`,
          { stateCookie: withCookie ? cookieValue : undefined },
        ),
        context(),
      );

      expect(location(response)).toBe(`${ORIGIN}/accounts?error=state`);
      expect(fake.connect).not.toHaveBeenCalled();
      expect(await savedRows()).toHaveLength(0);
    },
  );

  it("refuses a state another person started", async () => {
    const { state, cookieValue } = await issueState("meta", GRACE);
    const response = await callback(
      await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
        stateCookie: cookieValue,
      }),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/accounts?error=state`);
    expect(fake.connect).not.toHaveBeenCalled();
    expect(await savedRows()).toHaveLength(0);
  });

  it("refuses when the role was taken away after the start", async () => {
    const { state, cookieValue } = await issueState();
    await setRole("viewer");
    const response = await callback(
      await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
        stateCookie: cookieValue,
      }),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/accounts?error=forbidden`);
    expect(fake.connect).not.toHaveBeenCalled();
    expect(await savedRows()).toHaveLength(0);
  });

  it("refuses when the person has left the workspace since the start", async () => {
    const { state, cookieValue } = await issueState();
    await db().delete(schema.workspaceMembers);
    const response = await callback(
      await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
        stateCookie: cookieValue,
      }),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/accounts?error=forbidden`);
    expect(await savedRows()).toHaveLength(0);
  });

  it("saves to the workspace the connect started in, not the active one", async () => {
    const { state, cookieValue } = await issueState();
    const { userId, workspaceId: started } = await membershipOf(ADA);
    const other = await createWorkspace("Other");
    await db()
      .insert(schema.workspaceMembers)
      .values({ workspaceId: other, userId, role: "admin" });
    await db()
      .update(schema.users)
      .set({ activeWorkspaceId: other })
      .where(eq(schema.users.id, userId));

    await callback(
      await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
        stateCookie: cookieValue,
      }),
      context(),
    );

    const rows = await savedRows();
    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((row) => row.workspaceId))).toEqual(
      new Set([started]),
    );
  });

  it("refuses a state issued for a different provider", async () => {
    const { state, cookieValue } = await issueState("tiktok");
    const response = await callback(
      await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
        stateCookie: cookieValue,
      }),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/accounts?error=state`);
    expect(fake.connect).not.toHaveBeenCalled();
  });

  it("handles the owner pressing Cancel", async () => {
    const { state, cookieValue } = await issueState();
    const response = await callback(
      await request(
        `/api/oauth/meta/callback?error=access_denied&error_description=x&state=${state}`,
        { stateCookie: cookieValue },
      ),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/accounts?error=denied`);
    expect(fake.connect).not.toHaveBeenCalled();
    expect(await savedRows()).toHaveLength(0);
  });

  it("treats a callback carrying both an error and a code as refused", async () => {
    const { state, cookieValue } = await issueState();
    const response = await callback(
      await request(
        `/api/oauth/meta/callback?error=access_denied&code=c&state=${state}`,
        { stateCookie: cookieValue },
      ),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/accounts?error=denied`);
    expect(fake.connect).not.toHaveBeenCalled();
  });

  it("removes a previously connected Page that the new grant leaves out", async () => {
    for (const granted of [GRANTED, [GRANTED[1]]]) {
      fake.connect.mockResolvedValue(granted);
      const { state, cookieValue } = await issueState();
      await callback(
        await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
          stateCookie: cookieValue,
        }),
        context(),
      );
    }
    expect((await savedRows()).map((row) => row.handle)).toEqual(["@forma"]);
  });

  it.each(["upstream", "no_accounts"] as const)(
    "reports a provider failure (%s) and saves nothing",
    async (code) => {
      fake.connect.mockRejectedValue(new ConnectError(code));
      const { state, cookieValue } = await issueState();
      const response = await callback(
        await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
          stateCookie: cookieValue,
        }),
        context(),
      );
      expect(location(response)).toBe(`${ORIGIN}/accounts?error=${code}`);
      expect(await savedRows()).toHaveLength(0);
    },
  );

  it("keeps an unexpected error's detail out of the URL and the log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fake.connect.mockRejectedValue(new Error("boom token=page-token-1"));
    const { state, cookieValue } = await issueState();
    const response = await callback(
      await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
        stateCookie: cookieValue,
      }),
      context(),
    );

    expect(location(response)).toBe(`${ORIGIN}/accounts?error=failed`);
    expect(log.mock.calls).toEqual([["Connecting meta failed: Error"]]);
    log.mockRestore();
  });

  it("clears the state cookie whatever the outcome", async () => {
    const { state, cookieValue } = await issueState();
    const good = await callback(
      await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
        stateCookie: cookieValue,
      }),
      context(),
    );
    const bad = await callback(
      await request("/api/oauth/meta/callback?code=c&state=nope", {
        stateCookie: cookieValue,
      }),
      context(),
    );
    for (const response of [good, bad]) {
      const cleared = response.cookies.get(OAUTH_STATE_COOKIE)!;
      expect(cleared.value).toBe("");
      expect(cleared.maxAge).toBe(0);
      expect(cleared.path).toBe("/api/oauth");
    }
  });
});

describe("a connect started from the welcome tour", () => {
  it("is remembered in the state when the start says so", async () => {
    const response = await start(
      await request("/api/oauth/meta/start?from=welcome"),
      context(),
    );
    const cookie = response.cookies.get(OAUTH_STATE_COOKIE)!;
    const state = new URL(location(response)!).searchParams.get("state");
    expect(await verifyOAuthState(cookie.value, "meta", state)).toMatchObject({
      returnTo: "welcome",
    });
  });

  it("ignores any other value of from", async () => {
    const response = await start(
      await request("/api/oauth/meta/start?from=https://evil.example"),
      context(),
    );
    const cookie = response.cookies.get(OAUTH_STATE_COOKIE)!;
    const state = new URL(location(response)!).searchParams.get("state");
    expect(await verifyOAuthState(cookie.value, "meta", state)).toMatchObject({
      returnTo: "accounts",
    });
  });

  it("returns to the tour's accounts step with the count", async () => {
    const { state, cookieValue } = await issueState("meta", ADA, "welcome");
    const response = await callback(
      await request(`/api/oauth/meta/callback?code=c&state=${state}`, {
        stateCookie: cookieValue,
      }),
      context(),
    );
    expect(location(response)).toBe(
      `${ORIGIN}/welcome?step=accounts&connected=2`,
    );
  });

  it("returns to the tour with the error when the person pressed Cancel", async () => {
    const { state, cookieValue } = await issueState("meta", ADA, "welcome");
    const response = await callback(
      await request(
        `/api/oauth/meta/callback?error=access_denied&state=${state}`,
        { stateCookie: cookieValue },
      ),
      context(),
    );
    expect(location(response)).toBe(
      `${ORIGIN}/welcome?step=accounts&error=denied`,
    );
  });

  it("explains a missing provider setup on the tour, not on Accounts", async () => {
    fake.configured = false;
    const response = await start(
      await request("/api/oauth/meta/start?from=welcome"),
      context(),
    );
    expect(location(response)).toBe(
      `${ORIGIN}/welcome?step=accounts&error=not_configured`,
    );
  });

  it("falls back to Accounts when the state cannot be trusted", async () => {
    const { cookieValue } = await issueState("meta", ADA, "welcome");
    const response = await callback(
      await request("/api/oauth/meta/callback?code=c&state=forged", {
        stateCookie: cookieValue,
      }),
      context(),
    );
    expect(location(response)).toBe(`${ORIGIN}/accounts?error=state`);
  });
});
