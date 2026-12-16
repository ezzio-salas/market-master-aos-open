import { db, schema } from "@/db";
import type { Role } from "@/modules/identity/permissions";

/** A workspace with nobody in it, as an install from before memberships has. */
export async function createWorkspace(name = "Test workspace") {
  const [row] = await db()
    .insert(schema.workspaces)
    .values({ name })
    .returning({ id: schema.workspaces.id });
  return row.id;
}

let counter = 0;

/** A person with a role in a workspace. */
export async function createMember(
  workspaceId: string,
  role: Role,
  email = `person-${++counter}@example.com`,
) {
  const [user] = await db()
    .insert(schema.users)
    .values({ auth0Sub: `auth0|${email}`, email, emailVerified: true })
    .returning({ id: schema.users.id });
  await db()
    .insert(schema.workspaceMembers)
    .values({ workspaceId, userId: user.id, role });
  return user.id;
}

/** Empties every table a test may have written to. */
export async function resetDb() {
  await db().delete(schema.workspaces);
  await db().delete(schema.users);
}
