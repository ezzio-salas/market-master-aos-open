import { afterEach, describe, expect, it, vi } from "vitest";
import { createOAuthState, verifyOAuthState } from "./oauth-state";

const BINDING = {
  userId: "5b0e2f0c-0000-4000-8000-000000000001",
  workspaceId: "5b0e2f0c-0000-4000-8000-000000000002",
};

afterEach(() => {
  vi.useRealTimers();
});

describe("OAuth state", () => {
  it("accepts the state it issued, for the same provider", async () => {
    const { state, cookieValue } = await createOAuthState("meta", BINDING);
    expect(await verifyOAuthState(cookieValue, "meta", state)).toEqual({
      ...BINDING,
      returnTo: "accounts",
    });
  });

  it("remembers that the connect was started from the welcome tour", async () => {
    const { state, cookieValue } = await createOAuthState("meta", {
      ...BINDING,
      returnTo: "welcome",
    });
    expect(await verifyOAuthState(cookieValue, "meta", state)).toEqual({
      ...BINDING,
      returnTo: "welcome",
    });
  });

  it("issues a different state every time", async () => {
    const a = await createOAuthState("meta", BINDING);
    const b = await createOAuthState("meta", BINDING);
    expect(a.state).not.toBe(b.state);
    expect(await verifyOAuthState(a.cookieValue, "meta", b.state)).toBeNull();
  });

  it("refuses a state issued for another provider", async () => {
    const { state, cookieValue } = await createOAuthState("meta", BINDING);
    expect(await verifyOAuthState(cookieValue, "tiktok", state)).toBeNull();
  });

  it("refuses when the cookie or the state is missing", async () => {
    const { state, cookieValue } = await createOAuthState("meta", BINDING);
    expect(await verifyOAuthState(undefined, "meta", state)).toBeNull();
    expect(await verifyOAuthState(cookieValue, "meta", null)).toBeNull();
    expect(await verifyOAuthState(cookieValue, "meta", "")).toBeNull();
  });

  it("expires after ten minutes", async () => {
    vi.useFakeTimers({ now: new Date("2026-11-29T12:00:00Z") });
    const { state, cookieValue } = await createOAuthState("meta", BINDING);

    vi.setSystemTime(new Date("2026-11-29T12:09:00Z"));
    expect(await verifyOAuthState(cookieValue, "meta", state)).toEqual({
      ...BINDING,
      returnTo: "accounts",
    });

    vi.setSystemTime(new Date("2026-11-29T12:12:00Z"));
    expect(await verifyOAuthState(cookieValue, "meta", state)).toBeNull();
  });

  it("refuses a tampered or forged cookie", async () => {
    const { state, cookieValue } = await createOAuthState("meta", BINDING);
    const tampered = cookieValue.slice(0, -6) + "AAAAAA";
    expect(await verifyOAuthState(tampered, "meta", state)).toBeNull();
    expect(await verifyOAuthState("not-a-seal", "meta", state)).toBeNull();
  });
});
