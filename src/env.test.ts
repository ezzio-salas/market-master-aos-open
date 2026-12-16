import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const valid = {
  DATABASE_URL: "postgres://localhost/test",
  SESSION_SECRET: "k3Jq9ZxW2mVb7TnR5pLs8YdF1hGc4AuE",
  TOKEN_ENCRYPTION_KEY: "not-checked-here",
  CRON_SECRET: "Qw7Lm2Zx9Rt4Vb6N",
  AUTH0_SECRET: "0123456789abcdef0123456789abcdef",
  AUTH0_DOMAIN: "tenant.us.auth0.com",
  AUTH0_CLIENT_ID: "client-id",
  AUTH0_CLIENT_SECRET: "client-secret-value",
  AUTH0_ORGANIZATION: "org_test",
};

const failingKeys = (overrides: Record<string, string>) => {
  const parsed = parseEnv({ ...valid, ...overrides });
  return parsed.success
    ? []
    : parsed.error.issues.map((issue) => issue.path[0]);
};

describe("environment validation", () => {
  it("accepts generated values", () => {
    expect(failingKeys({})).toEqual([]);
  });

  it("takes an owner email only when it is one", () => {
    expect(failingKeys({ OWNER_EMAIL: "owner@example.com" })).toEqual([]);
    expect(failingKeys({ OWNER_EMAIL: "" })).toEqual([]);
    expect(failingKeys({ OWNER_EMAIL: "the owner" })).toEqual(["OWNER_EMAIL"]);
  });

  it("treats an empty value as missing", () => {
    expect(failingKeys({ CRON_SECRET: "" })).toEqual(["CRON_SECRET"]);
  });

  it("rejects placeholder secrets however long they are", () => {
    expect(
      failingKeys({
        SESSION_SECRET: "replace-me-with-at-least-32-characters",
        CRON_SECRET: "replace-me-replace-me",
        AUTH0_SECRET: "replace-me-with-at-least-32-characters",
        AUTH0_CLIENT_SECRET: "replace-me-client-secret",
      }),
    ).toEqual([
      "SESSION_SECRET",
      "CRON_SECRET",
      "AUTH0_SECRET",
      "AUTH0_CLIENT_SECRET",
    ]);
  });

  it("rejects a short cron secret", () => {
    expect(failingKeys({ CRON_SECRET: "short" })).toEqual(["CRON_SECRET"]);
  });

  it("rejects an Auth0 domain that includes a scheme", () => {
    expect(
      failingKeys({ AUTH0_DOMAIN: "https://tenant.us.auth0.com" }),
    ).toEqual(["AUTH0_DOMAIN"]);
  });
});
