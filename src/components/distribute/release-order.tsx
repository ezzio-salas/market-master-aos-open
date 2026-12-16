"use client";

import { useId, useState } from "react";
import { useDraft } from "@/components/draft/draft-provider";
import { useInert } from "@/components/shell/preview-note";
import { Arrow, Chevron } from "@/components/ui/arrow";
import { NETWORKS } from "@/config/networks";
import { releaseLabels } from "@/modules/draft/draft";
import { SAMPLE } from "@/modules/sample/data";

const { release, today } = SAMPLE;

const field =
  "border-ink bg-sheet text-ink type-body rounded-control block h-11 w-full border px-3";

/** The date and time inputs that "Change date" opens. */
function WhenFields({ id }: { id: string }) {
  const { state, dispatch } = useDraft();
  return (
    <div id={id} className="grid grid-cols-2 gap-3">
      <label className="type-overline block">
        Date
        <input
          type="date"
          min={today.iso}
          value={state.release.date}
          onChange={(event) =>
            dispatch({ type: "setReleaseDate", value: event.target.value })
          }
          className={`${field} mt-1.5`}
        />
      </label>
      <label className="type-overline block">
        Time
        <input
          type="time"
          value={state.release.time}
          onChange={(event) =>
            dispatch({ type: "setReleaseTime", value: event.target.value })
          }
          className={`${field} mt-1.5`}
        />
      </label>
    </div>
  );
}

/** The orange release order: when this goes out and where. */
export function ReleaseOrder() {
  const { state } = useDraft();
  const [editing, setEditing] = useState(false);
  const inert = useInert();
  const fieldsId = useId();
  const when = releaseLabels(state.release);
  const toggle = {
    type: "button",
    "aria-expanded": editing,
    onClick: () => setEditing(!editing),
  } as const;
  const zone = inert("Changing the time zone");

  return (
    <section aria-label="Release order" className="bg-signal">
      {/* Desktop: the full order. */}
      <div className="desk:flex hidden min-h-[589px] flex-col px-5 pt-[18px] pb-5">
        <p className="type-label uppercase">Release order / {release.order}</p>
        <div className="border-ink mt-[18px] border-t" />
        <p className="type-display mt-[13px] -ml-1 text-[136px]">{when.day}</p>
        <p className="type-caption mt-[11px] uppercase">{when.monthLine}</p>
        <button
          {...toggle}
          aria-controls={`${fieldsId}-desk`}
          className="type-control mt-px flex h-11 items-center gap-2 self-start"
        >
          {editing ? "Done" : "Change date"} <Arrow />
        </button>
        {editing && <WhenFields id={`${fieldsId}-desk`} />}
        <div className="border-ink mt-3 border-t" />
        <p className="type-title mt-[21px]">{when.time}</p>
        <button
          type="button"
          {...zone}
          className="type-caption -mt-1 flex h-11 items-center gap-2.5 self-start uppercase"
        >
          {release.zone} <Chevron />
        </button>
        <div className="border-ink mt-4 border-t" />
        <p className="type-overline mt-[19px]">Destinations</p>
        <ul aria-live="polite" className="type-body mt-[9px] min-h-[66px]">
          {state.channels.length === 0 && <li>None yet</li>}
          {state.channels.map((id) => (
            <li key={id}>{NETWORKS[id].name}</li>
          ))}
        </ul>
        <p className="type-overline mt-auto pt-[22px]">
          A good hour to be seen
          <br />
          <span className="normal-case">{release.peak}</span>
        </p>
      </div>

      {/* Tablet and mobile: the compact tile. */}
      <div className="desk:hidden px-4 pt-[5px] pb-1">
        <div className="flex gap-[31px]">
          <p className="type-display -ml-[3px] text-[78px]">{when.day}</p>
          <div className="pt-[13px]">
            <p className="type-label uppercase">{when.shortMonthLine}</p>
            <p className="type-display mt-[17px] text-[29px]">{when.time}</p>
            <p className="type-overline mt-[9px]">{release.zone}</p>
          </div>
        </div>
        <button
          {...toggle}
          aria-controls={`${fieldsId}-compact`}
          className="border-ink type-caption mt-[7px] flex h-11 w-full items-center gap-2.5 border-t"
        >
          {editing ? "Done" : "Change date & time"} <Arrow />
        </button>
        {editing && (
          <div className="pb-3">
            <WhenFields id={`${fieldsId}-compact`} />
            <p className="type-caption mt-2">
              Time zone stays {release.zone} in this preview.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
