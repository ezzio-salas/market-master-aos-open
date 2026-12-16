import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SystemFooter } from "@/components/shell/system-footer";
import { ReleaseSetup } from "@/components/workspace/release-setup";
import { listAccounts } from "@/modules/accounts/service";
import { currentWorkspace } from "@/modules/workspace/current";

export const metadata: Metadata = { title: "Release desk" };

async function Release() {
  // Read per request: this is the workspace's live connection state.
  await connection();
  const workspace = await currentWorkspace();
  return <ReleaseSetup accounts={await listAccounts(workspace.id)} />;
}

export default function Page() {
  return (
    <main className="flex flex-1 flex-col">
      <h1 className="type-display desk:text-[72px] pt-5 text-[45px] md:text-[56px]">
        Release.
      </h1>
      <p className="type-body text-muted mt-4 max-w-prose">
        Choose where a post goes and when it goes out.
      </p>
      <Suspense
        fallback={<p className="type-body text-muted mt-10">Loading…</p>}
      >
        <Release />
      </Suspense>
      <SystemFooter />
    </main>
  );
}
