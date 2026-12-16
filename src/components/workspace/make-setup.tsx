import { AppLink } from "@/components/shell/app-link";
import { Arrow } from "@/components/ui/arrow";
import { Note, Section } from "./setup-state";

export type GenerationProvider = {
  id: string;
  name: string;
  /** What it would make: "image", "video". */
  supports: readonly string[];
};

/**
 * Make, before generation is connected: which providers exist and that none
 * is in use yet. No sample brief, image or film is shown in its place.
 */
export function MakeSetup({ providers }: { providers: GenerationProvider[] }) {
  return (
    <div className="mt-10">
      <Section
        id="generation-heading"
        status="Not connected"
        tone="review"
        title="Generation"
      >
        <Note>
          Image and film generation are not connected to this workspace yet, so
          there is nothing to make here.
        </Note>
        <ul className="mt-5">
          {providers.map((provider) => (
            <li
              key={provider.id}
              className="border-rule flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t py-3"
            >
              <div className="min-w-0">
                <p className="type-body truncate">{provider.name}</p>
                <p className="type-caption text-muted">
                  {provider.supports.join(" & ")}
                </p>
              </div>
              <p className="type-overline text-muted">Not available yet</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="demo-heading"
        status="Sample campaign"
        title="See how making works"
      >
        <Note>
          The demo walks a fictional studio&rsquo;s campaign through the image
          workbench and the motion room. Nothing in it is yours, and nothing is
          generated or published.
        </Note>
        <AppLink
          href="/demo/make"
          className="type-caption mt-3 inline-flex h-11 items-center gap-2"
        >
          Open the demo <Arrow />
        </AppLink>
      </Section>
    </div>
  );
}
