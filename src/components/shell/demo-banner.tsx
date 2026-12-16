import Link from "next/link";
import { Arrow } from "@/components/ui/arrow";

/** The strip that keeps the public demo honest about what it is. */
export function DemoBanner() {
  return (
    <aside aria-label="About this demo" className="bg-ink text-paper">
      <div className="max-w-frame gutter type-caption mx-auto flex min-h-11 items-center justify-between gap-4 py-2">
        <p>
          <span className="type-overline text-signal mr-3">Demo</span>
          <span className="md:hidden">
            Sample campaign. Nothing is generated or published.
          </span>
          <span className="hidden md:inline">
            A sample campaign for a fictional studio. Nothing here is generated,
            published or charged.
          </span>
        </p>
        <Link
          href="/login"
          className="focus-ring-paper type-overline flex h-11 shrink-0 items-center gap-2"
        >
          Sign in <Arrow />
        </Link>
      </div>
    </aside>
  );
}

/** The account block of the demo's menus: there is no account. */
export function DemoMenu() {
  return (
    <div>
      <p className="type-caption text-muted">
        You are in the demo. Changes stay in this browser.
      </p>
      <Link
        href="/login"
        className="type-label mt-1 flex h-11 items-center gap-2 uppercase underline underline-offset-4"
      >
        Sign in <Arrow />
      </Link>
    </div>
  );
}
