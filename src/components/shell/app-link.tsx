"use client";

import Link from "next/link";
import {
  createContext,
  useContext,
  type ComponentProps,
  type ReactNode,
} from "react";
import { withBase } from "@/config/navigation";

const RouteBaseContext = createContext("");

/**
 * Where this copy of the screens is served: "" for the signed-in app,
 * "/demo" for the public demo. In-app links follow it.
 */
export function RouteBaseProvider({
  base,
  children,
}: {
  base: string;
  children: ReactNode;
}) {
  return (
    <RouteBaseContext.Provider value={base}>
      {children}
    </RouteBaseContext.Provider>
  );
}

export function useRouteBase(): string {
  return useContext(RouteBaseContext);
}

/** A link to another screen, kept inside whichever copy it is rendered in. */
export function AppLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={withBase(useRouteBase(), href)} {...props} />;
}
