import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

/** Renames one workspace. The caller has already checked the role. */
export async function renameWorkspace(
  workspaceId: string,
  name: string,
): Promise<void> {
  await db()
    .update(schema.workspaces)
    .set({ name })
    .where(eq(schema.workspaces.id, workspaceId));
}
