/** Auth0 claims for a person signed in through this app's organization. */
export function claimsFor(
  email: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    sub: `auth0|${email}`,
    email,
    email_verified: true,
    org_id: "org_test",
    ...extra,
  };
}
