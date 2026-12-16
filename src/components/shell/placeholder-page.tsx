import { Arrow } from "@/components/ui/arrow";
import { AppLink } from "./app-link";
import { SystemFooter } from "./system-footer";

/**
 * Stand-in for a screen until its Figma design is built. In the public demo
 * (`outsideDemo`) it says the screen is outside the demo and points back.
 */
export function PlaceholderPage({
  title,
  purpose,
  outsideDemo = false,
}: {
  title: string;
  purpose: string;
  outsideDemo?: boolean;
}) {
  return (
    <main className="flex flex-1 flex-col">
      <h1 className="type-display desk:text-[72px] pt-5 text-[45px] md:text-[56px]">
        {title}.
      </h1>
      <p className="type-body text-muted mt-4 max-w-prose">{purpose}</p>
      <div className="border-ink mt-10 mb-10 border-t pt-4">
        <p className="type-overline text-review">
          {outsideDemo ? "Not in the demo" : "Design pending"}
        </p>
        <p className="type-body text-muted mt-2 max-w-prose">
          {outsideDemo
            ? `The demo follows one campaign from the desk to a scheduled release. ${title} is outside that journey.`
            : "This screen has not been designed yet."}
        </p>
        {outsideDemo && (
          <AppLink
            href="/"
            className="type-label mt-2 inline-flex h-11 items-center gap-3"
          >
            Back to the desk <Arrow />
          </AppLink>
        )}
      </div>
      <SystemFooter />
    </main>
  );
}
