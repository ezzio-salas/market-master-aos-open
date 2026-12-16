/**
 * Who Auth0 says is signed in. No database and no `server-only`: the proxy
 * and the server both decide "signed in" with this one function, so they can
 * never disagree and bounce a visitor between `/login` and the app.
 */
export type Identity = {
  /** Auth0's id for the person. Unlike an email, it never changes. */
  sub: string;
  email: string;
  /** True only when Auth0 has confirmed the address belongs to them. */
  emailVerified: boolean;
  name: string | null;
};

type Claims = {
  sub?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  org_id?: unknown;
};

const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

/**
 * The signed-in person, or null. A session is only accepted when it was
 * issued for this app's organization: the login route lets a visitor ask
 * Auth0 for a different one, and the tenant is shared.
 */
export function identityFromClaims(
  user: Claims | null | undefined,
  organization: string,
): Identity | null {
  const sub = text(user?.sub);
  const email = text(user?.email);
  if (!sub || !email || user?.org_id !== organization) return null;
  const name = text(user?.name);
  return {
    sub,
    email,
    emailVerified: user?.email_verified === true,
    name: name && name !== email ? name : null,
  };
}
