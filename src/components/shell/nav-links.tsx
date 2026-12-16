"use client";

import { usePathname, useSearchParams } from "next/navigation";
import {
  isActive,
  NAV_ITEMS,
  screenName,
  stripBase,
} from "@/config/navigation";
import { AppLink } from "./app-link";

/** The five numbered sections, with a signal rule under the current one. */
export function NavLinks({
  className = "",
  signOutHref,
}: {
  className?: string;
  /** Full navigation to Auth0 logout. A plain link, not a client transition. */
  signOutHref?: string;
}) {
  const pathname = stripBase(usePathname());

  return (
    <nav aria-label="Sections" className={className}>
      <ul className="type-label flex h-full items-stretch gap-8">
        {NAV_ITEMS.map(({ href, label, index }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex">
              <AppLink
                href={href}
                aria-current={active ? "page" : undefined}
                className={`touch-target flex items-center border-b whitespace-nowrap ${
                  active
                    ? "border-signal text-ink"
                    : "text-muted hover:text-ink border-transparent"
                }`}
              >
                {index} {label}
              </AppLink>
            </li>
          );
        })}
        {signOutHref ? (
          <li className="flex">
            <a
              href={signOutHref}
              className="touch-target text-muted hover:text-ink flex items-center border-b border-transparent whitespace-nowrap"
            >
              Sign out
            </a>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}

/** The current screen's name, for the header and footer labels. */
export function ScreenName() {
  const pathname = stripBase(usePathname());
  const mode = useSearchParams().get("mode");
  return <>{screenName(pathname, mode)}</>;
}
