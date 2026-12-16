"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission, requireSession } from "@/lib/auth";
import { completeWelcome } from "@/modules/identity/service";
import { WORKSPACE_NAME_MAX } from "@/modules/welcome/steps";
import { renameWorkspace } from "@/modules/workspace/service";

const workspaceName = z.string().trim().min(1).max(WORKSPACE_NAME_MAX);

/** Finishing and skipping are the same thing: the tour is not shown again. */
export async function finishWelcome() {
  const session = await requireSession();
  await completeWelcome(session.userId);
  redirect("/");
}

/** Saves the workspace name from the tour and moves on to accounts. */
export async function saveWorkspaceName(formData: FormData) {
  const session = await requirePermission(
    "workspace:manage",
    "/welcome?step=workspace&error=forbidden",
  );

  const name = workspaceName.safeParse(formData.get("name"));
  if (!name.success) redirect("/welcome?step=workspace&error=name");

  await renameWorkspace(session.workspaceId, name.data);
  redirect("/welcome?step=accounts");
}
