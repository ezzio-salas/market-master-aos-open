import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/env";
import type { Identity } from "@/lib/identity";
import type { Role } from "./permissions";

const { users, workspaces, workspaceMembers } = schema;

/** A person's place in the workspace they are working in. */
export type Membership = {
  userId: string;
  workspaceId: string;
  workspaceName: string;
  role: Role;
  /** Whether the person has finished or skipped the welcome tour. */
  welcomed: boolean;
};

type Reader = Pick<ReturnType<typeof db>, "select">;
type Writer = Pick<ReturnType<typeof db>, "insert" | "update">;

/**
 * The person's active workspace and their role in it, in one query. The
 * active workspace is the one they last chose while they are still a member
 * of it, otherwise the membership they have held longest.
 */
async function readMembership(reader: Reader, sub: string) {
  const [row] = await reader
    .select({
      userId: users.id,
      email: users.email,
      emailVerified: users.emailVerified,
      name: users.name,
      welcomedAt: users.welcomedAt,
      workspaceId: workspaceMembers.workspaceId,
      workspaceName: workspaces.name,
      role: workspaceMembers.role,
    })
    .from(users)
    .innerJoin(workspaceMembers, eq(workspaceMembers.userId, users.id))
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(eq(users.auth0Sub, sub))
    .orderBy(
      desc(
        sql`${workspaceMembers.workspaceId} is not distinct from ${users.activeWorkspaceId}`,
      ),
      asc(workspaceMembers.createdAt),
    )
    .limit(1);
  return row;
}

const sameEmail = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Whether this person may take over a workspace that has no members. Only an
 * install from before memberships has one, and only the address named in
 * `OWNER_EMAIL` may claim it, once Auth0 has verified that address.
 */
function mayClaim(identity: Identity): boolean {
  const owner = env().OWNER_EMAIL;
  return Boolean(
    owner && identity.emailVerified && sameEmail(owner, identity.email),
  );
}

/**
 * Makes the person owner of every workspace nobody belongs to, and moves them
 * into the oldest. Returns whether there was one. The workspace keeps its id,
 * which its stored account tokens are bound to.
 */
async function claimOwnerless(writer: Writer, userId: string) {
  const claimed = await writer
    .insert(workspaceMembers)
    .select(
      db()
        .select({
          id: sql<string>`gen_random_uuid()`.as("id"),
          workspaceId: workspaces.id,
          userId: sql<string>`${userId}::uuid`.as("user_id"),
          role: sql<Role>`'owner'::member_role`.as("role"),
          createdAt: sql<Date>`now()`.as("created_at"),
        })
        .from(workspaces)
        .where(
          sql`not exists (select 1 from ${workspaceMembers} where ${workspaceMembers.workspaceId} = ${workspaces.id})`,
        )
        .orderBy(asc(workspaces.createdAt)),
    )
    .onConflictDoNothing()
    .returning({ workspaceId: workspaceMembers.workspaceId });
  if (claimed.length === 0) return false;
  await writer
    .update(users)
    .set({ activeWorkspaceId: claimed[0].workspaceId })
    .where(eq(users.id, userId));
  return true;
}

function workspaceNameFor(identity: Identity): string {
  const who = identity.name ?? identity.email.split("@")[0];
  return `${who}'s workspace`;
}

/**
 * First sign-in: the person's row, and a workspace they own. The upsert takes
 * a lock on their row, so a second first request waits for this one and then
 * finds the membership instead of creating another workspace.
 */
async function provision(identity: Identity): Promise<void> {
  await db().transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        auth0Sub: identity.sub,
        email: identity.email,
        emailVerified: identity.emailVerified,
        name: identity.name,
      })
      .onConflictDoUpdate({
        target: users.auth0Sub,
        set: {
          email: identity.email,
          emailVerified: identity.emailVerified,
          name: identity.name,
        },
      })
      .returning({ id: users.id });

    if (mayClaim(identity) && (await claimOwnerless(tx, user.id))) return;

    const [member] = await tx
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(eq(workspaceMembers.userId, user.id))
      .limit(1);
    if (member) return;

    const [workspace] = await tx
      .insert(workspaces)
      .values({ name: workspaceNameFor(identity) })
      .returning({ id: workspaces.id });
    await tx
      .insert(workspaceMembers)
      .values({ workspaceId: workspace.id, userId: user.id, role: "owner" });
    await tx
      .update(users)
      .set({ activeWorkspaceId: workspace.id })
      .where(eq(users.id, user.id));
  });
}

/**
 * Where a signed-in person is working and what they may do there. The role
 * is read from the database on every request, never from the cookie, so a
 * change takes effect at once.
 */
export async function resolveMembership(
  identity: Identity,
): Promise<Membership> {
  let found = await readMembership(db(), identity.sub);

  if (!found) {
    await provision(identity);
    found = await readMembership(db(), identity.sub);
    if (!found) throw new Error("Provisioning left the person no workspace");
  } else {
    if (
      found.email !== identity.email ||
      found.emailVerified !== identity.emailVerified ||
      found.name !== identity.name
    ) {
      await db()
        .update(users)
        .set({
          email: identity.email,
          emailVerified: identity.emailVerified,
          name: identity.name,
        })
        .where(eq(users.id, found.userId));
    }
    // Setting `OWNER_EMAIL` late still works: the owner picks the old
    // workspace up on their next request instead of losing it for good.
    if (mayClaim(identity) && (await claimOwnerless(db(), found.userId))) {
      found = (await readMembership(db(), identity.sub)) ?? found;
    }
  }

  return {
    userId: found.userId,
    workspaceId: found.workspaceId,
    workspaceName: found.workspaceName,
    role: found.role,
    welcomed: found.welcomedAt !== null,
  };
}

/**
 * Records that the person finished or skipped the welcome tour. The first
 * time is kept: doing it again changes nothing.
 */
export async function completeWelcome(userId: string): Promise<void> {
  await db()
    .update(users)
    .set({ welcomedAt: new Date() })
    .where(and(eq(users.id, userId), isNull(users.welcomedAt)));
}

/** The person's role in one workspace, or null when they are not in it. */
export async function roleIn(
  userId: string,
  workspaceId: string,
): Promise<Role | null> {
  const [row] = await db()
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.userId, userId),
        eq(workspaceMembers.workspaceId, workspaceId),
      ),
    )
    .limit(1);
  return row?.role ?? null;
}
