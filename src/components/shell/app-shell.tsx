import type { ReactNode } from "react";
import { RouteBaseProvider } from "./app-link";
import { Masthead } from "./masthead";
import { MobileDock, MobileMenuProvider } from "./mobile-dock";
import { PreviewNoteProvider } from "./preview-note";
import { ShellInfoProvider, type ShellInfo } from "./shell-info";

/**
 * The frame around every screen: masthead, content and the mobile dock. The
 * signed-in app and the public demo each mount one, on their own base path
 * and with their own `info`. The frame holds no data of its own.
 */
export function AppShell({
  base = "",
  info,
  banner,
  menu,
  signOutHref,
  children,
}: {
  base?: string;
  /** Whose workspace this is, and what the status line and footer say. */
  info: ShellInfo;
  /** A strip above the masthead. The demo uses it to say it is a demo. */
  banner?: ReactNode;
  /** The account block for the workspace menu and the More sheet. */
  menu: ReactNode;
  /** When set, the section row includes Sign out. The demo leaves this off. */
  signOutHref?: string;
  children: ReactNode;
}) {
  return (
    <RouteBaseProvider base={base}>
      <ShellInfoProvider info={info}>
        <PreviewNoteProvider>
          <MobileMenuProvider>
            <a
              href="#content"
              className="bg-ink text-paper type-button rounded-control focus-ring-paper fixed top-2 left-2 z-30 -translate-y-24 px-4 py-3 focus:translate-y-0"
            >
              Skip to content
            </a>
            <div className="flex min-h-screen flex-col">
              {banner}
              <div className="max-w-frame mx-auto flex w-full flex-1 flex-col">
                <Masthead info={info} menu={menu} signOutHref={signOutHref} />
                <div
                  id="content"
                  tabIndex={-1}
                  className="gutter flex flex-1 flex-col pb-(--dock-height) outline-none md:pb-0"
                >
                  {children}
                </div>
              </div>
            </div>
            <MobileDock menu={menu} signOutHref={signOutHref} />
          </MobileMenuProvider>
        </PreviewNoteProvider>
      </ShellInfoProvider>
    </RouteBaseProvider>
  );
}
