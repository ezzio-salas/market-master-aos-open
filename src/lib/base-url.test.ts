import { describe, expect, it } from "vitest";
import { parseEnv } from "@/env";
import { baseUrl } from "./base-url";

describe("baseUrl", () => {
  it("prefers APP_URL, without a trailing slash", () => {
    expect(
      baseUrl({
        APP_URL: "https://desk.example.com/",
        VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app",
      }),
    ).toBe("https://desk.example.com");
  });

  it("falls back to the Vercel production domain", () => {
    expect(baseUrl({ VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe(
      "https://x.vercel.app",
    );
  });

  it("falls back to localhost outside production", () => {
    expect(baseUrl({})).toBe("http://localhost:3000");
    expect(baseUrl({ NODE_ENV: "development" })).toBe("http://localhost:3000");
  });

  it("refuses to guess in production", () => {
    expect(() => baseUrl({ NODE_ENV: "production" })).toThrow(/APP_URL/);
  });

  it("keeps only the origin of APP_URL and rejects other schemes", () => {
    expect(baseUrl({ APP_URL: "https://desk.example.com/some/path?x=1" })).toBe(
      "https://desk.example.com",
    );
    expect(() => baseUrl({ APP_URL: "javascript:alert(1)" })).toThrow();
    expect(() => baseUrl({ APP_URL: "not a url" })).toThrow();
  });

  it("is never taken from a non-URL APP_URL", () => {
    const parsed = parseEnv({ ...process.env, APP_URL: "desk.example.com" });
    expect(parsed.success).toBe(false);
  });
});
