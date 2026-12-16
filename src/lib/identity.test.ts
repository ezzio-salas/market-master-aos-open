import { describe, expect, it } from "vitest";
import { identityFromClaims } from "./identity";

const ORG = "org_test";
const claims = (extra: Record<string, unknown> = {}) => ({
  sub: "auth0|ada",
  email: "ada@example.com",
  email_verified: true,
  name: "Ada Lovelace",
  org_id: ORG,
  ...extra,
});

describe("identityFromClaims", () => {
  it("reads the person Auth0 signed in", () => {
    expect(identityFromClaims(claims(), ORG)).toEqual({
      sub: "auth0|ada",
      email: "ada@example.com",
      emailVerified: true,
      name: "Ada Lovelace",
    });
  });

  it("is nobody without a subject or an email", () => {
    expect(identityFromClaims(undefined, ORG)).toBeNull();
    expect(identityFromClaims(claims({ sub: undefined }), ORG)).toBeNull();
    expect(identityFromClaims(claims({ email: "  " }), ORG)).toBeNull();
  });

  it("refuses a session issued for another organization, or for none", () => {
    expect(identityFromClaims(claims({ org_id: "org_other" }), ORG)).toBeNull();
    expect(identityFromClaims(claims({ org_id: undefined }), ORG)).toBeNull();
  });

  it("treats an email as verified only when Auth0 says exactly that", () => {
    for (const value of [undefined, false, "true", 1]) {
      expect(
        identityFromClaims(claims({ email_verified: value }), ORG)
          ?.emailVerified,
      ).toBe(false);
    }
  });

  it("omits a name that only repeats the email", () => {
    expect(
      identityFromClaims(claims({ name: "ada@example.com" }), ORG)?.name,
    ).toBeNull();
    expect(identityFromClaims(claims({ name: " " }), ORG)?.name).toBeNull();
  });
});
