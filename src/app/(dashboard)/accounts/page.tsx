import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountsScreen } from "@/components/accounts/accounts-screen";
import { SystemFooter } from "@/components/shell/system-footer";
import { listConnectProviders } from "@/integrations/social/connect/registry";
import { requireSession } from "@/lib/auth";
import { noticeFor } from "@/modules/accounts/messages";
import { listAccounts } from "@/modules/accounts/service";
import { can } from "@/modules/identity/permissions";

export const metadata: Metadata = { title: "Accounts" };

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

async function Accounts({
  searchParams,
}: Pick<PageProps<"/accounts">, "searchParams">) {
  // Read per request: this is the workspace's live connection state.
  await connection();
  const session = await requireSession();

  const query = await searchParams;

  return (
    <AccountsScreen
      providers={listConnectProviders().map((provider) => ({
        id: provider.id,
        name: provider.name,
        networks: provider.networks,
        configured: provider.isConfigured(),
      }))}
      accounts={await listAccounts(session.workspaceId)}
      canManage={can(session.role, "accounts:manage")}
      notice={noticeFor({
        connected: first(query.connected),
        disconnected: first(query.disconnected),
        error: first(query.error),
      })}
    />
  );
}

export default function Page({ searchParams }: PageProps<"/accounts">) {
  return (
    <main className="flex flex-1 flex-col">
      <h1 className="type-display desk:text-[72px] pt-5 text-[45px] md:text-[56px]">
        Accounts.
      </h1>
      <p className="type-body text-muted mt-4 max-w-prose">
        The social accounts this workspace can post to. Access tokens are
        encrypted before they are stored and are never shown.
      </p>
      <Suspense
        fallback={<p className="type-body text-muted mt-10">Loading…</p>}
      >
        <Accounts searchParams={searchParams} />
      </Suspense>
      <SystemFooter />
    </main>
  );
}
