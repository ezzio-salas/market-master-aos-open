import "server-only";
import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { cache } from "react";
import { env } from "@/env";
import { can, type Permission } from "@/modules/identity/permissions";
import { resolveMembership, type Membership } from "@/modules/identity/service";
import { getAuth0 } from "./auth0";
import { identityFromClaims } from "./identity";

/**
 * Who is signed in, which workspace they are working in, and their role
 * there. Only the person comes from the Auth0 cookie; the workspace and role
 * are read from the database each time.
 */
export type Session = Membership & { email: string; name: string | null };

async function sessionFor(user: unknown): Promise<Session | null> {
  const identity = identityFromClaims(
    user as Parameters<typeof identityFromClaims>[0],
    env().AUTH0_ORGANIZATION,
  );
  if (!identity) return null;
  const membership = await resolveMembership(identity);
  return { ...membership, email: identity.email, name: identity.name };
}

/** Resolved once per render, however many components ask. */
export const getSession = cache(async (): Promise<Session | null> => {
  const session = await getAuth0().getSession();
  return sessionFor(session?.user);
});

/** Session read from a route request. API routes are outside the proxy. */
export async function getRequestSession(
  request: NextRequest,
): Promise<Session | null> {
  const session = await getAuth0().getSession(request);
  return sessionFor(session?.user);
}

/**
 * Call at the top of every server action and data read. The proxy already
 * redirects signed-out visitors, but it is not the security boundary.
 */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/**
 * `requireSession`, plus the role must allow `permission`. A role that does
 * not is sent to `deniedTo`, a path of ours carrying a fixed error code.
 */
export async function requirePermission(
  permission: Permission,
  deniedTo: string,
): Promise<Session> {
  const session = await requireSession();
  if (!can(session.role, permission)) redirect(deniedTo);
  return session;
}
