import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  user: null as Record<string, unknown> | null,
}));

vi.mock("@/lib/auth0", () => ({
  getAuth0: () => ({
    middleware: async () => {
      const response = NextResponse.next();
      response.headers.set("x-auth0-middleware", "1");
      return response;
    },
    getSession: async () => (auth.user ? { user: auth.user } : null),
  }),
}));

import { claimsFor } from "@/test/auth0";
import { config, proxy } from "./proxy";

const visit = (path: string) =>
  proxy(new NextRequest(`http://localhost${path}`));

const redirect = (response: Response) => {
  const location = response.headers.get("location");
  return location ? new URL(location).pathname : null;
};

beforeEach(() => {
  auth.user = null;
});

describe("proxy", () => {
  it("lets a signed-out visitor into the demo and the login page", async () => {
    for (const path of ["/demo", "/demo/make", "/demo/distribute", "/login"]) {
      const response = await visit(path);
      expect(redirect(response)).toBeNull();
      expect(response.headers.get("x-auth0-middleware")).toBe("1");
    }
  });

  it("still sends a signed-out visitor to sign in everywhere else", async () => {
    for (const path of [
      "/",
      "/make",
      "/distribute",
      "/accounts",
      "/demonstration",
    ]) {
      expect(redirect(await visit(path))).toBe("/login");
    }
  });

  it("leaves Auth0's own routes to the SDK", async () => {
    const response = await visit("/auth/login");
    expect(redirect(response)).toBeNull();
    expect(response.headers.get("x-auth0-middleware")).toBe("1");
  });

  it("keeps the demo open to a signed-in visitor and sends them off login", async () => {
    auth.user = claimsFor("ada@example.com", { name: "Ada Lovelace" });
    expect(redirect(await visit("/demo"))).toBeNull();
    expect(redirect(await visit("/login"))).toBe("/");
  });

  it("treats a session with no email as signed out", async () => {
    auth.user = claimsFor("ada@example.com", { email: undefined });
    expect(redirect(await visit("/"))).toBe("/login");
  });

  it("treats a session for another organization as signed out", async () => {
    auth.user = claimsFor("ada@example.com", { org_id: "org_other" });
    expect(redirect(await visit("/"))).toBe("/login");
    // Not bounced back to the app: the login page is where they can fix it.
    expect(redirect(await visit("/login"))).toBeNull();
  });
});

describe("proxy matcher", () => {
  const runsOn = (path: string) =>
    config.matcher.some((pattern) => new RegExp(`^${pattern}$`).test(path));

  it("leaves the files a signed-out page needs alone", () => {
    for (const path of [
      "/_next/image",
      "/_next/static/media/room.jpg",
      "/icons/grid.svg",
      "/brand/aos-mark.png",
      "/favicon.ico",
      "/api/health",
    ]) {
      expect(runsOn(path)).toBe(false);
    }
  });

  it("runs on every page, including Auth0 and ones that only look like a skipped prefix", () => {
    for (const path of [
      "/",
      "/make",
      "/demo",
      "/auth/login",
      "/api-keys",
      "/icons",
      "/iconset",
      "/brand",
      "/branding",
    ]) {
      expect(runsOn(path)).toBe(true);
    }
  });
});
