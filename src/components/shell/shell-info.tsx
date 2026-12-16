"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * What the frame says about where you are: whose workspace, today's line,
 * and what is ready. The signed-in app fills it from the workspace; the demo
 * fills it from its sample campaign. A part that is left out is not drawn,
 * so the frame never shows a figure nobody supplied.
 */
export type ShellInfo = {
  workspace: ReactNode;
  /** Shown after the workspace name on tablet. */
  plan?: ReactNode;
  /** The line under the masthead on desktop: the date and a greeting. */
  status: ReactNode;
  /** Generation engines that are ready to use. */
  engines?: readonly string[];
  /** The credit balance, already worded. */
  credits?: string;
  /** Whether work on screen is saved as it changes. */
  autosaves?: boolean;
};

const ShellInfoContext = createContext<ShellInfo | null>(null);

export function ShellInfoProvider({
  info,
  children,
}: {
  info: ShellInfo;
  children: ReactNode;
}) {
  return (
    <ShellInfoContext.Provider value={info}>
      {children}
    </ShellInfoContext.Provider>
  );
}

export function useShellInfo(): ShellInfo {
  const info = useContext(ShellInfoContext);
  if (!info) throw new Error("useShellInfo must be used inside AppShell.");
  return info;
}
