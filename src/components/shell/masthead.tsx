import { Suspense, type ReactNode } from "react";
import { AppLink } from "./app-link";
import { MobileMenuButton } from "./mobile-dock";
import { NavLinks, ScreenName } from "./nav-links";
import type { ShellInfo } from "./shell-info";
import { WorkspaceMenu } from "./workspace-menu";

function Mark() {
  return (
    <AppLink
      href="/"
      aria-label="AOS, go to the desk"
      className="bg-signal type-display touch-target desk:h-[50px] desk:text-[44px] flex h-[37px] shrink-0 items-center px-[5px] text-[31px] md:h-12 md:px-[7px] md:text-[42px]"
    >
      AOS
    </AppLink>
  );
}

/**
 * The header. One row with navigation on desktop, navigation on its own row
 * on tablet, and a compact bar with a menu button on mobile (where the dock
 * carries navigation). `menu` is the account block for the workspace menu;
 * `info` is whose workspace this is and what the status line says.
 */
export function Masthead({
  info,
  menu,
  signOutHref,
}: {
  info: ShellInfo;
  menu: ReactNode;
  signOutHref?: string;
}) {
  const screen = (
    <Suspense fallback={null}>
      <ScreenName />
    </Suspense>
  );

  return (
    <header className="gutter">
      <div className="desk:h-[87px] desk:grid desk:grid-cols-[423px_1fr_auto] flex h-[55px] items-center pt-1 md:h-[83px] md:pt-0">
        <div className="desk:gap-4 flex items-center gap-[15px] md:gap-4">
          <Mark />
          <p className="type-overline">
            <span className="md:hidden">{info.workspace}</span>
            <span className="hidden md:inline">Market Master</span>
            <br />
            <span className="text-muted desk:hidden md:text-ink">{screen}</span>
            <span className="desk:inline hidden">Social operating system</span>
          </p>
        </div>

        <Suspense fallback={<div className="desk:block hidden" />}>
          <NavLinks
            signOutHref={signOutHref}
            className="desk:block hidden h-[50px] self-end pb-3"
          />
        </Suspense>

        <div className="ml-auto md:hidden">
          <Suspense fallback={<div className="size-11" />}>
            <MobileMenuButton />
          </Suspense>
        </div>
        <div className="desk:type-label type-caption desk:w-[184px] ml-auto hidden md:block">
          <Suspense fallback={null}>
            <WorkspaceMenu
              label={
                <>
                  {info.workspace}
                  {info.plan && (
                    <span className="desk:hidden"> / {info.plan}</span>
                  )}
                </>
              }
            >
              {menu}
            </WorkspaceMenu>
          </Suspense>
        </div>
      </div>

      <div className="border-ink border-t" />

      <Suspense fallback={<div className="desk:hidden hidden h-11 md:block" />}>
        <NavLinks
          signOutHref={signOutHref}
          className="desk:hidden hidden h-11 pt-1.5 md:block"
        />
      </Suspense>

      <div className="type-caption text-muted desk:flex hidden h-11 items-center justify-between uppercase">
        <p className="whitespace-pre">{info.status}</p>
        {info.engines && (
          <div className="type-overline flex">
            <p className="w-[288px] whitespace-pre">
              {info.engines.join("  /  ")}
            </p>
            <p className="w-[170px]">All systems ready</p>
          </div>
        )}
      </div>
    </header>
  );
}
