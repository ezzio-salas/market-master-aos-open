import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SystemFooter } from "@/components/shell/system-footer";
import { DeskLead, DeskSections } from "@/components/workspace/workspace-desk";
import { listAccounts } from "@/modules/accounts/service";
import { listQueue } from "@/modules/publishing/queue";
import { requireWelcomed } from "@/modules/welcome/gate";
import { currentWorkspace } from "@/modules/workspace/current";

export const metadata: Metadata = { title: "Broadcast desk" };

async function Desk() {
  // Read per request: this is the workspace's live state.
  await connection();
  // A first sign-in lands here; the tour takes it from there.
  await requireWelcomed();
  const workspace = await currentWorkspace();
  const [accounts, queue] = await Promise.all([
    listAccounts(workspace.id),
    listQueue(workspace.id),
  ]);

  return (
    <>
      <DeskLead connected={accounts.length > 0} />
      <DeskSections accounts={accounts} queue={queue} />
    </>
  );
}

export default function Page() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<div className="flex-1" />}>
        <Desk />
      </Suspense>
      <div className="mt-auto pt-9">
        <SystemFooter />
      </div>
    </main>
  );
}
