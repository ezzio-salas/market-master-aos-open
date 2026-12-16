"use client";

import { useId, useState } from "react";
import { useDraft } from "@/components/draft/draft-provider";
import { ActionBar, ScreenHero, StepRail } from "@/components/make/make-frame";
import { Arrow, Check } from "@/components/ui/arrow";
import { Button, ButtonLink } from "@/components/ui/button";
import { releaseLabels, scheduleStatus } from "@/modules/draft/draft";
import { SAMPLE } from "@/modules/sample/data";
import { ChannelList } from "./channel-list";
import { ChannelPreview } from "./channel-preview";
import { ReleaseOrder } from "./release-order";

const { release, image, workspace } = SAMPLE;

export function ReleaseScreen() {
  const { state, dispatch } = useDraft();
  const [editingChannels, setEditingChannels] = useState(false);
  const listId = useId();
  const reasonId = useId();
  const { count, canSchedule, reason, scheduled } = scheduleStatus(state);
  const posts = `${count} ${count === 1 ? "post" : "posts"}`;
  const when = releaseLabels(state.release);
  const whenLine = `${when.summaryDate} / ${when.time} ${release.zoneShort}`;

  return (
    <main className="flex flex-1 flex-col pb-2 md:pb-6">
      <ScreenHero
        title="Good work deserves a good release."
        mobileTitle="Ready for release."
        kicker={`03 / ${image.title}`}
        status={`Final review / ${workspace.name}`}
        mobileKicker="03 / Adapt + schedule"
        mobileStatus={
          <button
            type="button"
            aria-expanded={editingChannels}
            aria-controls={listId}
            onClick={() => setEditingChannels(!editingChannels)}
            className="text-ink type-overline -my-3.5 flex h-11 items-center gap-1.5"
          >
            {editingChannels ? "Done" : "Edit channels"} <Arrow />
          </button>
        }
      />
      <StepRail active={["adapt", "broadcast"]} />

      <div className="desk:grid desk:grid-cols-[286px_minmax(0,1fr)_318px] desk:gap-8 mt-[17px] flex flex-col gap-[18px] md:mt-[31px] md:gap-6">
        <div
          id={listId}
          className={`desk:order-none md:order-3 md:block ${editingChannels ? "" : "hidden"}`}
        >
          <ChannelList />
        </div>
        <ChannelPreview />
        <ReleaseOrder />
      </div>

      <div className="desk:hidden mt-3.5">
        {canSchedule ? (
          <>
            <p className="type-overline text-ready flex items-center gap-2.5">
              <Check /> {count} {count === 1 ? "channel" : "channels"} ready
            </p>
            <p className="type-body-compact text-muted mt-1">
              Caption, crop &amp; alt text checked.
            </p>
          </>
        ) : (
          <>
            <p className="type-overline text-review">Not ready to schedule</p>
            <p className="type-body-compact mt-1">{reason}</p>
          </>
        )}
      </div>

      <ActionBar
        notice={
          scheduled ? (
            <>
              <strong className="font-semibold">
                Scheduled: {posts} for {when.summaryDate}, {when.time}{" "}
                {release.zoneShort}.
              </strong>{" "}
              This is a simulation. Nothing was sent to any network, and the
              post now shows in the desk&rsquo;s queue.
              <button
                type="button"
                onClick={() => dispatch({ type: "cancelSchedule" })}
                className="type-label ml-3 inline-flex h-11 items-center underline underline-offset-4"
              >
                Cancel schedule
              </button>
            </>
          ) : null
        }
        status={`${posts} / ${whenLine}`}
        note={
          <p id={reasonId} className={canSchedule ? "" : "text-review"}>
            {reason ?? "Edit or cancel any time before release."}
          </p>
        }
      >
        <div className="hidden md:block">
          <ButtonLink
            href="/make"
            variant="secondary"
            className="desk:w-[190px] md:w-[150px]"
          >
            Back to studio
          </ButtonLink>
        </div>
        {scheduled ? (
          <ButtonLink href="/" className="desk:w-[346px] w-full md:w-[240px]">
            See it in the queue <Arrow />
          </ButtonLink>
        ) : (
          <Button
            disabled={!canSchedule}
            aria-describedby={reasonId}
            onClick={() => dispatch({ type: "schedule" })}
            className="desk:w-[346px] w-full md:w-[240px]"
          >
            {state.scheduled ? "Update schedule" : `Schedule ${posts}`}{" "}
            <Arrow />
          </Button>
        )}
      </ActionBar>
    </main>
  );
}
