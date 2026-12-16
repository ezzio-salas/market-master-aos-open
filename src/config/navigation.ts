/** The five numbered sections of the masthead. */
export const NAV_ITEMS = [
  { href: "/", label: "Desk", index: "01" },
  { href: "/make", label: "Make", index: "02" },
  { href: "/distribute", label: "Distribute", index: "03" },
  { href: "/signals", label: "Signals", index: "04" },
  { href: "/library", label: "Library", index: "05" },
] as const;

export type DockIcon = "desk" | "make" | "release" | "more";

/** The mobile dock. `href: null` opens the More sheet. */
export const DOCK_ITEMS: readonly {
  href: string | null;
  label: string;
  icon: DockIcon;
}[] = [
  { href: "/", label: "Desk", icon: "desk" },
  { href: "/make", label: "Make", icon: "make" },
  { href: "/distribute", label: "Release", icon: "release" },
  { href: null, label: "More", icon: "more" },
];

/** Pages reached from the More sheet and the workspace menu. */
export const MORE_ITEMS = [
  { href: "/signals", label: "Signals" },
  { href: "/library", label: "Library" },
  { href: "/accounts", label: "Accounts" },
  { href: "/settings", label: "Settings" },
] as const;

export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

const SCREEN_NAMES: Record<string, string> = {
  "/": "Broadcast desk",
  "/make": "Image workbench",
  "/distribute": "Release desk",
  "/signals": "Signals",
  "/library": "Library",
  "/accounts": "Accounts",
  "/settings": "Settings",
  "/welcome": "Welcome",
};

/**
 * The public demo: the same screens under this prefix, open without a
 * session and working on sample data only.
 */
export const DEMO_BASE = "/demo";

const under = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

/** Paths a signed-out visitor may open. Everything else needs a session. */
export function isPublicPath(pathname: string): boolean {
  return pathname === "/login" || under(pathname, DEMO_BASE);
}

/** An in-app link, moved under `base` ("" for the signed-in app). */
export function withBase(base: string, href: string): string {
  if (!base) return href;
  return href === "/" ? base : `${base}${href}`;
}

/** The screen path a pathname shows, whichever base it is served under. */
export function stripBase(pathname: string): string {
  if (!under(pathname, DEMO_BASE)) return pathname;
  return pathname.slice(DEMO_BASE.length) || "/";
}

/** The name shown in the mobile header and the footer strip. */
export function screenName(pathname: string, mode?: string | null): string {
  if (pathname === "/make" && mode === "video") return "Motion room";
  const match = Object.keys(SCREEN_NAMES)
    .filter((href) => isActive(pathname, href))
    .sort((a, b) => b.length - a.length)[0];
  return match ? SCREEN_NAMES[match] : "Market Master";
}
