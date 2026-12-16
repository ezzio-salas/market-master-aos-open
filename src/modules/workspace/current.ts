import "server-only";
import { cache } from "react";
import { requireSession } from "@/lib/auth";
import { firstName } from "./status";

/** The workspace a signed-in request reads, and who is reading it. */
export type CurrentWorkspace = {
  id: string;
  name: string;
  /** What to call the signed-in person, when Auth0 gave a name. */
  person: string | null;
};

/**
 * The workspace the signed-in screens read: the one the session is working
 * in. Signed-out callers are sent to sign in.
 */
export const currentWorkspace = cache(async (): Promise<CurrentWorkspace> => {
  const session = await requireSession();
  return {
    id: session.workspaceId,
    name: session.workspaceName,
    person: firstName(session.name),
  };
});
