"use client";

import { Arrow } from "@/components/ui/arrow";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  DOCK_ITEMS,
  isActive,
  MORE_ITEMS,
  stripBase,
  type DockIcon,
} from "@/config/navigation";
import { AppLink } from "./app-link";

const ICONS: Record<DockIcon, string> = {
  desk: "/icons/grid.svg",
  make: "/icons/plus.svg",
  release: "/icons/send.svg",
  more: "/icons/menu.svg",
};

function Icon({ name }: { name: DockIcon }) {
  return <Image src={ICONS[name]} alt="" width={22} height={22} unoptimized />;
}

type MobileMenu = { open: boolean; show: () => void; hide: () => void };

const MobileMenuContext = createContext<MobileMenu | null>(null);

function useMobileMenu(): MobileMenu {
  const value = useContext(MobileMenuContext);
  if (!value) throw new Error("Mobile menu used outside MobileMenuProvider.");
  return value;
}

/** Shared by the header's menu button and the dock's More item. */
export function MobileMenuProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  // Open only for the page it was opened on, so navigating closes it and it
  // stays closed on coming back.
  if (openedAt !== null && openedAt !== pathname) setOpenedAt(null);
  const value: MobileMenu = {
    open: openedAt === pathname,
    show: () => setOpenedAt(pathname),
    hide: () => setOpenedAt(null),
  };
  return (
    <MobileMenuContext.Provider value={value}>
      {children}
    </MobileMenuContext.Provider>
  );
}

export function MobileMenuButton() {
  const { open, show } = useMobileMenu();
  return (
    <button
      type="button"
      aria-label="Open menu"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={show}
      className="flex size-11 items-center justify-center"
    >
      <Icon name="more" />
    </button>
  );
}

function MoreSheet({
  children,
  signOutHref,
}: {
  children: ReactNode;
  signOutHref?: string;
}) {
  const { open, hide } = useMobileMenu();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-label="More"
      onClose={hide}
      onClick={(event) => {
        if (event.target === dialog.current) hide();
      }}
      className="border-ink bg-paper text-ink backdrop:bg-ink/40 fixed inset-x-0 top-auto bottom-0 m-0 w-full max-w-none border-t p-0"
    >
      <div className="px-5 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <p className="type-overline text-muted">More</p>
          <button
            type="button"
            onClick={hide}
            className="type-label flex h-11 items-center uppercase"
          >
            Close
          </button>
        </div>
        <ul className="border-ink border-t">
          {MORE_ITEMS.map(({ href, label }) => (
            <li key={href} className="border-rule border-b">
              <AppLink
                href={href}
                onClick={hide}
                className="type-section-compact flex h-14 items-center justify-between"
              >
                {label}
                <Arrow />
              </AppLink>
            </li>
          ))}
          {signOutHref ? (
            <li className="border-rule border-b">
              <a
                href={signOutHref}
                className="type-section-compact flex h-14 items-center justify-between"
              >
                Sign out
                <Arrow />
              </a>
            </li>
          ) : null}
        </ul>
        <div className="pt-4">{children}</div>
      </div>
    </dialog>
  );
}

/**
 * The fixed bottom navigation on mobile. `menu` is the account block. Its
 * height is `--dock-height` in globals.css: change the two together.
 */
export function MobileDock({
  menu,
  signOutHref,
}: {
  menu: ReactNode;
  signOutHref?: string;
}) {
  const pathname = stripBase(usePathname());
  const { open, show } = useMobileMenu();
  const item =
    "type-overline rounded-control flex h-[53px] flex-1 flex-col items-center justify-center gap-[5px] normal-case";

  return (
    <>
      <nav
        aria-label="Primary"
        className="bg-paper fixed inset-x-0 bottom-0 z-10 px-5 pb-[max(23px,env(safe-area-inset-bottom))] md:hidden"
      >
        <ul className="border-ink flex gap-2.5 border-t pt-2">
          {DOCK_ITEMS.map(({ href, label, icon }) => {
            if (href === null) {
              return (
                <li key={label} className="flex flex-1">
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    onClick={show}
                    className={item}
                  >
                    <Icon name={icon} />
                    {label}
                  </button>
                </li>
              );
            }
            const active = isActive(pathname, href);
            return (
              <li key={label} className="flex flex-1">
                <AppLink
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`${item} ${active ? "bg-signal" : ""}`}
                >
                  <Icon name={icon} />
                  {label}
                </AppLink>
              </li>
            );
          })}
        </ul>
      </nav>
      <MoreSheet signOutHref={signOutHref}>{menu}</MoreSheet>
    </>
  );
}
