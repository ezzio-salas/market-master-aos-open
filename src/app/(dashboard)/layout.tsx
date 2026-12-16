import { connection } from "next/server";
import { Suspense } from "react";
import { AppLink } from "@/components/shell/app-link";
import { AppShell } from "@/components/shell/app-shell";
import { LocalStatus } from "@/components/shell/local-status";
import type { ShellInfo } from "@/components/shell/shell-info";
import { requireSession } from "@/lib/auth";
import { currentWorkspace } from "@/modules/workspace/current";

async function AccountMenu() {
  // Reading the session checks its expiry against the clock, so this block
  // is rendered per request, never prerendered.
  await connection();
  const session = await requireSession();
  return (
    <div>
      {session.name ? (
        <p className="type-label truncate">{session.name}</p>
      ) : null}
      <p className="type-caption text-muted truncate">{session.email}</p>
      <p className="type-caption text-muted mt-1 truncate">
        {session.workspaceName} /{" "}
        <span className="capitalize">{session.role}</span>
      </p>
      <AppLink
        href="/welcome"
        className="type-body-compact mt-1 flex h-11 items-center"
      >
        Welcome tour
      </AppLink>
    </div>
  );
}

async function WorkspaceName() {
  await connection();
  return (await currentWorkspace()).name;
}

async function Status() {
  await connection();
  return <LocalStatus name={(await currentWorkspace()).person} />;
}

/**
 * The frame of the signed-in app. It names the workspace and greets the
 * person; it shows no plan, credits or engines, because none of those is
 * backed by real data yet.
 */
const INFO: ShellInfo = {
  workspace: (
    <Suspense fallback={null}>
      <WorkspaceName />
    </Suspense>
  ),
  status: (
    <Suspense fallback={null}>
      <Status />
    </Suspense>
  ),
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const menu = (
    <Suspense fallback={null}>
      <AccountMenu />
    </Suspense>
  );

  return (
    <AppShell info={INFO} menu={menu} signOutHref="/auth/logout">
      {children}
    </AppShell>
  );
}
