import type { Metadata } from "next";
import { DraftProvider } from "@/components/draft/draft-provider";
import { AppShell } from "@/components/shell/app-shell";
import { DemoBanner, DemoMenu } from "@/components/shell/demo-banner";
import type { ShellInfo } from "@/components/shell/shell-info";
import { DEMO_BASE } from "@/config/navigation";
import { DEMO_STORAGE_KEY } from "@/modules/draft/draft";
import { SAMPLE } from "@/modules/sample/data";

export const metadata: Metadata = {
  title: { default: "Demo", template: "%s · AOS demo" },
  description:
    "Walk a sample campaign through AOS: make an image or plan a film, review it, choose channels and schedule the release.",
};

const number = new Intl.NumberFormat("en-US");

/** The frame of a fictional studio, mid-campaign. */
const DEMO_INFO: ShellInfo = {
  workspace: SAMPLE.workspace.name,
  plan: SAMPLE.workspace.plan,
  status: `${SAMPLE.today.long}   /   Good morning, ${SAMPLE.workspace.owner}`,
  engines: SAMPLE.engines,
  credits: `${number.format(SAMPLE.credits.available)} / ${number.format(SAMPLE.credits.total)} AI credits`,
  autosaves: true,
};

/**
 * The public demo: a sample campaign walked from the desk to a scheduled
 * release. Nothing under this layout reads the session, the database or a
 * provider, and the sample data is used nowhere outside it.
 */
export default function DemoLayout({ children }: LayoutProps<"/demo">) {
  return (
    <DraftProvider storageKey={DEMO_STORAGE_KEY}>
      <AppShell
        base={DEMO_BASE}
        info={DEMO_INFO}
        banner={<DemoBanner />}
        menu={<DemoMenu />}
      >
        {children}
      </AppShell>
    </DraftProvider>
  );
}
