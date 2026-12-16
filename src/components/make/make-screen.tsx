import { AppLink } from "@/components/shell/app-link";
import { Arrow } from "@/components/ui/arrow";
import type { MakeMode } from "@/modules/draft/draft";
import { SAMPLE } from "@/modules/sample/data";
import { ImageWorkbench } from "./image-workbench";
import { ModeTabs, ScreenHero, StepRail } from "./make-frame";
import { MotionRoom } from "./motion-room";

const NOT_DESIGNED: Partial<Record<MakeMode, string>> = {
  slides: "Slides are not part of this preview yet.",
  text: "Text posts are not part of this preview yet.",
};

export function MakeScreen({ mode }: { mode: MakeMode }) {
  const video = mode === "video";
  const { workspace, image, film } = SAMPLE;
  const pending = NOT_DESIGNED[mode];

  return (
    <main className="flex flex-1 flex-col pb-2 md:pb-6">
      <ScreenHero
        title={
          video ? "Direct the next 12 seconds." : "Make something worth seeing."
        }
        mobileTitle={video ? "Motion room." : "Make room."}
        kicker={video ? `02 / ${film.title}` : `01 / ${image.title}`}
        status={
          video ? "Demo / scene mockups" : `Draft saved / ${workspace.name}`
        }
        mobileKicker={
          video ? (
            <>
              Gemini <Arrow /> Flow
            </>
          ) : (
            "02 / Generate"
          )
        }
        mobileStatus={
          video ? (
            "9:16 / 12 seconds"
          ) : (
            <span className="text-ready">Draft saved</span>
          )
        }
      />
      <StepRail active={["generate"]} />
      <ModeTabs mode={mode} className="mt-3 md:hidden" />

      {pending ? (
        <div className="mt-[21px]">
          <ModeTabs mode={mode} className="hidden md:block" />
          <div className="border-rule bg-sheet mt-6 border p-6">
            <p className="type-overline text-review">Not built yet</p>
            <p className="type-section-compact mt-2">{pending}</p>
            <AppLink
              href="/make"
              className="type-label mt-2 inline-flex h-11 items-center gap-3"
            >
              Back to Image <Arrow />
            </AppLink>
          </div>
        </div>
      ) : video ? (
        <MotionRoom mode={mode} />
      ) : (
        <ImageWorkbench mode={mode} />
      )}
    </main>
  );
}
