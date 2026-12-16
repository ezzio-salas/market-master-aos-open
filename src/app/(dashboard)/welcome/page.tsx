import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SystemFooter } from "@/components/shell/system-footer";
import { WelcomeScreen } from "@/components/welcome/welcome-screen";
import { listAiProviders } from "@/integrations/ai/registry";
import { listConnectProviders } from "@/integrations/social/connect/registry";
import { requireSession } from "@/lib/auth";
import { noticeFor } from "@/modules/accounts/messages";
import { listAccounts } from "@/modules/accounts/service";
import { can } from "@/modules/identity/permissions";
import { parseStep, workspaceNotice } from "@/modules/welcome/steps";
import { firstName } from "@/modules/workspace/status";

export const metadata: Metadata = { title: "Welcome" };

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

async function Welcome({
  searchParams,
}: Pick<PageProps<"/welcome">, "searchParams">) {
  // Read per request: the steps show the workspace's live state.
  await connection();
  const session = await requireSession();
  const query = await searchParams;
  const step = parseStep(query.step);

  return (
    <WelcomeScreen
      step={step}
      person={firstName(session.name)}
      workspaceName={session.workspaceName}
      canRename={can(session.role, "workspace:manage")}
      canConnect={can(session.role, "accounts:manage")}
      providers={listConnectProviders().map((provider) => ({
        id: provider.id,
        name: provider.name,
        networks: provider.networks,
        configured: provider.isConfigured(),
      }))}
      accounts={await listAccounts(session.workspaceId)}
      generation={listAiProviders().map(({ id, name, supports }) => ({
        id,
        name,
        supports,
      }))}
      connectNotice={
        step === "accounts"
          ? noticeFor({
              connected: first(query.connected),
              error: first(query.error),
            })
          : null
      }
      workspaceError={
        step === "workspace" ? workspaceNotice(first(query.error)) : null
      }
    />
  );
}

export default function Page({ searchParams }: PageProps<"/welcome">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense
        fallback={<p className="type-body text-muted mt-10">Loading…</p>}
      >
        <Welcome searchParams={searchParams} />
      </Suspense>
      <SystemFooter />
    </main>
  );
}
