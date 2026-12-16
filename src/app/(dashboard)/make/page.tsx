import type { Metadata } from "next";
import { SystemFooter } from "@/components/shell/system-footer";
import { MakeSetup } from "@/components/workspace/make-setup";
import { listAiProviders } from "@/integrations/ai/registry";

export const metadata: Metadata = { title: "Make" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col">
      <h1 className="type-display desk:text-[72px] pt-5 text-[45px] md:text-[56px]">
        Make.
      </h1>
      <p className="type-body text-muted mt-4 max-w-prose">
        Turn a brief into an image or a short film, in this workspace&rsquo;s
        voice.
      </p>
      <MakeSetup
        providers={listAiProviders().map(({ id, name, supports }) => ({
          id,
          name,
          supports,
        }))}
      />
      <SystemFooter />
    </main>
  );
}
