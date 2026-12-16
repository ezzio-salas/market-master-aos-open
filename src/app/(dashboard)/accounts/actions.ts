"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { disconnectAccount } from "@/modules/accounts/service";

const accountId = z.string().uuid();

/** Deletes our copy of an account and its tokens. */
export async function disconnect(formData: FormData) {
  const session = await requirePermission(
    "accounts:manage",
    "/accounts?error=forbidden",
  );

  const id = accountId.safeParse(formData.get("accountId"));
  const removed = id.success
    ? await disconnectAccount(session.workspaceId, id.data)
    : false;

  // Say it was disconnected only if something was.
  redirect(removed ? "/accounts?disconnected=1" : "/accounts");
}
