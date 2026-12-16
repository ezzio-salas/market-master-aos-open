"use client";

import { Arrow } from "@/components/ui/arrow";
import { usePathname } from "next/navigation";
import { MORE_ITEMS } from "@/config/navigation";
import { AppLink } from "./app-link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

const MENU_ITEMS = MORE_ITEMS.filter(
  ({ href }) => href === "/accounts" || href === "/settings",
);

/**
 * The workspace name in the masthead. Opens a small panel with Accounts,
 * Settings and the signed-in account, which the server renders and passes in.
 * Sign out lives with the section controls, not in this panel.
 */
export function WorkspaceMenu({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) {
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // Navigating away closes the panel, and it stays closed on coming back.
  if (openedAt !== null && openedAt !== pathname) setOpenedAt(null);
  const visible = openedAt === pathname;

  useEffect(() => {
    if (!visible) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpenedAt(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenedAt(null);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [visible]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        // Tabbing past the last item leaves the panel: close it rather than
        // leave it open over the page with focus somewhere else.
        const next = event.relatedTarget;
        if (next instanceof Node && !event.currentTarget.contains(next)) {
          setOpenedAt(null);
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={visible}
        aria-controls={panelId}
        onClick={() => setOpenedAt(visible ? null : pathname)}
        className="flex h-11 items-center gap-3 whitespace-nowrap uppercase"
      >
        {label}
        <Arrow />
      </button>
      {visible && (
        <div
          id={panelId}
          className="border-ink bg-sheet absolute top-full right-0 z-20 w-64 border p-4"
        >
          {MENU_ITEMS.map(({ href, label }) => (
            <AppLink
              key={href}
              href={href}
              className="type-body-compact flex h-11 items-center"
            >
              {label}
            </AppLink>
          ))}
          <div className="border-rule mt-2 border-t pt-3">{children}</div>
        </div>
      )}
    </div>
  );
}
