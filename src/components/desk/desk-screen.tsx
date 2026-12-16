import { SystemFooter } from "@/components/shell/system-footer";
import { SAMPLE } from "@/modules/sample/data";
import { DeskHero } from "./desk-hero";
import { Patchbay } from "./patchbay";
import { Queue } from "./queue";
import { SignalGrid, SignalStrip } from "./signal-strip";
import { StartPanel } from "./start-panel";

/** The Broadcast desk: what is queued, what is connected, how it is going. */
export function DeskScreen() {
  const { connections, credits } = SAMPLE;
  return (
    <main className="flex flex-1 flex-col">
      <DeskHero />
      <div className="desk:mt-8 desk:grid-cols-[412px_minmax(0,1fr)_342px] desk:gap-8 mt-[21px] grid gap-x-6 gap-y-[21px] md:mt-[31px] md:grid-cols-2 md:gap-y-9">
        <StartPanel />
        <SignalGrid />
        <div className="desk:col-span-1 md:col-span-2">
          <Queue />
        </div>
        <div className="desk:col-span-1 md:col-span-2">
          <Patchbay />
        </div>
      </div>
      <SignalStrip />
      <p className="border-rule type-caption text-muted mt-3.5 border-t pt-[9px] md:hidden">
        {connections.length} connections / {credits.available} AI credits
      </p>
      <div className="desk:pt-0 mt-auto pt-9">
        <SystemFooter />
      </div>
    </main>
  );
}
